import * as T from '../../vendor/three/three.module.js'
import {lawnGLSL} from './canopy-calendar.js'
import {measuredSurface} from '../surface.js'
import {sealGLSL} from './asphalt.js'
import {coastScan} from './shore-material.js'
import {home} from './archive.js'
import {rainGround} from './rain-tags.js'
import {accessDetail} from './access-material.js'
import {deckGLSL} from './airport-finish.js'
import {packSward,swardGLSL} from './vegetation-sward.js'
import {packDuff} from './vegetation-duff-scan.js'

// A texture array keeps all the measured normal fields in one sampler,
// even on WebGL implementations limited to 16 fragment texture units.
export function groundNormals(mat){
  if(mat.groundNormals)return mat.groundNormals
  const order=['road','lawn','path','earth','aggregate',mat.aggregate.map,mat.earth.map,mat.stoneGrain,mat.fractures,mat.path.map,mat.moss,
    mat.cliff_side,mat.seaside_rock,mat.sand_02,mat.coast_sand_01,mat.coast_depth]
  const n=[512,1024,1536][mat.plantQuality||0]
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=n
  const g=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
  const pixels=new Uint8Array(n*n*4*order.length)
  for(let i=0;i<order.length;i++){
    const source=typeof order[i]==='string'?mat[order[i]].normalMap.image:order[i].image
    // The low memory path hands us pre-flipped ImageBitmaps.
    const flip=typeof ImageBitmap!=='undefined'&&source instanceof ImageBitmap
    g.setTransform(1,0,0,flip?1:-1,0,flip?0:n)
    g.drawImage(source,0,0,n,n)
    pixels.set(g.getImageData(0,0,n,n).data,i*n*n*4)
  }
  packDuff(pixels,g,n,mat)
  packSward(pixels,g,n,mat)
  const tex=new T.DataArrayTexture(pixels,n,n,order.length)
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.magFilter=T.LinearFilter
  tex.generateMipmaps=true
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.anisotropy=mat.plantQuality===2?12:mat.plantQuality?8:4
  tex.needsUpdate=true
  mat.groundNormals=tex
  return tex
}
const c=home.cos,s=home.sin
const grain=`
uniform highp sampler2DArray normalLayers;
vec3 stoneLayer(vec2 uv,float layer){
  vec4 value=texture(normalLayers,vec3(uv,layer));
  return sRGBTransferEOTF(value).rgb;
}
vec2 landSlope=vec2(0.);
float landRoughness=.89;
float fleckHash(vec2 v){
  vec3 a=fract(v.xyx*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float flecks(vec2 v){
  vec2 a=floor(v),f=fract(v);f=f*f*(3.-2.*f);
  return mix(mix(fleckHash(a),fleckHash(a+vec2(1.,0.)),f.x),
    mix(fleckHash(a+vec2(0.,1.)),fleckHash(a+1.),f.x),f.y);
}
vec2 relief(vec2 uv,float layer){
  vec3 n=texture(normalLayers,vec3(uv,layer)).xyz*2.-1.;
  return n.xy/max(.42,n.z);
}
${coastScan}
${lawnGLSL}
uniform float turfCalendar;
${swardGLSL}
vec2 vergeEye(){
  vec3 v=transpose(mat3(viewMatrix))*vViewPosition;
  return vec2(v.x*${c}+v.z*${s},v.z*${c}-v.x*${s})/max(.93,v.y);
}
vec3 turfSurface(vec2 p,vec3 tint,float exposed,bool mown){
  float deep=flecks(p*.133);
  // Cross the mowing directions on two independent, skew grids. An
  // axis swap with both frequencies swapped produces parallel ridges.
  vec2 cut=mat2(.848,-.529,.529,.848)*p;
  vec2 sweep=mat2(.719,.695,-.695,.719)*p;
  // Longer uneven swaths from the mower, with softer edges where
  // a second direction of cut crosses the first.
  float strip=flecks(cut*vec2(.721,.279)+deep*.671)+.17*flecks(sweep*vec2(.983,3.071));
  float leaf=flecks(p*2.98)+.49*flecks(p*10.46);
  // A small bend in both lookups interrupts a tiled scan without
  // stretching the fibres at high world coordinates.
  vec2 detail=p/2.1+vec2(strip,deep)*.087;
  vec3 fibre=texture2D(turf,detail).rgb;
  vec3 second=texture2D(turf,sweep*.377+vec2(deep,strip)*.083).rgb;
  float thatch=deep*.46+strip*.26+leaf*.37;
  // Infer the state of the grass from the green excess in the aerial
  // image. Limit the signal to broad, sunlit regions with healthy chroma,
  // so a roof, a passing car or a baked shadow cannot appear in the grass.
  float moist=clamp((tint.g-tint.r)*8.6+.55-.21*exposed,0.,1.);
  float sand=0.;
  if(photoArea.z>0.){
    vec2 st=((p-photoArea.xy)/1200.-.5)*photoArea.z+.5;
    float lod=clamp(log2(max(1.,.0018/max(.00005,1.-photoArea.z))),0.,1.35);
    vec3 nearRGB=textureLod(aerialImage,st,lod).rgb;
    float chroma=(nearRGB.g-nearRGB.r)*.63+(nearRGB.g-nearRGB.b)*.37;
    float green=smoothstep(.005,.037,chroma)*smoothstep(.032,.107,nearRGB.g);
    float ratio=chroma/max(.071,nearRGB.g);
    float ochre=(nearRGB.r-nearRGB.b)/max(.08,nearRGB.r);
    // Thin yellow cover and grey paint both return little excess
    // green. Only use chromatic photo samples for the moisture cue.
    float greenShare=smoothstep(.059,.327,ratio);
    float sheltered=1.-smoothstep(.046,.149,nearRGB.g);
    moist=mix(moist,greenShare,green*.847);
    moist+=.271*sheltered*(.66+.34*greenShare);
    sand=smoothstep(.134,.62,ochre)*smoothstep(.052,.197,nearRGB.r)*(1.-green);
  }
  // In late summer exposed berms turn olive first. Keep broad differences
  // in water availability separate from the tiny yellowing leaf clusters.
  vec2 season=lawnCycle(turfCalendar);
  float stand=flecks(p*.073)+.343*flecks(p*.332);
  // The rolling paint includes sealed crossings and kerb returns. Its
  // mip chain estimates the proportion of hard surface near this point.
  // Use it only to dry and wear the grass on the turf side of the seam.
  float margin=0.,apronDust=0.;
  vec2 dx=dFdx(p),dy=dFdy(p);
  // Use the pixel area for the anisotropic turf scan. Keep the long
  // axis for unfiltered flecks so oblique views never shimmer.
  float scale=length(abs(dx)+abs(dy));
  float fibreScale=max(sqrt(abs(dx.x*dy.y-dx.y*dy.x)),.249*max(length(dx),length(dy)));
  float nearEdge=1.-smoothstep(11.,16.,length(vViewPosition));
  vec2 focus=(p-focusPatch.xy)*focusPatch.z;
  if(nearEdge>.001&&focusPatch.z>0.&&max(abs(focus.x),abs(focus.y))<.46){
    float lod=log2(float(textureSize(finePaint,0).x)*focusPatch.z*.181);
    vec2 edge=textureLod(finePaint,focus+.5,lod).rg;
    // Normal grass starts at green=32/255. Wider neighbourhoods
    // estimate wear from shoes and wheels without tinting the paving.
    margin=smoothstep(.163,.541,edge.r+edge.g)*nearEdge;
    vec2 reach=textureLod(finePaint,focus+.5,lod+1.75).rg;
    apronDust=smoothstep(.193,.633,reach.r+reach.g)*nearEdge;
  }
  // Past the rolling mask, read the same indicators from the
  // per-block material map. Its twelve-centimetre texels still
  // resolve the broader dry strip adjoining a footpath or drive.
  float reachLand=1.-smoothstep(34.,76.,length(vViewPosition));
  float mixLand=reachLand*(1.-nearEdge);
  if(mixLand>.001){
    float lod=max(0.,log2(float(textureSize(map,0).x)*(.215/124.)));
    vec2 edge=textureLod(map,vMapUv,lod).rg;
    vec2 swept=textureLod(map,vMapUv,lod+1.47).rg;
    margin+=.823*smoothstep(.177,.553,edge.r+edge.g)*mixLand;
    apronDust+=.949*smoothstep(.197,.633,swept.r+swept.g)*mixLand;
  }
  // In the lee of a wall the reduced wind and sun retain moisture.
  moist+=.31*shelter;
  float water=clamp(.83*moist+.39*(1.-exposed)+.531*(stand-.665)-.349*sand,0.,1.);
  float cured=season.y*smoothstep(.009,1.05,.546+.436*exposed-.874*water);
  float dry=smoothstep(.663,1.297,.673*thatch+.386*cured+.207*margin+.093*sand-.097*water);
  float green=clamp(.415+.357*water+.331*(1.-season.x)-.286*cured-.113*exposed+.127*deep,0.,1.);
  vec3 pigment=mown?cutPigment(season.x,green,cured):
    mix(vec3(.166,.281,.064),vec3(.086,.257,.061),green);
  vec3 grass=mix(fibre,second,.189+.301*smoothstep(.173,1.064,strip))*pigment;
  grass*=mix(vec3(.566,.638,.771),vec3(1.117,1.132,1.021),smoothstep(.033,1.108,strip));
  if(!mown)grass*=mix(vec3(1.),vec3(1.492,1.,1.044),cured);
  grass*=mix(vec3(1.),vec3(1.722,1.213,1.408),dry*(mown?.671:1.));
  // Most of the dry colour is the open thatch between green
  // shoots. Avoid making an entire clump turn lemon yellow.
  float straw=smoothstep(.173,.893,dry+.223*cured);
  grass*=mix(vec3(1.),vec3(.935,.957,1.115),straw);
  grass*=.631+.431*leaf;
  grass*=.745+.285*exposed;
  // A second, coarser return from the lawn scan preserves clumps
  // once individual leaves filter together. Keep its footprint tied
  // to the ground axes rather than a discontinuous material ID. Local
  // departures from the measured mean carry the colour of dried tips.
  float middle=(.415+.585*smoothstep(.014,.071,scale))*reachLand;
  if(middle>.001){
    mat2 swath=mat2(.113,.077,-.077,.113);
    vec2 place=swath*p+vec2(deep,stand)*.133;
    vec3 tones=textureGrad(turf,place,swath*dx,swath*dy).rgb;
    vec3 variation=tones/vec3(.3234,.2387,.1088)-1.;
    float textureShade=clamp(variation.g,-.5,.591);
    float mixedGrass=clamp(variation.r-variation.g,-.263,.267);
    float stalk=1.08*textureShade+.267*mixedGrass;
    grass*=vec3(1.)+middle*(vec3(stalk)+mixedGrass*vec3(.792,.035,-.537));
  }
  float blades=1.-smoothstep(.017,.103,scale);
  float loose=0.;
  if(blades>.002){
    // Alternate the dominant lay across broad patches. Fade grains
    // to their mean as a pixel grows wider than an individual blade.
    float lay=smoothstep(.184,1.132,stand);
    float clump=flecks(cut*vec2(10.1,17.6)+.359*leaf);
    float comb=flecks(sweep*vec2(9.86,19.6)+.417*leaf);
    float base=flecks(p*38.76)-.5;
    float tips=flecks(cut*96.8)-.5;
    loose=base*(1.-smoothstep(.014,.052,scale))+.32*tips*(1.-smoothstep(.006,.019,scale));
    float body=(clump-.5)*(.563-.287*lay)+(comb-.5)*(.297+.287*lay)+loose*.447;
    // Give the tufts a slight lean along the dominant cutting direction.
    // The photo normal still supplies the fine relief between clumps.
    vec2 reliefLay=vec2((clump-.5)*(1.-lay),(comb-.5)*lay);
    landSlope+=blades*vec2(.378*reliefLay.x-.123*reliefLay.y,
                           .327*reliefLay.x+.43*reliefLay.y);
    grass*=1.+blades*body;
    grass*=mix(vec3(1.),vec3(1.694,1.362,1.08),blades*(.357+.643*dry)*smoothstep(.527,.859,mix(clump,comb,.216+.559*lay)));
  }
  // Scuffed turf reads as a dark break under the leaf layer. Expose
  // litter and basalt-rich soil in patches along the busiest edges.
  float mottled=thatch+.103*loose+.116*sand-.091*water;
  float trampled=smoothstep(1.,1.227,mottled+.048*stand+.327*margin);
  if(trampled>.008){
    vec3 earth=stoneLayer(p*.469,6.)*vec3(.586,.538,.439);
    grass=mix(grass,earth,.687*trampled);
  }
  float runnel=smoothstep(.771,1.33,.471*thatch+.319*leaf+.317*strip+.312*apronDust);
  float churn=apronDust*runnel;
  grass*=mix(vec3(1.),vec3(1.143,.809,.872),churn);
  grass*=1.-(.279*margin+.176*apronDust)*(.473+.827*leaf);
  // Coarser blades survive at sheltered edges. Exposed, mown ground
  // has intermittent straw and a more varied moisture gradient.
  grass*=1.+(stand-.68)*(.203+.192*exposed)+.113*(deep-.5);
  grass*=mix(vec3(1.),vec3(.913,.929,1.034),water*(.832+.168*margin));
  // Very fine variation falls away as its projected width drops
  // through a pixel. The edge still carries the broader contact tone.
  grass*=1.-.063*blades*margin*(1.+loose);
  vec4 turfSample=texture(normalLayers,vec3(detail,1.));
  vec3 normalMapValue=turfSample.xyz*2.-1.;
  landSlope+=normalMapValue.xy/max(.42,normalMapValue.z)*(.917+loose*.531);
  if(mown&&fibreScale<.095){
    float close=(1.-smoothstep(.033,.095,fibreScale))*(1.-.813*trampled);
    vec3 bladesBelow=shortLeaves(detail,vergeEye(),fibreScale,turfSample.a,dx,dy,close);
    grass*=mix(vec3(1.),bladesBelow,close);
  }
  landRoughness=.986;
  return grass;
}
${deckGLSL}
// Reclaimed land is cast in bays. Align their long axes with the
// finger wharves and rotate at the two faces of the container terminal.
vec3 castConcrete(vec2 p,vec3 pavement,vec3 cracks){
  vec2 axis=vec2(.943,.333);
  if(p.x>2720.)axis=p.y< -1691.?vec2(.993,.118):vec2(.982,-.189);
  else if(p.x>620.&&p.x<990.&&p.y< -1830.)axis=vec2(.928,.373);
  vec2 pitch=vec2(3.619,5.946);
  deckBasis(p,axis,pitch);
  vec2 st=mat2(axis.x,-axis.y,axis.y,axis.x)*p;
  vec2 slab=st/pitch;
  float joinWidth=max(.00036,max(fwidth(slab.x),fwidth(slab.y)));
  vec2 edge=abs(fract(slab+.5)-.5);
  float d=min(edge.x,edge.y);
  float seam=(1.-smoothstep(.0008,.0021+joinWidth*.68,d))*min(1.,.0051/joinWidth);
  float id=fleckHash(floor(slab));
  float salt=flecks(st*.331)+.274*flecks(st*1.873);
  float bronze=flecks(st*.096)*.67+flecks(st*vec2(.51,.123))*.33;
  float spall=1.-smoothstep(.015,.151,cracks.g);
  float cut=(1.-smoothstep(.001,.023,d))*(.296+.7*salt);
  vec2 uv=st*.457+vec2(.193,.691)*id;
  vec3 grit=stoneLayer(uv,7.);
  vec3 aggregate=stoneLayer(uv*.653,5.);
  float exposed=smoothstep(.45,.915,bronze);
  vec3 cement=vec3(.297,.291,.273)*(.651+.247*salt+.262*id);
  cement*=mix(vec3(.871,.862,.861),vec3(1.14,1.113,1.038),bronze);
  cement*=.74+.97*grit.r+aggregate.r*.177;
  cement=mix(cement,pavement*.73,.21);
  cement*=1.-.493*spall*exposed;
  cement*=1.-.731*seam-.107*cut;
  landSlope=relief(uv,4.)*.29+relief(st*.247,2.)*.213;
  landRoughness=.847-.108*salt+.118*seam;
  return cement;
}
${sealGLSL}
float roadPits=0.;
float sealAge=0.;
vec3 weatheredChip(vec2 p,vec2 uv,vec3 colour,vec3 old,float coating,float paint){
  colour*=binderGain(roadbed,uv);
  vec2 chips=p*.534;
  vec3 grit=stoneLayer(chips,7.);
  float patchTone=flecks(p*.295)+.31*flecks(p*.751)+.117*flecks(p*4.684);
  float fade=smoothstep(.418,.946,patchTone);
  float macro=flecks(p*.074)+.31*flecks(p*.801);
  float split=1.-smoothstep(.024,.061,old.g);
  float fleck=wornBinder(grit);
  float rut=1.-smoothstep(.723,.984,coating);
  colour*=.666+.179*fade+.307*macro;
  // The coarse seal has pale fractured faces surrounded by dark tar.
  // Use the same embedded stones to interrupt the road paint. The
  // aggregate scan carries its own mip-filtered grain into the distance.
  float area=abs(dot(dFdx(p),vec2(dFdy(p).y,-dFdy(p).x)));
  float fine=1.-smoothstep(.014,.091,sqrt(area));
  float face=smoothstep(.056,.151,grit.r);
  roadPits=1.-smoothstep(.024,.079,grit.r);
  sealAge=clamp(.39*macro+.53*fade+.18*rut,0.,1.);
  float stone=(face-.21)*.396+(fleck-.13)*.318-(roadPits-.461)*.184;
  // Recover the bright chips and deep binder at walking height. The
  // extra contrast follows the scan into its mips and does not shimmer
  // at the horizon. Aggregate faces vary with the polishing of wheel paths.
  float granite=clamp((grit.r-.065)*4.83+(grit.g-.042)*5.51,-.441,.783);
  colour*=.921+fine*(stone+granite*(.893-.421*rut));
  colour+=vec3(.043,.042,.04)*smoothstep(.126,.242,grit.r);
  // Broken bond is local to older fields of the seal. Fade narrow
  // fractures before the pixel footprint is wider than the crack.
  float craze=split*smoothstep(.424,.769,patchTone)*(.179+.821*fine);
  colour*=1.-.684*craze;
  colour*=clamp(1.765*coating-.765,.511,1.);
  landRoughness=.924-.076*fade-.123*rut;
  #ifdef RELIEF_STEPS
    vec3 surface=texture2D(reliefMap,uv).rgb;
    landRoughness=clamp(landRoughness+1.876*(surface.b-.931),.682,.985);
    colour*=clamp(1.+1.08*(surface.r-.966),.74,1.065);
  #endif
  landSlope=relief(uv,0.)*mix(.749-.208*rut,.255,paint);
  landSlope+=relief(chips,4.)*((.118+.302*roadPits+.362*craze)*fine*(1.-paint));
  return colour;
}
vec2 binderUV(vec2 xz){
  vec2 uv=xz/4.65;
  #ifdef RELIEF_STEPS
    vec3 v=transpose(mat3(viewMatrix))*vViewPosition;
    float nearAmount=1.-smoothstep(4.9,11.3,length(v));
    vec2 slope=vec2(v.x*${c}+v.z*${s},v.z*${c}-v.x*${s});
    vec2 ray=slope*(.0138/4.65)*nearAmount/max(.89,v.y);
    uv=surfaceUV(uv,ray,dFdx(uv),dFdy(uv));
  #endif
  return uv;
}
${accessDetail}
`
export const terrainGrain=grain.slice(0,grain.indexOf('uniform float turfCalendar'))
export function groundFinish(shader,mat,library=grain){
  shader.uniforms.normalLayers={value:groundNormals(mat)}
  if(library===grain)shader.uniforms.turfCalendar=mat.weather?.canopyDay||{value:46}
  shader.fragmentShader=shader.fragmentShader
    .replace('vec3 groundTexture(',library+'\nvec3 groundTexture(')
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=landRoughness;')
    .replace('#include <normal_fragment_maps>',`
      vec3 reliefAxis=vec3(landSlope.x*${c}-landSlope.y*${s},0.,landSlope.y*${c}+landSlope.x*${s});
      reliefAxis+=vec3(rockSlope.x*${c}-rockSlope.z*${s},rockSlope.y,rockSlope.z*${c}+rockSlope.x*${s});
      normal=normalize(normal+mat3(viewMatrix)*reliefAxis);
    `)
  if(mat.roadRelief)measuredSurface(shader,mat.roadRelief)
  if(library===grain)rainGround(shader)
}

// Detached strata and rockfall use the same projections, wet line and
// measured surface response as the attached face of the headland.
export function coastalStone(mat){
  const rock=new T.MeshStandardMaterial({vertexColors:true,roughness:.863,side:T.DoubleSide})
  rock.customProgramCacheKey=()=> 'Auckland outcrops'
  rock.onBeforeCompile=shader=>{
    const frame=`
      varying vec4 terrainFrame;
      varying vec2 cellPosition;
    `
    shader.vertexShader=frame+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 surveyPoint=(modelMatrix*vec4(position,1.)).xyz;
      cellPosition=vec2(surveyPoint.x*${c}+surveyPoint.z*${s},surveyPoint.z*${c}-surveyPoint.x*${s})+vec2(${home.x},${home.z});
      terrainFrame=vec4(normal,surveyPoint.y+${home.alt});
    `)
    shader.fragmentShader=frame+shader.fragmentShader
      .replace('#include <map_pars_fragment>',`
        const vec3 beachSection=vec3(1.,0.,0.);
        vec3 groundTexture(vec2 p){
          vec3 col;
          shoreFinish(p,.611,1.,vec3(.09),vec3(.09),col);
          return col;
        }
      `)
      .replace('#include <map_fragment>','diffuseColor.rgb*=groundTexture(cellPosition);')
    groundFinish(shader,mat,terrainGrain)
  }
  return rock
}
