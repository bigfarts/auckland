import * as T from '../../vendor/three/three.module.js'
import {optics,surfaceNormal} from './night-lamps-common.js'

// Optical centres in car space, metres from the bogie midpoint. The
// DLP leads from either terminus. The two end cars can each trail.
const fixtures={
  cab:[[.157,0,3.731,11.392],[.873,0,1.643,11.682],[.873,0,1.785,11.668]],
  driving:[null,null,[1.017,0,2.931,7.72]],
  cafe:[null,null,[1.194,0,2.037,10.014]],
  diesel:[[.124,0,3.571,8.792],[.893,0,1.342,8.887],[.659,0,3.584,8.75]]
}
const varyings=`
flat varying mat3 frame;
flat varying vec4 origin;
flat varying vec2 pair;
flat varying vec3 radiance;
varying vec2 halo;
`
const vertex=varyings+optics+`
attribute vec4 head;
attribute vec4 axisY;
attribute vec4 lamp;
void main(){
  vec3 Z=normalize(head.xyz),Y=normalize(axisY.xyz),X=cross(Y,Z);
  frame=mat3(X,Y,Z);
  pair=vec2(head.w,axisY.w);
  origin=lamp;
  bool mainPair=lamp.w<1.5;
  bool red=lamp.w>2.5;
  float distanceM=length(cameraPosition-lamp.xyz);
  float visibility=1.-smoothstep(116.,212.,distanceM);
  radiance=visibility*(red?vec3(1.,.013,.003):mainPair?vec3(1.,.882,.716):vec3(1.,.962,.854));
  halo=vec2(0.);
  if(abs(position.z)>2.){
    vec3 p=lamp.xyz+Z*.031+frame*vec3(pair*sign(position.z),0.);
    vec3 delta=p-cameraPosition;
    vec3 eye=mat3(viewMatrix)*delta;
    float facing=dot(Z,-normalize(delta));
    if(eye.z>-.118||facing<.053){
      gl_Position=vec4(2.,2.,2.,1.);return;
    }
    vec2 uv=.5+.5*(eye.xy/(-eye.z*lampLens.xy)-lampLens.zw);
    float block=-eye.z-lampZ(uv);
    float clear=1.-smoothstep(.055+.002*distanceM,.215+.003*distanceM,block);
    float gain=mainPair?.558:red?.19:.267;
    radiance*=gain*clear*(1.+.522*rainLevel)*smoothstep(.065,.719,facing);
    float radius=(mainPair?.578:.344)+.0092*distanceM;
    halo=position.xy;
    origin.w=4.;
    gl_Position=projectionMatrix*vec4(eye.xy+position.xy*radius,eye.z,1.);
    return;
  }
  float z=position.z*(mainPair?78.:red?4.7:22.);
  float width=1.258+(red?.524:mainPair?.249:.43)*z;
  float top=mainPair?.184+.093*z:.539+.118*z;
  float base=mainPair?-4.042-.064*z:-2.12-.11*z;
  vec3 p=lamp.xyz+frame*vec3(width*position.x,mix(base,top,.5+.5*position.y),z);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
`
const fragment=varyings+optics+surfaceNormal+`
uniform sampler2D lampScene;
uniform float wetness;

float transmission(vec3 viewP,vec3 delta){
  float free=1.;
  for(int i=0;i<LAMP_STEPS;i++){
    float t=(float(i)+.43)/float(LAMP_STEPS);
    vec3 p=viewP+delta*t;
    if(p.z>=-.14)break;
    vec2 uv=.5+.5*(p.xy/(-p.z*lampLens.xy)-lampLens.zw);
    float edge=max(abs(uv.x-.5),abs(uv.y-.5));
    if(edge>.49)break;
    float gap=-p.z-lampZ(uv);
    float shade=smoothstep(.115,.36,gap)*(1.-smoothstep(1.45,3.71,gap));
    free=min(free,1.-.863*shade);
  }
  return free;
}
// Integrate a Gaussian shaft around the centre line. Limit the integration
// to the visible air column in front of the nearest opaque surface.
float scatter(vec3 eye,vec3 ray,float depth){
  float haze=clamp(162.*mistDensity+.326*rainLevel,0.,1.);
  if(haze<.022||origin.w>1.5)return 0.;
  float dz=abs(ray.z)<.001?.001:ray.z;
  float a=-eye.z/dz,b=(78.-eye.z)/dz;
  float lo=max(0.,min(a,b)),hi=min(depth,max(a,b));
  if(hi<=lo)return 0.;
  float sin2=max(.0001,dot(ray.xy,ray.xy));
  float t=clamp(-dot(eye.xy,ray.xy)/sin2,lo,hi);
  vec3 p=eye+t*ray;
  float radius=.44+.148*p.z;
  float span=min(hi-lo,radius*inversesqrt(sin2));
  float density=exp(-2.86*dot(p.xy,p.xy)/(radius*radius));
  float edge=smoothstep(.04,1.4,p.z)*(1.-smoothstep(41.,78.,p.z));
  return haze*density*span*edge*(.043-.031*ray.z)/(1.+.095*p.z);
}
vec2 illumination(vec3 q,vec3 N,vec3 V,float wet){
  float r2=max(.025,dot(q,q));
  vec3 L=-q*inversesqrt(r2);
  float cosine=max(0.,dot(N,L));
  if(cosine<.001)return vec2(0.);
  float energy=0.;
  vec2 tilt=q.xy/(q.z+.527);
  if(origin.w<1.5){
    // High beam of the driving pair. There is no asymmetric road cut-off.
    tilt.y+=.057;
    float focused=exp(-74.*tilt.x*tilt.x-106.*tilt.y*tilt.y);
    float spread=exp(-21.*dot(tilt,tilt));
    energy=(1029.*focused+274.*spread)/(r2+13.);
    energy*=1.-smoothstep(.016,.107,tilt.y-.057);
  }else if(origin.w<2.5){
    tilt.y+=.073;
    energy=33.8*exp(-8.61*dot(tilt,tilt))/(r2+3.46);
  }else energy=.208/(r2+.551);
  float reflection=0.;
  if(wet>.012){
    vec3 H=normalize(L+V);
    float n=max(0.,dot(H,N));
    float a=mix(.159,.066,wet),d=1.+n*n*(a*a-1.);
    float fresnel=.033+.967*pow(1.-clamp(dot(H,V),0.,1.),5.);
    reflection=wet*fresnel*min(4.67,.055*a*a/max(1e-5,d*d));
  }
  return energy*vec2(cosine,reflection);
}
void main(){
  if(origin.w>3.5){
    float r=dot(halo,halo);
    float glow=(exp(-43.*r)+.122*exp(-6.61*r))*(1.-smoothstep(.61,1.,r));
    gl_FragColor=vec4(radiance*glow,1.);return;
  }
  vec2 uv=gl_FragCoord.xy/lampSize;
  float z=lampZ(uv);
  vec3 ray=lampRay(uv),viewP=z*ray;
  vec3 world=transpose(mat3(viewMatrix))*viewP;
  vec3 eye=transpose(frame)*(cameraPosition-origin.xyz);
  vec3 path=transpose(frame)*world;
  vec3 q=eye+path,V=-normalize(path);
  float shaft=scatter(eye,-V,length(path));
  float range=origin.w<1.5?78.:origin.w>2.5?4.7:22.;
  vec3 light=vec3(0.);
  if(q.z>.116&&q.z<range&&abs(q.x)<1.24+.432*q.z&&q.y<.53+.12*q.z){
    vec4 film=textureLod(lampScene,uv,0.);
    if(abs(film.a-.625)>.011&&abs(film.a-.775)>.026){
      vec3 normal=litNormal(uv,ray,z);
      vec3 N=transpose(frame)*normal;
      float wet=wetness*smoothstep(.431,.953,normal.y);
      vec3 delta=vec3(pair,0.);
      vec2 irradiance=illumination(q+delta,N,V,wet)+illumination(q-delta,N,V,wet);
      float fade=smoothstep(.113,.816,q.z)*(1.-smoothstep(range*.644,range,q.z));
      float pass=transmission(viewP,mat3(viewMatrix)*(-frame*q));
      vec3 base=clamp(film.rgb,.016,.592);
      base*=.81+.134/(dot(base,vec3(.213,.715,.072))+.132);
      vec3 diffuse=base*irradiance.x*(1.-.411*wet);
      light=fade*pass*(diffuse/(1.+diffuse*1.6)+min(.676,irradiance.y));
    }
  }
  gl_FragColor=vec4(radiance*(light+shaft),1.);
}
`

// A single instanced back-face pass shades the surfaces inside the cones
// and adds a pair of depth-checked lens halos at each optical centre.
function volumes(){
  const box=new T.BoxGeometry(2,2,1,1,1,3).translate(0,0,.5)
  const vertices=Array.from(box.attributes.position.array)
  const index=Array.from(box.index.array)
  box.dispose()
  for(const sign of [-1,1]){
    const k=vertices.length/3
    for(const y of [-1,1])for(const x of [-1,1])vertices.push(x,y,3*sign)
    index.push(k,k+2,k+1,k+1,k+2,k+3)
  }
  const shape=new T.BufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  shape.setIndex(index)
  return shape
}
export function railOptics(scene,batch,uniforms,quality){
  const mesh=batch(volumes(),uniforms,vertex,fragment,quality===2?6:4,T.BackSide)
  const data=new T.InstancedInterleavedBuffer(new Float32Array(12*96),12).setUsage(T.DynamicDrawUsage)
  for(const [i,k] of ['head','axisY','lamp'].entries())
    mesh.geometry.setAttribute(k,new T.InterleavedBufferAttribute(data,4,i*4))
  mesh.name='Auckland rail headlamps'
  mesh.visible=false
  scene.add(mesh)
  const matrix=new T.Matrix4()
  return (trains,camera)=>{
    let n=0
    const fleet=trains?.fleet
    const v=camera.position,a=data.array
    if(fleet)for(const [key,bin] of fleet.bins){
      const type=key.slice(0,-1),lights=fixtures[type]
      const m=bin.mesh
      if(!lights||!m.visible)continue
      for(let i=0;i<m.count;i++){
        const head=bin.duty.getY(i)
        if(!head)continue
        matrix.fromArray(m.instanceMatrix.array,i*16).premultiply(m.matrixWorld)
        const e=matrix.elements
        if((e[12]-v.x)**2+(e[13]-v.y)**2+(e[14]-v.z)**2>225**2)continue
        // Both cabs of a DLP can lead. A running light engine also
        // carries a red pair on the opposite end, clear of the rake.
        const diesel=type==='diesel'
        const begin=!diesel&&head<0?2:0
        const end=diesel?(Math.abs(head)>1.5?3:2):head>0?2:3
        for(let j=begin;j<end&&n<data.count;j++){
          if(!lights[j])continue
          const [sx,sy,h,d,x=0]=lights[j],k=12*n++
          const facing=diesel?Math.sign(head)*(j===2?-1:1):1
          for(let axis=0;axis<3;axis++){
            a[k+axis]=facing*e[8+axis]
            a[k+4+axis]=e[4+axis]
            a[k+8+axis]=e[12+axis]+x*e[axis]+h*e[4+axis]+d*facing*e[8+axis]
          }
          a[k+3]=sx;a[k+7]=sy;a[k+11]=j+1
        }
      }
    }
    mesh.geometry.instanceCount=n
    mesh.visible=!!n
    if(n){
      data.clearUpdateRanges()
      data.addUpdateRange(0,12*n)
      data.needsUpdate=true
    }
    return n
  }
}
