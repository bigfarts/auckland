// At walking distances each crown is surveyed individually. When a tree
// projects to a few pixels, follow the measured surface of the canopy
// instead. Small patches on the 12 m grid give way to stands in the
// regional relief, retaining gaps over water, pasture and clearings.
import * as T from '../../vendor/three/three.module.js'
import {payload,keyOf} from './archive.js'
import {hash,clamp} from './world.js'
import {nonTreeReturn} from './vegetation-quay.js'
import {crownSignal} from './vegetation-reflectance.js'
import {lowSun} from './vegetation-horizon-light.js'
import {canopyGLSL} from './canopy-calendar.js'
import {groveData,readGroveMix} from './outlook-vegetation-data.js'

const common=`
  uniform float limit;
  uniform float changeover;
  uniform float horizon;
  varying vec3 centre;
  varying vec3 plane;
  varying vec3 radii;
  varying vec4 crown;
  varying vec4 season;
  varying float coastal;
`
const vertexShader=common+canopyGLSL+`
  attribute vec4 stand;
  attribute float coverMix;
  attribute vec4 spread;
  void main(){
    vec3 root=(modelMatrix*vec4(stand.xyz,1.)).xyz;
    float reach=distance(root.xz,cameraPosition.xz);
    #ifdef RIDGE
      float from=changeover,to=horizon;
    #else
      float from=limit,to=changeover;
    #endif
    float seed=fract(dot(stand.xz,vec2(.313243,.78431)));
    // Interleave individual stands across the overlap in a stable order.
    // The measured crest moves only in the last part of the transition.
    float rise=smoothstep(from*.781,from*.966,reach);
    float fall=1.-smoothstep(to*.832,to,reach);
    float rank=.604*fract(seed*4.396+.113);
    float keep=sqrt(smoothstep(rank,rank+.396,min(rise,fall)));
    if(keep<.067){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
    root.y-=min(18.,reach*reach*.000000059);
    // Multiple species can occupy the same stand. Retain the full
    // measured crest and limit winter thinning to the deciduous share.
    float deciduous=mod(coverMix,16.)/15.;
    float flowering=floor(coverMix/16.)/15.;
    #ifndef RIDGE
      // At this scale a cell can contain a single dominant tree.
      // Resolve part of the 60 m seasonal mix into whole crowns.
      float rankFamily=fract(seed*8.653+.023);
      float broad=smoothstep(.721*rankFamily,.721*rankFamily+.279,deciduous);
      deciduous=mix(deciduous,broad,.873);
      flowering=min(flowering,1.-deciduous);
    #endif
    coastal=flowering;
    vec4 cycle=canopyCycle(canopyDay+9.*(seed-.5));
    season=vec4((1.-cycle.x)*deciduous,cycle.y*deciduous*cycle.x,
      cycle.z*deciduous,cycle.w*flowering);
    float width=spread.w*.167*keep*(1.-.428*season.x);
    float height=stand.w*sqrt(keep);
    #ifdef RIDGE
      float ry=height*.696+spread.b*.142;
    #else
      float ry=height*(.512+.147*spread.g/255.)+spread.b*.077;
    #endif
    centre=root+vec3(0.,height-ry,0.);
    vec3 eye=normalize(cameraPosition-centre);
    vec3 right=normalize(vec3(eye.z+.00001,0.,-eye.x));
    vec3 up=cross(eye,right);
    float sprout=spread.r/255.;
    radii=vec3(width,ry,width*(.877+.246*seed));
    plane=centre+right*(position.x*width*1.42)
      +up*position.y*(1.348*ry*up.y+width*1.436*abs(eye.y));
    crown=vec4(reach,sprout,spread.g/255.,seed);
    gl_Position=projectionMatrix*viewMatrix*vec4(plane,1.);
  }
`
const fragmentShader=common+lowSun+`
  uniform mat4 projectionMatrix;
  uniform highp sampler3D tufts;
  uniform vec3 sunlight;
  uniform vec3 solarFlux;
  uniform vec3 diffuseFlux;
  uniform float wetness;
  float contact=1e5;
  float clump=0.;
  float cover=.0;
  vec3 gradient=vec3(0.,1.,0.);

  void crownHit(vec3 o,vec3 v,vec3 r,float tag){
    vec3 p=o/r,d=v/r;
    float dd=dot(d,d);
    float t=-dot(p,d)/dd;
    vec3 nearest=p+d*t;
    float edge=1.-dot(nearest,nearest);
    if(edge<=0.)return;
    float q=t-sqrt(edge/dd);
    cover=max(cover,edge);
    if(q<contact){
      contact=q;
      gradient=(p+d*q)/r;
      clump=tag;
    }
  }
  void main(){
    vec3 ray=normalize(plane-cameraPosition);
    vec3 o=(plane-centre)/radii;
    vec3 v=ray/radii;
    float vv=dot(v,v);
    vec3 mid=o-v*dot(o,v)/vv;
    float footprint=clamp(length(fwidth(plane))*.463/max(.257,min(radii.x,radii.y)),.001,1.);
    float detail=1.-smoothstep(.089,.336,footprint);
    float seed=crown.w;
    vec3 offset=vec3(seed,seed*2.78,seed*.371);
    #ifdef RIDGE
      // A regional patch may hold dozens of trees. Break its silhouette
      // into broad crowns first and progressively smaller apical tufts.
      vec3 stepSize=vec3(.212,.127,.212);
    #else
      // The ellipsoid extends beneath steep ground. Scale the field
      // in metres so the exposed sprays cannot stretch into streaks.
      float aspect=clamp(radii.y/max(.214,radii.x),.687,2.479);
      vec3 stepSize=vec3(.136,.136*aspect,.136);
    #endif
    float twig=textureLod(tufts,mid*stepSize+offset,.0).r;
    float stem=textureLod(tufts,mid*stepSize*.496+offset.zxy,.0).r;
    float bud=textureLod(tufts,mid*stepSize*3.144+offset.yzx,.36*(1.-detail)).r;
    float envelope=1.+(twig-.51)*.287+(stem-.534)*.263+(bud-.5)*.177*detail;
    vec3 a=o/envelope,b=v/envelope;

    // Ray-trace a continuous lower canopy and distinct summits. The
    // lobes interleave in depth with those of neighbouring stands.
    crownHit(a+vec3(0.,.209,0.),b,vec3(.924,.797,.903),.31);
    vec2 radial=vec2(cos(6.283*seed),sin(6.283*seed));
    for(int i=0;i<5;i++){
      float k=float(i);
      float phase=fract(seed*5.433+k*.618);
      float h=.311+.175*fract(seed*7.016+k*.279);
      float r=.507+.197*phase;
      float y=.951-h-.274*fract(seed*2.274+k*.37);
      float d=.342+.202*(1.-phase);
      vec3 base=vec3(radial.x*d,y,radial.y*d);
      crownHit(a-base,b,vec3(r,h,r*.966),phase);
      radial=mat2(-.73737,.67549,-.67549,-.73737)*radial;
    }
    if(contact>1e4)discard;
    vec3 hit=plane+ray*contact;
    vec3 p=a+b*contact;
    vec3 at=p*stepSize+offset;
    vec4 tuft=textureLod(tufts,at*1.917,.221*(1.-detail));
    vec4 layer=textureLod(tufts,at*.836,.0);
    vec4 branch=textureLod(tufts,at*4.817,.573*(1.-detail));
    float foliage=.391*bud+.609*branch.r;
    if(cover<.496&&foliage<.487-.516*cover)discard;
    if(season.x>.001&&foliage<.524*season.x+.157*(1.-cover))discard;
    // Keep the joint envelope normal for the sunlit edge. The small
    // scales of the same 3D field scatter light in individual sprays.
    vec3 normal=normalize(gradient/radii);
    vec3 tuftNormal=(tuft.gba-.5)*1.713+(layer.gba-.5)*1.610+(branch.gba-.5)*(1.667*detail);
    normal=normalize(normal-tuftNormal);
    float upper=clamp(.453+.626*p.y,.0,1.);
    float sun=max(.0,dot(normal,sunlight)+.077);
    float tint=clamp(.536*crown.y+.233*seed+.313*clump-.103*crown.z,.0,1.);
    vec3 base=mix(vec3(.031,.073,.039),vec3(.134,.193,.048),tint);
    // Match the averaged leaf pigments and light transmission in
    // outlook-canopy. Several families may occupy the same patch.
    float daylight=mix(1.,smoothstep(.039,.492,sunVector.y),weatherMode);
    vec3 dye=mix(vec3(.087,.116,.031),vec3(.106,.157,.034),tint);
    dye=mix(dye,vec3(.106,.127,.064),coastal);
    float stain=.417*(seed-.5)+.238*(clump-.5);
    dye*=vec3(1.+stain,1.,1.-.69*stain);
    base=mix(base,dye,.789*daylight);
    base*=mix(vec3(1.),vec3(3.86,.926,.422),season.y);
    base*=mix(vec3(1.),vec3(1.256,1.2,.902),season.z);
    base=mix(base,vec3(.079,.068,.053),season.x);
    base=mix(base,vec3(.365,.025,.019),season.w*smoothstep(.653,.832,tuft.r)*upper);
    float opening=smoothstep(.218,.934,upper);
    float light=daylight*(1.-.823*season.x);
    float shade=.305+.799*upper;
    vec3 sky=vec3(.237,.321,.432)*(.628+.622*upper);
    sky*=1.+light*(.583*opening-.335);
    sky+=vec3(.184,.248,.247)*max(.0,.784-upper);
    sky*=1.+.058*daylight;
    vec3 direct=vec3(1.661,1.578,1.312)*(sun*shade)*(1.-.119*wetness);
    vec3 scattering=vec3(.369,.436,.148)*pow(max(.0,dot(ray,sunlight)),4.2)*(.317+.814*upper);
    scattering+=vec3(.997,1.,.759)*light*(.184+.179*max(0.,-dot(normal,sunlight)))*(.264+1.143*upper);
    float variation=.113+.741*tuft.r+.527*layer.r+.568*branch.r;
    // The visible stand is the outer envelope of many overlapping sprays.
    // Attenuate broad low light under the neighbouring crowns, leaving the
    // uppermost sunward tips free to transmit their direct beam.
    float clear=smoothstep(.077,1.023,.334*tuft.r+.516*upper+.349*sun+.18*(branch.r-.5));
    float aperture=(.581+.407*clear)*(1.036-.169*crown.z);
    #ifndef RIDGE
      float deep=smoothstep(.563,.991,crown.z);
      // Light is readily intercepted by the upper layers of a close
      // stand. In low light less of the beam reaches it to begin with.
      aperture*=1.-deep*(.093+.168*daylight);
    #endif
    vec3 colour=base*variation*aperture*(sky*diffuseFlux+(direct+scattering)*solarFlux)*(.473+.527*shade);
    if(wetness>.001){
      float skyView=smoothstep(.05,.84,reflect(ray,normal).y)*(.617+.343*upper);
      float rim=1.-clamp(-dot(normal,ray),0.,1.);
      colour+=vec3(.76,.873,1.)*diffuseFlux*(.004+.022*rim*rim*rim*rim)*skyView*wetness;
    }
    colour=leafOvercast(colour,base,wetness);
    vec4 clip=projectionMatrix*viewMatrix*vec4(hit,1.);
    gl_FragDepth=.5+.5*(clip.z/clip.w);
    gl_FragColor=vec4(colour,1.);
  }
`

function readRidges(bytes){
  const a=new DataView(bytes.buffer,bytes.byteOffset,bytes.length)
  if(a.getUint32(0)!==0x56524731||bytes.length!==8+a.getUint32(4,true)*804)
    throw Error('Unknown Auckland treeline survey')
  const map=new Map()
  for(let k=8;k<bytes.length;k+=804){
    const id=keyOf(a.getInt16(k,true),a.getInt16(k+2,true))
    map.set(id,bytes.subarray(k+4,k+804))
  }
  return map
}

// Heights and diagonal are the same as the main landscape. The line
// between the two triangles remains continuous over steep headlands.
function elevation(p,i,n,u,v,stride=1){
  const k=i*3+1,step=3*stride
  const left=p[k+step],right=p[k+n*step]
  return u+v<=1?p[k]*(1-u-v)+left*u+right*v:
    p[k+(n+1)*step]*(u+v-1)+left*(1-v)+right*(1-u)
}

// Trunks use a much finer height field than the distant terrain. Extend
// their hidden ends to meet the lower of the 12 m and 24 m triangles.
// A coarse topographic surface must never move the surveyed treetop.
function seatTrunks(ground,g){
  const stems=g.attributes.stem.array,drop=g.attributes.groundDrop.array
  for(let k=0;k<drop.length;k++){
    const u=clamp((stems[k*4]-ground[0])/12,0,100)
    const v=clamp((stems[k*4+2]-ground[2])/12,0,100)
    const x=Math.min(99,Math.floor(u)),z=Math.min(99,Math.floor(v))
    const fine=elevation(ground,x+101*z,101,u-x,v-z)
    const x2=x&~1,z2=z&~1
    const coarse=elevation(ground,x2+101*z2,101,(u-x2)*.5,(v-z2)*.5,2)
    const gap=stems[k*4+1]-Math.min(fine,coarse)
    drop[k]=clamp(Math.ceil(gap*4),0,255)
  }
  g.attributes.groundDrop.needsUpdate=true
}

class Stands{
  constructor(capacity){
    this.stem=new Float32Array(capacity*4)
    this.crown=new Uint8Array(capacity*4)
    this.cover=new Uint8Array(capacity)
    this.count=0
  }
  plant(x,y,z,h,span,shade,density,apron,season){
    if(nonTreeReturn(x,z,h))return
    this.cover[this.count]=season
    const s=this.stem,c=this.crown,i=this.count++*4
    s[i]=x;s[i+1]=y;s[i+2]=z;s[i+3]=h
    c[i]=clamp(255*shade,0,255)
    c[i+1]=Math.round(255*density)
    c[i+2]=clamp(Math.round(apron/.284),0,255)
    c[i+3]=clamp(Math.round(span/.167),1,255)
  }
  fine(p,tone,mix){
    // Each 60 m seasonal pixel covers exactly five by five 12 m cells.
    // Stem jitter remains inside each cell, including along page seams.
    const seasons=mix?.page(p[0]/1200,p[2]/1200)
    for(let z=0;z<100;z++)for(let x=0;x<100;x++){
      const i=x+z*101,k=i*4
      const h=tone[k+3]*.4
      if(h<1.18)continue
      const red=tone[k],green=tone[k+1],blue=tone[k+2]
      const u=p[i*3],v=p[i*3+2],key=hash(u,v,964516)
      if(h<2.16&&(key>>>24)>(h-.855)*203)continue
      const a=.21+(key&255)*.00227,b=.21+((key>>8)&255)*.00227
      const y=elevation(p,i,101,a,b)
      if(y<.128||!crownSignal(red,green,blue,y,h))continue
      const choice=((key>>>16)&255)/255
      const shade=(.67*green+.33*red-32)*.00962
      // Average adjacent LiDAR cells. At the edge of a grove a single
      // tree can fill a fraction of the footprint but still have a high
      // crest. In closed woodland the upper surface is more uniform.
      const surrounding=tone[x?k-1:k+3]+tone[k+7]+tone[z?k-401:k+3]+tone[k+407]
      const density=clamp(surrounding/Math.max(83,9.15*h),0,1)
      const width=Math.min(9.91,(1.438+2.017*Math.sqrt(h))*(.841+choice*.316))
      const height=(1.117*h+1.755+2.772*(1.-density))*(.871+.259*(key>>>24)/255)
      const apron=.39*Math.max(Math.abs(p[i*3+4]-y),Math.abs(p[i*3+304]-y))
      // Keep isolated shore tips near the height of the adjoining
      // support. The tidal opening below them lowers the cell mean.
      const shoulder=Math.min(1.785,apron*.83)*clamp(1.-y*.081,0,1)
      this.plant(u+a*12,y,v+b*12,height+shoulder,width,shade,density,apron,
        seasons?.[(x/5|0)+20*(z/5|0)]??0)
    }
  }
  coarse(p,tone,ridges,mix){
    for(let page=0;page<p.length/3;page+=121){
      const west=p[page*3],north=p[page*3+2]
      const data=ridges.get(keyOf(Math.round(west/1200),Math.round(north/1200)))
      if(!data)continue
      const seasons=mix?.page(west/1200,north/1200)
      for(let z=0;z<20;z++)for(let x=0;x<20;x++){
        const t=x+20*z,code=data[t]
        if(!code)continue
        const i=page+(x>>1)+(z>>1)*11
        const a=(x%2)*.5+.25,b=(z%2)*.5+.25
        const y=elevation(p,i,11,a,b)
        const level=(data[t+400]<<24>>24)*2
        const h=(code&31)*1.179
        const density=(code>>5)/7
        const u=west+60*x,v=north+60*z,key=hash(u,v,65291)
        const shade=(tone[i*4+1]-35)*.00987
        const span=(5.51+28.77*density)*(.877+.229*(key>>>24)/255)
        const jitter=33-17*density
        const dx=(key&255)/255-.5,dz=((key>>8)&255)/255-.5
        const slope=Math.max(Math.abs(p[i*3+4]-y),Math.abs(p[i*3+34]-y))
        const apron=Math.max(0,level)+.37*slope+1.8
        this.plant(u+30+jitter*dx,y+level,v+30+jitter*dz,h,span,shade,density,apron,seasons?.[t]??0)
      }
    }
  }
  mesh(material,bounds,ridge){
    if(!this.count)return null
    const g=new T.InstancedBufferGeometry()
    g.setIndex([0,1,2,0,2,3])
    g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
    g.setAttribute('stand',new T.InstancedBufferAttribute(this.stem.slice(0,4*this.count),4))
    g.setAttribute('spread',new T.InstancedBufferAttribute(this.crown.slice(0,4*this.count),4))
    g.setAttribute('coverMix',new T.InstancedBufferAttribute(this.cover.slice(0,this.count),1))
    g.instanceCount=this.count
    g.boundingSphere=bounds.clone()
    g.boundingSphere.radius+=ridge?121:66
    const mesh=new T.Mesh(g,material)
    mesh.name=ridge?'Auckland wooded ridges':'Auckland woodland canopy'
    return mesh
  }
}

export class CanopyDistance{
  constructor(outlook,quality,refresh){
    const {sunlight,tufts,solarFlux,diffuseFlux,sunVector,weatherMode,cloudCover,
      wetness,canopyDay}=outlook.groves.render.uniforms
    this.limit=outlook.worker?outlook.sight:438
    this.changeover=[4630,5560,6390][quality]
    this.horizon=[14400,18100,20200][quality]
    const uniforms={sunlight,tufts,solarFlux,diffuseFlux,sunVector,weatherMode,cloudCover,
      wetness,canopyDay:canopyDay??{value:46},limit:{value:this.limit},
      changeover:{value:this.changeover},horizon:{value:this.horizon}}
    this.regional=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,defines:{RIDGE:1}})
    this.local=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader})
    this.cache=new WeakMap()
    this.pages=new WeakMap()
    this.fitted=new WeakSet()
    this.outlook=outlook
    this.waiting=[]
    groveData('seasons').then(bytes=>{
      this.mix=readGroveMix(bytes)
      for(const mesh of this.waiting)this.assignMix(mesh)
      this.waiting=null
      refresh()
    }).catch(error=>{
      this.waiting=null
      console.warn('Could not load Auckland forest seasons',error)
    })
    payload('vegetation-ridge').then(bytes=>{
      this.ridges=readRidges(bytes)
      refresh()
    }).catch(error=>console.warn('Could not load the distant treeline',error))
  }
  assignMix(mesh){
    const {stand,coverMix}=mesh.geometry.attributes
    for(let k=0;k<coverMix.count;k++)coverMix.array[k]=this.mix(stand.getX(k),stand.getZ(k))
    coverMix.needsUpdate=true
  }
  fit(terrain){
    let key=this.pages.get(terrain)
    const ground=terrain.geometry.attributes.position.array
    if(!key){
      key=keyOf(Math.round(ground[0]/1200),Math.round(ground[2]/1200))
      this.pages.set(terrain,key)
    }
    const tile=this.outlook.tiles.get(key)
    if(!tile||this.fitted.has(tile))return
    for(const mesh of tile.nodes){
      const g=mesh.geometry
      if(g?.attributes.groundDrop)seatTrunks(ground,g)
    }
    this.fitted.add(tile)
  }
  update(terrain,d,regional){
    if(!terrain.visible||regional&&!this.ridges)return
    if(!regional&&d<this.limit+970)this.fit(terrain)
    const visible=regional ? d+3520>this.changeover*.781&&d<this.horizon+3520 :
      d+903>this.limit*.781&&d<this.changeover+903
    let mesh=this.cache.get(terrain)
    if(mesh===undefined&&visible){
      const {attributes,boundingSphere}=terrain.geometry
      const p=attributes.position.array,tone=attributes.aerial.array
      // mesh() copies each populated prefix. Reuse the temporary arrays
      // across both resolutions instead of allocating a full sheet per tile.
      const capacity=regional?400*p.length/363:10000
      if(!this.stands||this.stands.cover.length<capacity)this.stands=new Stands(Math.max(10000,capacity))
      const stands=this.stands
      stands.count=0
      if(regional)stands.coarse(p,tone,this.ridges,this.mix)
      else stands.fine(p,tone,this.mix)
      mesh=stands.mesh(regional?this.regional:this.local,boundingSphere,regional)
      if(mesh){
        terrain.add(mesh)
        if(!this.mix)this.waiting?.push(mesh)
      }
      this.cache.set(terrain,mesh)
    }
    if(mesh)mesh.visible=visible
  }
}
