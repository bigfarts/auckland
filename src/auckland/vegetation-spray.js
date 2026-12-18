// A continuous core and several hundred visible drops per wide nozzle.
// The endpoint and time of flight determine the launch velocity. Break
// up the column near its apex without moving the point of emission.
import * as T from '../../vendor/three/three.module.js'
import {sunDir,windTime} from '../materials.js'
import {jitterSeed} from './world.js'

const vertexShader=`
attribute vec4 nozzle;
attribute vec4 target;
attribute float particle;
uniform float clock;
uniform vec2 windVector;
uniform float weatherMode;
varying vec3 sheen;
varying float opacity;
void main(){
  float span=nozzle.w;
  float width=target.w;
  float phase=fract(dot(nozzle.xz,vec2(.237,.659)));
  float t=position.x;
  if(particle>0.)t=fract(t+clock/span);
  vec3 axis=target.xyz-nozzle.xyz;
  float acceleration=4.905*span*span;
  vec3 path=nozzle.xyz+t*axis;
  path.y+=acceleration*t*(1.-t);
  vec3 d=axis;
  d.y+=acceleration*(1.-2.*t);
  d*=inversesqrt(max(.00001,dot(d,d)));
  vec3 right=length(axis.xz)<.0001?vec3(1.,0.,0.):normalize(vec3(axis.z,0.,-axis.x));
  vec3 across=cross(d,right);
  float wave=sin(phase*3.12+clock*12.78-t*span*13.481);
  float twist=cos(phase*14.+clock*9.61-t*span*11.119);
  float stream=clamp(width*136.,.227,1.);
  float spray=.173+.827*t;
  float angle=particle*223.+phase*35.;
  vec3 radial=right*position.y+across*position.z;
  float radius=width*(1.161-.487*t)*(.861+.161*wave+.206*twist);
  vec3 tumble=(right*wave+across*twist)*.733;
  path+=tumble*width*spray*t;
  float pieces=.692-.547*smoothstep(.347,.97,t);
  vec3 centre=(modelMatrix*vec4(path,1.)).xyz;
  if(particle>0.){
    float opening=pow(particle,2.)*(.226+.873*span);
    float flightSize=span*.156+.028;
    vec3 outward=right*cos(angle)+across*sin(angle);
    centre+=mat3(modelMatrix)*outward*(t*opening*flightSize*spray);
    float sparkle=.349+.651*fract(angle*76.239);
    vec2 corner=position.yz;
    vec3 view=normalize(cameraPosition-centre);
    vec3 tangent=mat3(modelMatrix)*d;
    vec3 along=tangent-view*dot(tangent,view);
    along*=inversesqrt(max(.0001,dot(along,along)));
    vec3 side=cross(view,along);
    radius=width*(.337+.574*sparkle)*(1.-opening*.331);
    float drop=max(.0021,radius);
    centre+=drop*(along*corner.x*1.536+side*corner.y);
    radial=outward+right*corner.y*.287;
    pieces=(.276+.659*sparkle)*smoothstep(.013,.183,t);
  }else centre+=mat3(modelMatrix)*radial*radius;
  centre.xz+=windVector*(weatherMode*span*span*t*t*(particle>0.?.032+.027*particle:.020));
  vec3 n=normalize(mat3(modelMatrix)*radial);
  vec3 v=normalize(cameraPosition-centre);
  float edge=pow(1.-abs(dot(n,v)),3.);
  float reach=distance(cameraPosition,centre);
  sheen=n*(.665+.243*wave);
  opacity=clamp(pieces*(.833+.281*edge)*stream,0.,.893)*(1.-smoothstep(42.,78.,reach));
  gl_Position=projectionMatrix*viewMatrix*vec4(centre,1.);
}
`
const fragmentShader=`
uniform vec3 sun;
uniform vec3 solarFlux;
uniform vec3 diffuseFlux;
varying vec3 sheen;
varying float opacity;
void main(){
  float light=clamp(.443+.556*dot(sheen,sun),.07,1.);
  float glint=smoothstep(.53,.808,length(sheen))*smoothstep(.513,.739,light);
  vec3 colour=mix(vec3(.232,.347,.342)*diffuseFlux,vec3(1.37,1.41,1.25)*(.79*solarFlux+.21*diffuseFlux),light);
  gl_FragColor=vec4(colour+glint*solarFlux*vec3(1.271,1.293,1.147),opacity);
}
`

export function jetMesh({data},mat){
  const rng=jitterSeed(84715),vertices=[],particle=[],indices=[]
  const rows=mat.plantQuality===2?42:26
  for(let j=0;j<=rows;j++)for(let i=0;i<6;i++){
    const angle=i*Math.PI/3
    const n=vertices.length/3
    vertices.push(j/rows,Math.cos(angle),Math.sin(angle))
    particle.push(0)
    if(j){
      const k=i===0?n+5:n-1
      indices.push(k-6,n-6,n,k-6,n,k)
    }
  }
  const count=mat.plantQuality===2?203:117
  for(let i=0;i<count;i++){
    const n=vertices.length/3,phase=rng(),spread=rng(.013,.989)
    for(const [u,v] of [[-1,0],[0,-1],[1,0],[0,1]]){
      vertices.push(phase,u,v)
      particle.push(spread)
    }
    indices.push(n,n+1,n+2,n,n+2,n+3)
  }
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('particle',new T.Float32BufferAttribute(particle,1))
  g.setIndex(indices)
  const paths=new T.InstancedInterleavedBuffer(data,8)
  g.setAttribute('nozzle',new T.InterleavedBufferAttribute(paths,4,0))
  g.setAttribute('target',new T.InterleavedBufferAttribute(paths,4,4))
  g.instanceCount=data.length/8
  const box=new T.Box3(),pt=new T.Vector3()
  for(let k=0;k<data.length;k+=8){
    box.expandByPoint(pt.fromArray(data,k))
    box.expandByPoint(pt.fromArray(data,k+4))
  }
  g.boundingSphere=box.expandByScalar(2.79).getBoundingSphere(new T.Sphere())
  const uniforms={clock:windTime,sun:{value:sunDir},
    solarFlux:mat.weather?.solarFlux||{value:new T.Vector3(1,1,1)},
    diffuseFlux:mat.weather?.diffuseFlux||{value:new T.Vector3(1,1,1)},
    windVector:mat.weather?.windVector||{value:new T.Vector2()},
    weatherMode:mat.weather?.weatherMode||{value:0}}
  const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide,
    transparent:true,depthWrite:false,forceSinglePass:true})
  material.userData.dynamic=true
  const mesh=new T.Mesh(g,material)
  mesh.name='Fountain spray'
  mesh.renderOrder=78
  return mesh
}
