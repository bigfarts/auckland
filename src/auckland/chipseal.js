import {deckGain} from './terrain-lanes.js'
import {sealGLSL} from './asphalt.js'
import * as T from '../../vendor/three/three.module.js'

// Analytic markings in the sloping road's metre coordinates. Coverage is
// integrated across the pixel so white thermoplastic stays white, even
// at grazing angles. No coplanar decal meshes or screen-space dashes.
const profile=`
varying vec4 lane;
varying vec4 edge;
varying vec2 arms;
`
// The ground shader and elevated surfaces use the same 4.65 m scan.
// Integrate individual fractured faces into the binder as they become
// too small to resolve. All three inputs already have filtered mips.
const aggregate=`
float sealChips(vec3 stone,float pits,float nearGrain){
  float face=smoothstep(.056,.151,stone.r);
  return 1.+nearGrain*((face-.21)*.327+(wornBinder(stone)-.13)*.215-(pits-.461)*.157);
}
`
const surface=`
uniform sampler2D fractures;
uniform sampler2D stoneGrain;
${sealGLSL}
${aggregate}
float laneRoughness;
float coverage(float dist,float radius,float footprint){
  float px=max(.001,footprint);
  float l=abs(dist)-.5*px;
  return clamp((min(l+px,radius)-max(l,-radius))/px,0.,1.);
}
float pulse(float value,float spacing,float length){
  float phase=mod(value+spacing*.5,spacing)-spacing*.5;
  float df=fwidth(value);
  return mix(coverage(phase,.5*length,df),length/spacing,smoothstep(.62*spacing,1.33*spacing,df));
}
vec3 chipseal(vec2 metric,vec2 uv){
  vec3 tar=texture2D(map,uv).rgb*binderGain(map,uv);
  vec3 old=texture2D(stoneGrain,uv.yx*.386+vec2(.752,.411)).rgb;
  vec3 fine=texture2D(stoneGrain,uv*3.637).rgb;
  vec3 weather=texture2D(fractures,uv*.267).rgb;
  float variation=clamp(dot(old,vec3(.398,.662,.246)),.031,.75);
  float halfWidth=lane.x;
  float laneWidth=lane.y;
  float x=metric.x,s=metric.y;
  float distRight=x+halfWidth,distLeft=halfWidth-x;
  float across=min(distRight,distLeft);
  float outer=min(x+edge.x,edge.y-x);
  float shift=clamp(tar.g-.18,-.234,.213)*.036;
  float dc=mod(distRight+laneWidth*.5,laneWidth)-laneWidth*.5;
  // Track centres are measured from the middle of each lane. A merge
  // changes lane width but the vehicle's axle width stays the same.
  float tyre=abs(.5*laneWidth-abs(dc)-.844+(old.g-.043)*.771);
  float footprint=max(fwidth(distRight),fwidth(distLeft));
  float wheel=1.-smoothstep(.048,.504+footprint,tyre);
  wheel*=smoothstep(-.1,.57,across)*(1.-smoothstep(.15,1.137,footprint));
  float centre=coverage(dc+shift,.068,footprint)*pulse(s,10.71,3.1);
  centre*=smoothstep(.36,1.246,across);
  // Each fork has its own measured wedge. Both halves meet at the seam.
  float gore=x<0.?edge.z:edge.w;
  float gx=abs(gore);
  float chev=(x<0.?arms.x:arms.y)+1.08*sign(gore)*outer;
  float hatched=pulse(chev,10.94,1.21)*smoothstep(.264,1.59,gx)*smoothstep(.031,.148,-across);
  float width=.073+.036*smoothstep(.119,.777,gx);
  float side=coverage(across+shift,width,footprint)*(x<0.?lane.z:lane.w);
  float stroke=max(max(side,centre),hatched);
  float resolved=1.-smoothstep(.018,.124,length(fwidth(metric)));
  float pits=1.-smoothstep(.024,.079,fine.r);
  float sealPatch=smoothstep(.035,.155,weather.g);
  // Aged thermoplastic wears first where a tyre crosses an aggregate
  // void. Filter the loss of paint separately from the width and phase.
  float bare=smoothstep(.861,1.324,pits+.337*sealPatch+.373*wheel)*resolved;
  float wear=clamp(.652+.542*(tar.g-.227)+.238*(fine.r-.065)-.412*bare,.094,.873);
  vec3 paint=vec3(.679,.681,.661)*(.927+variation*.411);
  vec3 asphalt=mix(tar,.67*old,.186)*vec3(.191,.219,.248);
  asphalt*=.802+.496*variation+.147*sealPatch+.23*fine.g;
  asphalt*=sealChips(fine,pits,resolved);
  asphalt+=vec3(.032,.031,.029)*smoothstep(.127,.247,fine.r);
  asphalt*=1.-wheel*(.143+.084*sealPatch);
  laneRoughness=mix(.923-.075*sealPatch-.127*wheel,.773+.109*bare,stroke*wear);
  asphalt*=1.-.19*smoothstep(-.03,.43,-across);
  float rim=1.-.59*exp2(-3.15*max(outer,0.))*(1.-smoothstep(.1,.41,gx));
  return mix(asphalt,paint,stroke*wear)*rim;
}
`
export function chipseal(mat){
  const material=new T.MeshStandardMaterial({map:mat.road.map,normalMap:mat.road.normalMap,
    normalScale:new T.Vector2(.37,.37),roughness:.877,vertexColors:true,side:T.DoubleSide})
  material.customProgramCacheKey=()=> 'Motorway chipseal'
  material.onBeforeCompile=s=>{
    s.uniforms.fractures={value:mat.fractures}
    s.uniforms.stoneGrain={value:mat.stoneGrain}
    s.vertexShader='attribute vec2 chain;\nattribute vec4 lining;\nattribute vec4 kerbs;\n'+profile+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nlane=lining;edge=kerbs;arms=chain;')
    s.fragmentShader=profile+s.fragmentShader
      .replace('#include <map_pars_fragment>','#include <map_pars_fragment>\n'+surface)
      .replace('#include <map_fragment>','diffuseColor.rgb*=chipseal(vMapUv*4.65,vMapUv);')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=laneRoughness;')
  }
  return material
}

// The epoxy wearing course on the steel deck has much finer texture than
// the weathered city roads. Keep chip detail, subtract the broad low
// frequencies of the scan and add the polish along each wheel path.
export function deckSurface(mat){
  const deck=new T.MeshStandardMaterial({map:mat.road.map,normalMap:mat.road.normalMap,
    roughness:.891,normalScale:new T.Vector2(.245,.245),vertexColors:true})
  deck.userData.tile=4.65
  deck.customProgramCacheKey=()=> 'Harbour deck'
  deck.onBeforeCompile=s=>{
    s.uniforms.stoneGrain={value:mat.stoneGrain}
    s.fragmentShader='uniform sampler2D stoneGrain;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`
      vec2 m=vMapUv*4.65;
      float side=abs(m.x),station=m.y;
      float outside=16.934+max(0.,1.-station/(m.x>0.?88.:182.))*(m.x>0.?5.622:3.13);
      vec3 grain=texture2D(map,vMapUv).rgb;
      vec3 low=textureLod(map,vMapUv,5.7).rgb;
      float chips=texture2D(stoneGrain,vMapUv.yx*2.361).g;
      float aged=texture2D(stoneGrain,vMapUv*vec2(.48,.119)+.624).g;
      float px=fwidth(side);
      float c0=side<7.4?abs(side-3.114)-1.535:abs(side-12.322)-1.907;
      float tyre=abs(abs(c0)-.844+(aged-.044)*.79);
      float rut=1.-smoothstep(.04,.577+px,tyre);
      rut*=1.-smoothstep(.334,1.15,px);
      float deposit=1.-smoothstep(.166,.938,abs(c0));
      float fade=1.-.44*exp2(-3.71*max(0.,min(outside-side,side-.219)));
      fade*=1.-.34*exp2(-3.21*abs(side-7.372))*smoothstep(573.,612.,station)*(1.-smoothstep(971.,1006.,station));
      float seam=min(min(abs(station-71.12),abs(station-1090.9)),min(abs(station-493.3),abs(station-1389.)));
      fade*=1.-.701*(1.-smoothstep(.042,.089+fwidth(station)*.51,seam))*(1.-smoothstep(.13,.68,fwidth(station)));
      vec3 atlas=grain-0.83*low-vec3(.041,.039,.037);
      // Do not bring back unmipped noise when looking along the bridge.
      float variation=clamp(1.+(aged-.043)*1.98+(chips-.043)*3.71-.119*rut+.049*deposit,.46,1.43);
      // Exposed epoxy is cooler and finer than the swept street seal.
      // The ochre separator has its own coating and original gain.
      vec3 base=vec3(.0476,.0484,.0511);
      #ifdef USE_COLOR
        if(abs(vColor.r-vColor.b)<.14)base=vec3(.0439,.0472,.0521);
      #endif
      diffuseColor.rgb*=max(vec3(.006),base*variation+.121*atlas)*fade;
      `)
      .replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor-.127*rut+.69*(chips-.043),.563,.974);
      `)
  }
  return deck
}

// The surface under painted local bridges uses the regular street
// aggregate, height and crack maps. A continuous lane coordinate lets
// the polished tracks turn with the kerbs. No extra samplers or passes.
export function bridgeRoad(mat){
  const road=mat.road.clone(),finish=mat.road.onBeforeCompile
  // Account for the pale deck vertex tint as well as the warm mean
  // of the asphalt scan. Paths and coloured resin keep their own tint.
  road.color.multiply(new T.Color(...deckGain))
  road.customProgramCacheKey=()=> 'Local bridge asphalt'
  road.onBeforeCompile=(s,renderer)=>{
    finish.call(road,s,renderer)
    s.vertexShader='attribute vec4 lining;\nvarying vec4 roadLanes;\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nroadLanes=lining;')
    s.fragmentShader='varying vec4 roadLanes;\n'+s.fragmentShader
      .replace('#include <map_pars_fragment>','#include <map_pars_fragment>\n'+aggregate)
      .replace('#include <alphatest_fragment>',`
      #include <alphatest_fragment>
      float pitch=roadLanes.y;
      float edgeDistance=pitch*min(roadLanes.x,roadLanes.z-roadLanes.x);
      float limit=roadLanes.w;
      float px=fwidth(roadLanes.x)*pitch;
      float shoulder=1.-smoothstep(-.05,.72,edgeDistance);
      float covered=smoothstep(.007,.51,edgeDistance);
      float drift=(age-.61)*.236+(distress-.64)*.082;
      float across=(fract(roadLanes.x)-.5)*pitch+drift;
      // Wheel spacing is a vehicle dimension, independent of lane width.
      float side=abs(across);
      float rut=abs(side-.826);
      float polish=(1.-smoothstep(.054,.568+px*.36,rut))*covered*limit;
      polish*=1.-smoothstep(.204,1.211,px);
      float residual=1.-smoothstep(.078,.43+px,side);
      float tar=smoothstep(.344,.921,age+.215*d);
      float preserved=limit*covered*residual*(1.-smoothstep(.13,.7,px));
      diffuseColor.rgb*=1.-(.095+.147*tar)*polish-(.036+.069*tar)*preserved;
      float resolved=1.-smoothstep(.018,.124,length(fwidth(site.xz)));
      float pits=1.-smoothstep(.024,.079,chip.r);
      diffuseColor.rgb*=sealChips(chip,pits,resolved);
      diffuseColor.rgb+=vec3(.019,.018,.017)*smoothstep(.127,.247,chip.r);
      // The less travelled edges hold more dust and exposed aggregate.
      diffuseColor.rgb*=1.-.113*shoulder*limit;
      diffuseColor.rgb+=vec3(.008,.0078,.0073)*shoulder*limit*distress;
      diffuseColor.rgb*=1.+(distress-.68)*(.261-.09*polish);
      `)
      .replace('#include <metalnessmap_fragment>',`
        roughnessFactor=clamp(roughnessFactor-.116*polish+.021*preserved,.577,.985);
        #include <metalnessmap_fragment>`)
  }
  return road
}
