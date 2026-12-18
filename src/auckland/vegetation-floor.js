// Store cover in the blue channel of otherwise grassy land. Values of
// green below the turf label (32) encode coverage on a damp or dry
// margin. Carriageways, accessways, beaches and paint are drawn later.
import {pastureMask,pastureColour} from './vegetation-maunga.js'
import {gardenFinish} from './vegetation-courts.js'
import {bridgePoint} from './crossing.js'
import {ponds} from './vegetation-ponds.js'
import {pathBounds,nearSegment} from './world.js'
import {woodlandCover,volcanic} from './vegetation-woodland.js'
import {wetlandSubtype} from './vegetation-wetland-types.js'
import {deepLitter} from './vegetation-duff-scan.js'

const fill={forest:'#002044',wetland:'#002092',reedbed:'#00209d',
  saltmarsh:'#0020ab',mangrove:'#0020de',tidalflat:'#0020f8'}
const cache=new WeakMap()
function areas(tile){
  if(cache.has(tile))return cache.get(tile)
  const list=[]
  for(const [k,,points] of tile.a){
    if(k!==5&&k!==13)continue
    const kind=k===5?'forest':wetlandSubtype(tile,points)
    list.push({points,colour:fill[kind],k,...pathBounds(points,.1,tile.x,tile.z)})
  }
  list.sort((a,b)=>a.k-b.k||b.points.length-a.points.length)
  cache.set(tile,list)
  return list
}

const gravelWays=new WeakMap()
function trails(tile){
  if(gravelWays.has(tile))return gravelWays.get(tile)
  const list=[]
  for(const [,k,w,,flags,,,p] of tile.r){
    if(k<11||k>15||flags&6||(flags>>10&3)!==2)continue
    list.push({p,width:w*.01,...pathBounds(p,.05,tile.x,tile.z)})
  }
  gravelWays.set(tile,list)
  return list
}

// Continuous tree crowns can close above a clipped verge or a street
// lined with planes. They darken the turf but don't imply a forest
// floor. Reduce the estimated litter layer towards urban kerbs. Surveyed
// forest and wetland polygons override this estimate in naturalCover.
const verges=new WeakMap()
export function vergeCover(tile){
  if(verges.has(tile))return verges.get(tile)
  const mask=woodlandCover(tile)
  let output
  for(const [,k,w,,flags,,,p] of tile.r){
    if(k<3||k>8||!(flags&128)||flags&6)continue
    const half=w*.005,r=half+11
    for(let j=2;j<p.length;j+=2){
      const ax=p[j-2]*.05,az=p[j-1]*.05,bx=p[j]*.05,bz=p[j+1]*.05
      const u0=Math.max(0,Math.floor((Math.min(ax,bx)-r)*.25))
      const u1=Math.min(299,Math.floor((Math.max(ax,bx)+r)*.25))
      const v0=Math.max(0,Math.floor((Math.min(az,bz)-r)*.25))
      const v1=Math.min(299,Math.floor((Math.max(az,bz)+r)*.25))
      for(let v=v0;v<=v1;v++)for(let u=u0;u<=u1;u++){
        const i=u+v*300
        if(!mask[i]||tile.zone[i]===5)continue
        const edge=Math.sqrt(nearSegment(2+u*4,2+v*4,ax,az,bx,bz))-half
        if(edge>=11)continue
        const f=Math.max(0,(edge-2)/9)
        const mixed=Math.round(mask[i]*(.173+.827*f*f*(3-2*f)))
        output??=mask.slice()
        if(mixed<output[i])output[i]=mixed
      }
    }
  }
  verges.set(tile,output||mask)
  return output||mask
}

// Interpolate the canopy estimate on the CPU along with roads, drives
// and kerbs. The worker keeps one small raster per live survey sheet.
const canopies=new WeakMap()
function litterMap(tile){
  if(canopies.has(tile))return canopies.get(tile)
  const mask=vergeCover(tile)
  let canvas=null
  const onCone=Math.abs(tile.x+600-9794)<3200&&Math.abs(tile.z+600+7555)<3000
  if(onCone||mask.some(value=>value>47)){
    canvas=new OffscreenCanvas(300,300)
    const g=canvas.getContext('2d',{willReadFrequently:true})
    const data=g.createImageData(300,300)
    for(let i=0;i<mask.length;i++){
      const volcanicRock=onCone&&volcanic(tile.x+4*(i%300)+2,tile.z+4*Math.floor(i/300)+2)
      if(!mask[i]&&!volcanicRock)continue
      data.data[4*i+1]=32
      data.data[4*i+2]=volcanicRock?87:68
      data.data[4*i+3]=volcanicRock?255:mask[i]
    }
    g.putImageData(data,0,0)
  }
  canopies.set(tile,canvas)
  return canvas
}

export function naturalCover(g,b,pad){
  pastureMask(g,b,pad)
  const {region,cx,cz}=b,r=b.size*.5+pad
  for(const tile of region.near(cx,cz,r)){
    const mask=litterMap(tile)
    if(!mask)continue
    const u=Math.max(0,Math.floor((cx-r-tile.x)*.25)-1)
    const v=Math.max(0,Math.floor((cz-r-tile.z)*.25)-1)
    const w=Math.min(300,Math.ceil((cx+r-tile.x)*.25)+1)-u
    const h=Math.min(300,Math.ceil((cz+r-tile.z)*.25)+1)-v
    if(w>0&&h>0)g.drawImage(mask,u,v,w,h,tile.x+u*4,tile.z+v*4,w*4,h*4)
  }
  for(const tile of region.near(cx,cz,r))for(const land of areas(tile)){
    if(land.a>=cx+r||land.b>=cz+r||land.c<=cx-r||land.d<=cz-r)continue
    const p=land.points
    g.beginPath()
    g.moveTo(tile.x+p[0]*.1,tile.z+p[1]*.1)
    for(let i=2;i<p.length;i+=2)g.lineTo(tile.x+p[i]*.1,tile.z+p[i+1]*.1)
    g.fillStyle=land.colour
    g.fill()
  }
  // Rain shadow beneath the bridge. Dry, worn turf beside the lower
  // boardwalk and grass patches in the sheltered part of the lookout.
  if(Math.abs(cx+118)<r+23&&Math.abs(cz+3281)<r+23){
    g.save()
    g.beginPath()
    for(const [s,t] of [[1059.2,3.47],[1059.4,-10.87],[1063.7,-13.6],[1073,-12.6],
      [1079.61,-7.5],[1083.31,1.42],[1077.15,5.06],[1065.51,4.18]]){
      const [x,z]=bridgePoint(s,t)
      g.lineTo(x,z)
    }
    g.closePath()
    g.fillStyle=g.strokeStyle='#000b04';g.lineJoin='round'
    g.globalAlpha=.857;g.fill()
    for(const [size,a] of [[4.67,.096],[3.82,.139],[2.63,.17],[1.71,.263],[1.06,.364],[.419,.485]]){
      g.lineWidth=size;g.globalAlpha=a;g.stroke()
    }
    g.restore()
  }
  // A measured pond still needs a damp bed under the water. Draw before
  // the tracks and curbs so a nearby path keeps its original finish.
  for(const {p,survey} of ponds(b,pad+1)){
    g.beginPath()
    g.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
    g.closePath()
    g.save()
    g.lineJoin=g.lineCap='round'
    g.fillStyle=g.strokeStyle='#000bcf'
    g.fill()
    if(survey.formal){
      g.lineWidth=.403
      g.stroke()
    }else{
      // Feather the high-water mark across the turf. Independent alpha
      // lets a fringe cross either grass or woodland without borrowing
      // the blue values reserved for lava fields or tidal flats.
      for(const [w,a] of [[3.11,.057],[2.73,.093],[2.34,.117],[2.01,.142],
        [1.69,.191],[1.39,.211],[1.12,.236],[.838,.349],[.611,.431],[.426,.583],[.224,.716]]){
        g.lineWidth=w;g.globalAlpha=a;g.stroke()
      }
    }
    g.restore()
  }
  // A narrow, loose gravel margin under the surveyed track. Sealed
  // surfaces are composited later and always take priority.
  g.save()
  g.lineJoin='round';g.lineCap='round';g.strokeStyle='#003d44'
  for(const tile of region.near(cx,cz,r+3))for(const t of trails(tile)){
    if(t.a>cx+r+3||t.b>cz+r+3||t.c<cx-r-3||t.d<cz-r-3)continue
    const {p}=t
    g.beginPath()
    g.moveTo(tile.x+p[0]*.05,tile.z+p[1]*.05)
    for(let i=2;i<p.length;i+=2)g.lineTo(tile.x+p[i]*.05,tile.z+p[i+1]*.05)
    g.lineWidth=t.width+.394
    g.stroke()
  }
  g.restore()
}

// Use the same measured layers as the ground shader, with different
// aggregate, reflectance and moisture beneath canopy and along the tide.
export const forestFloor=`
  ${gardenFinish}
  ${pastureColour}
  // Reworked gravel, with darker stone over the volcanic cone. Outside
  // the gravel designation defer to the standard path and sand layers.
  if(ids.r<.079&&label<.651){
    vec2 cone=(xz-vec2(9794.,-7555.))/vec2(2424.,2297.);
    float lava=1.-smoothstep(.934,1.,dot(cone,cone));
    bool margin=label>.153&&label<.383&&(label>.299||ids.b>.186);
    if(margin||lava>.464&&ids.b<.386){
      vec2 scale=xz*.643;
      vec3 gravel=stoneLayer(scale,5.);
      vec3 dark=stoneLayer(xz*.718,7.);
      float wear=flecks(xz*.816)+.29*flecks(xz*7.14);
      float aggregate=smoothstep(.385,.841,wear);
      vec3 grit=mix(gravel*vec3(.343,.293,.276),dark*vec3(.191,.17,.156),aggregate*.496);
      float gritSize=stoneLayer(xz*.469,5.).g;
      grit*=.518+.83*smoothstep(.113,.274,gritSize);
      float edge=clamp((.336-label)*6.771,0.,1.);
      float chips=flecks(xz*5.21)+.39*flecks(xz*22.39);
      float coverage=smoothstep(.189,.327,label+.133*edge*(chips-.526))*(1.-smoothstep(.345,.422,label));
      vec3 rock=mix(gravel*.066,dark*vec3(.087,.091,.114),aggregate*.47);
      vec3 base=mix(grass*.644,rock,lava);
      landRoughness=.956;
      landSlope=relief(scale,4.)*(.973+.467*edge);
      return mix(base,grit,coverage)*(.621+.262*wear+.219*chips);
    }
  }
  if(label<.143&&(ids.b>.044||label<.121)&&ids.r<.081){
    float margin=clamp((.12549-label)*12.14286,0.,1.)*(1.-smoothstep(.002,.028,ids.r));
    bool dry=abs(xz.x+118.)<24.&&abs(xz.y+3281.)<24.;
    float coverId=clamp((ids.b-margin*(dry?.015686:.811765))/max(.109,1.-margin),0.,1.);
    float forestEdge=smoothstep(.044,.229,coverId)*(1.-smoothstep(.01,.081,ids.r));
    float wetland=smoothstep(.378,.542,coverId);
    float basalt=smoothstep(.278,.337,coverId)*(1.-wetland);
    float tidal=smoothstep(.662,.862,coverId);
    vec2 soilUV=xz*.5;
    vec4 soilSample=texture(normalLayers,vec3(soilUV,6.));
    vec3 earth=sRGBTransferEOTF(soilSample).rgb;
    vec3 gravel=stoneLayer(vec2(xz.y,-xz.x)*.791,5.);
    vec2 mulchUV=mat2(.891,.454,-.454,.891)*xz;
    float leafBreaks=flecks(mulchUV*1.681)+.23*flecks(xz*9.35);
    float humus=.61*flecks(mulchUV*.377)+.43*leafBreaks+.333*flecks(xz*6.829);
    float low=1.-smoothstep(.293,1.18,humus);
    // Low moss mats break around patches of dark earth. Keep their own
    // scale and direction, independent from the grass on an open verge.
    vec2 padUV=vec2(.437*xz.x-.216*xz.y,.216*xz.x+.437*xz.y);
    vec4 mossSample=texture(normalLayers,vec3(padUV,10.));
    vec3 matting=sRGBTransferEOTF(mossSample).rgb;
    float veil=smoothstep(.597,1.016,humus+.688*matting.g+.269*earth.g);
    vec3 moss=mix(matting*vec3(.471,.924,1.039),grass*vec3(.627,.744,.559),.291);
    vec3 litter=earth*vec3(.628,.69,.741);
    vec3 organic=mix(litter,moss,.266+.517*veil);
    organic*=.671+.308*flecks(xz*.251+humus*.165)+.212*leafBreaks+.154*matting.g;
    vec4 earthNormal=texture(normalLayers,vec3(soilUV,3.));
    vec3 net=2.*earthNormal.rgb-1.;
    vec2 earthSlope=mix(net.xy/max(.42,net.z),relief(padUV,1.)*.781,veil*(1.-basalt)*(1.-wetland));
    ${deepLitter}
    vec3 scoria=mix(gravel*.122,earth*vec3(.262,.351,.529),low);
    organic=mix(organic,scoria,basalt);
    organic*=.91+.173*exposed;
    vec3 silt=mix(earth*vec3(.339,.413,.655),gravel*vec3(.087,.107,.144),.216+.403*low);
    float channel=flecks(xz*.209+humus*.141)+.493*flecks(xz*.631)+.136*humus;
    float sheen=wetland*smoothstep(.737,1.03,channel);
    float pool=tidal*smoothstep(1.038,1.136,channel+.123*low);
    vec3 shore=mix(moss,silt,.331+.589*tidal);
    shore*=mix(vec3(1.117,1.093,1.056),vec3(.427,.473,.534),sheen);
    shore=mix(shore,vec3(.016,.026,.034),pool*.691);
    grass=mix(grass,mix(organic,shore,wetland),forestEdge);
    landSlope=mix(landSlope,earthSlope*(.911-.496*sheen-.387*pool),forestEdge);
    landRoughness=mix(landRoughness,.967-.504*sheen-.297*pool,forestEdge);
    if(margin>.02){
      float veins=flecks(xz*2.172)+.263*flecks(xz*15.37);
      float pattern=clamp(.36*veins+.491*humus+.273*flecks(xz*.266),0.,1.);
      float wetEdge=smoothstep(.13,.984,margin+.568*(pattern-.651));
      vec3 rimSoil=mix(earth*vec3(.646,.709,.818),gravel*vec3(.149,.177,.164),.321+.361*low);
      vec3 rush=mix(rimSoil,grass*vec3(.842,.841,.763),.229+.574*pattern);
      if(dry){
        vec3 sunburnt=mix(grass*vec3(2.53,1.379,.836),earth*vec3(1.416,1.313,.912),.371+.269*low);
        rush=max(grass,sunburnt*(.863+.587*pattern));
        wetEdge=smoothstep(.173,.94,margin+.849*(pattern-.618));
      }else{
        // A low, damp margin below the clipped grass remains visible
        // where the measured slope meets a pond inside its survey ring.
        float soaked=smoothstep(.213,.94,margin+.327*(pattern-.594));
        vec3 siltBed=mix(earth*vec3(.536,.758,.831),gravel*vec3(.144,.176,.152),.46+.287*low);
        rush=mix(rush,siltBed,.493*soaked);
        rush*=mix(vec3(.906,.964,.943),vec3(.471,.579,.518),soaked);
      }
      grass=mix(grass,rush,wetEdge);
      landRoughness=mix(landRoughness,dry?.941:.691,wetEdge);
    }
  }
`
