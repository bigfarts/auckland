import * as T from '../../vendor/three/three.module.js'
import {reflectedStreet} from '../materials.js'

// Pillows carry continuous UVs from the perimeter model. The bulge changes
// both the reflection direction and opacity at the perimeter of every panel,
// revealing the lit concrete promenade behind the double membrane.
const cushions=`
  vec2 panel=fract(stadiumUV);
  vec2 pixel=clamp(fwidth(stadiumUV),vec2(.0001),vec2(.093));
  vec2 inset=.5-abs(panel-.5);
  vec2 inside=smoothstep(vec2(.005,.015)-pixel,vec2(.008,.023)+pixel,inset);
  float frame=1.-inside.x*inside.y;
  vec3 n=normalize(transpose(mat3(viewMatrix))*normal);
  vec3 eye=normalize(transpose(mat3(viewMatrix))*vViewPosition);
  vec3 right=normalize(cross(vec3(.001,1.,.001),n));
  vec3 up=cross(n,right);
  vec2 uv=panel*3.14159265;
  vec2 curve=cos(uv)*sin(uv.yx);
  vec3 inflated=normalize(n-.043*curve.x*right-.101*curve.y*up);
  float incidence=abs(dot(eye,inflated));
  vec3 reflection=reflect(-eye,inflated);
  vec3 hdr=textureCube(reflectedStreet,reflection,2.36).rgb;
  hdr+=textureCube(reflectedStreet,reflection+.046*up,2.36).rgb;
  hdr+=textureCube(reflectedStreet,reflection-.039*up,2.36).rgb;
  float skylight=smoothstep(-.07,.76,reflection.y);
  vec3 haze=mix(vec3(.138,.165,.178),vec3(.332,.43,.529),skylight);
  vec3 soft=mix(haze,min(hdr/3.,vec3(1.832)),.387);
  float fresnel=.177+.462*pow(1.-incidence,3.);
  float lift=.033+.154*sqrt(inset.y);
  vec3 film=outgoingLight*.354+soft*fresnel;
  film+=vec3(.114,.184,.238)*lift*(1.+curve.y);
  vec3 casing=.016+.069*outgoingLight;
  outgoingLight=mix(film,casing,frame);
  diffuseColor.a=mix(.442+.145*incidence+.22*frame,1.,frame);
  #include <opaque_fragment>
`
const seats=`
  #include <color_fragment>
  vec2 band=fract(stadiumUV);
  vec2 aa=clamp(fwidth(stadiumUV),vec2(.001),vec2(.7));
  vec2 delta=abs(band-.5);
  float padding=.438-.121*pow(clamp((band.y-.73)*3.71,0.,1.),2.);
  vec2 edge=smoothstep(-aa*.5,aa*.5,vec2(padding,.439)-delta);
  float occupancy=edge.x*edge.y;
  float rib=1.-smoothstep(.287,.374,delta.x);
  float value=.54+.286*band.y+.137*rib;
  float block=floor(stadiumUV.x);
  float patina=fract(sin(block*11.178+floor(stadiumUV.y)*37.227)*841.139);
  vec3 plastic=diffuseColor.rgb*(value+.167*patina);
  plastic+=vec3(.073)*smoothstep(.767,.943,band.y);
  float fade=smoothstep(.218,.758,aa.x);
  float aisle=step(mod(block,28.),1.);
  vec3 stepTone=vec3(.146,.145,.127)*(.608+.454*band.y);
  vec3 rail=mix(vec3(.019,.024,.026),plastic,occupancy);
  diffuseColor.rgb=mix(mix(rail,.689*diffuseColor.rgb,fade),stepTone,aisle);
`
export function stadiumMaterials(mat){
  const film=mat.edenFilm=new T.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.612,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
  const seat=mat.edenSeats=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  for(const m of [film,seat]){
    m.customProgramCacheKey=()=>m===film?'Auckland air cushions':'Auckland stadium seating'
    m.onBeforeCompile=shader=>{
      const uv='varying vec2 stadiumUV;\n'
      shader.vertexShader=uv+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstadiumUV=uv;')
      shader.fragmentShader=uv+shader.fragmentShader
      if(m===film){
        shader.uniforms.reflectedStreet=reflectedStreet
        shader.fragmentShader='uniform samplerCube reflectedStreet;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',cushions)
      }else shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',seats)
    }
  }
}
