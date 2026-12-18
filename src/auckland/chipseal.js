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
const surface=`
uniform sampler2D fractures;
uniform sampler2D stoneGrain;
${sealGLSL}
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
  float tyre=abs(abs(dc)-.907);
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
  float wear=clamp(.668+tar.g*.84+(fine.g-.184)*.514,.118,.984);
  vec3 paint=vec3(.684,.674,.602)*(.917+variation*.437);
  vec3 asphalt=mix(tar,.67*old,.186)*vec3(.282,.299,.298);
  asphalt*=.846+.496*variation+.217*weather.g+.23*fine.g;
  asphalt+=vec3(.028,.025,.018)*smoothstep(.132,.28,fine.g);
  asphalt*=1.-wheel*(.141+.208*weather.g);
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
      diffuseColor.rgb*=max(vec3(.006),vec3(.0476,.0484,.0511)*variation+.121*atlas)*fade;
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
  road.customProgramCacheKey=()=> 'Local bridge asphalt'
  road.onBeforeCompile=(s,renderer)=>{
    finish.call(road,s,renderer)
    s.vertexShader='attribute vec4 lining;\nvarying vec4 roadLanes;\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nroadLanes=lining;')
    s.fragmentShader='varying vec4 roadLanes;\n'+s.fragmentShader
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
      diffuseColor.rgb*=mix(vec3(1.),vec3(.881,.847,.786),shoulder*limit);
      // The less travelled edges hold more dust and exposed aggregate.
      diffuseColor.rgb+=vec3(.016,.012,.007)*shoulder*limit*distress;
      diffuseColor.rgb*=1.+(distress-.68)*(.261-.09*polish);
      `)
      .replace('#include <metalnessmap_fragment>',`
        roughnessFactor=clamp(roughnessFactor-.116*polish+.021*preserved,.577,.985);
        #include <metalnessmap_fragment>`)
  }
  return road
}
