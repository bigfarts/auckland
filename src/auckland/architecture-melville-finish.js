// The portico, maple lining and seating in the public room at
// Freyberg Place. See Stevens Lawson's Ellen Melville Centre gallery.
import * as T from '../../vendor/three/three.module.js'
import {home,toVilla} from './archive.js'
import {frey} from './architecture-public-frey-plan.js'
import {lampExposure} from './architecture-light.js'
import {hallProfile} from './night-lamps-frey-wash.js'

const [x,z]=toVilla(frey.x,frey.z)
const a=Math.atan2(frey.s,frey.c)+home.angle
const room=`
flat varying float hallFinish;
vec3 roomAxis(vec3 v){
  const vec2 axis=vec2(${Math.cos(a).toFixed(10)},${Math.sin(a).toFixed(10)});
  return vec3(dot(v.xz,axis),v.y,dot(v.xz,vec2(-axis.y,axis.x)));
}
float hallBand(float x,float interval,float radius){
  float edge=abs(fract(x/interval+.5)-.5)*interval;
  float px=clamp(.52*fwidth(x),.00014,.63);
  return (1.-smoothstep(radius-px,radius+px,edge))*min(1.,radius/px);
}
float hallHash(vec2 p){
  vec3 h=fract(vec3(p.xyx)*vec3(.1099,.1077,.1073));
  h+=dot(h,h.zyx+31.179);
  return fract(h.x*(h.y+h.z));
}
float hallBox(vec2 p,vec2 halfSize){
  vec2 d=abs(p)-halfSize;
  return length(max(vec2(0.),d))+min(max(d.x,d.y),0.);
}
float floorContact(vec2 p){
  // Darken contacts at the two seating groups, low tables, columns,
  // service counters and chair backs. The doorway remains clear.
  vec2 seat=p+vec2(17.0965,3.671);
  float x=abs(seat.x);
  float d=hallBox(vec2(x-4.107,seat.y),vec2(1.291,.315));
  float chairs=hallBox(p-vec2(-18.704,-7.797),vec2(1.747,.31));
  float wall=min(p.y+8.619,6.352-abs(p.x+17.103));
  float kiosk=hallBox(vec2(x-5.102,p.y+6.953),vec2(1.213,1.791));
  float post=hallBox(vec2(abs(x-4.242)-2.116,p.y+2.48),vec2(.166));
  float join=min(post,min(kiosk,wall));
  float left=mod(seat.x+8.214,8.214)-4.107;
  float foot=min(length(vec2(left+.29,p.y+2.391))-.242,
                 length(vec2(left-.401,p.y+1.954))-.186);
  float frame=1.-.48*exp(-13.1*max(0.,join))-.09*exp(-3.19*max(0.,join));
  float soft=1.-.761*exp(-5.133*max(0.,min(d,chairs)));
  return frame*soft*(1.-.678*exp(-12.206*max(0.,foot)));
}
`
const surface=`
  vec3 sight=transpose(mat3(viewMatrix))*vViewPosition;
  vec3 anchor=vec3(${x.toFixed(7)},-${home.alt},${z.toFixed(7)});
  vec3 p=roomAxis(cameraPosition-sight-anchor);
  vec3 n=roomAxis(transpose(mat3(viewMatrix))*normal);
  vec3 ray=roomAxis(-normalize(sight));
  vec2 paper=abs(n.y)>.67?p.xz:vec2(abs(n.z)>.71?p.x:p.z,p.y);
  float px=max(length(dFdx(paper)),length(dFdy(paper)));
  float grit=(hallHash(floor(232.*paper))-.5)*(1.-smoothstep(.0028,.013,px));
  float wear=.987+.055*grit,contact=1.;
  if(hallFinish==4.){
    // Thin, slightly varying battens flush at the top of the kiosk.
    float t=paper.x;
    float piece=floor(t/.037);
    float edge=hallBand(t,.037,.0024);
    float grain=.031*hallHash(floor(paper*vec2(375.,6.)));
    wear=.928+.117*hallHash(vec2(piece,.261))+grain-.649*edge;
    wear=mix(wear,.931,smoothstep(.014,.073,px));
    contact=1.-.288*exp(-9.2*max(0.,p.y-12.842));
  }else if(abs(p.y-12.844)<.017&&n.y>.714){
    contact=floorContact(p.xz);
    if(hallFinish==5.){
      vec2 q=p.xz+vec2(17.094,.03);
      float grout=max(hallBand(q.x,.764,.00191),hallBand(q.y,.764,.00191));
      wear*=.939+.082*hallHash(floor(q/.764))-.43*grout;
    }else wear+=.128*grit;
  }else if(hallFinish==3.){
    float height=min(abs(p.y-12.844),abs(p.y-16.218));
    contact*=1.-.179*exp(-11.*height);
  }
  // Warm practical lights remain on in daylight. Preserve the angled
  // sun and sky cast through the open doors, with no duplicate light
  // from the deferred volume covering the square and glazing.
  vec3 light=melvilleLight(p,n,ray);
  vec3 incident=light*diffuseColor.rgb/max(sceneGrade,vec3(.012));
  outgoingLight=(outgoingLight+1.317*incident)*contact*wear;
  #include <opaque_fragment>
  gl_FragColor.a=.6171875;
`
export function melvilleMaterial(mat){
  const m=mat.melville=new T.MeshLambertMaterial({vertexColors:true})
  m.customProgramCacheKey=()=> 'Ellen Melville community room'
  m.onBeforeCompile=s=>{
    s.vertexShader='flat varying float hallFinish;\n'+s.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nhallFinish=uv.x;')
    s.fragmentShader=lampExposure+hallProfile+room+
      s.fragmentShader.replace('#include <opaque_fragment>',surface)
  }
}
