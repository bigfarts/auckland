import * as T from '../../vendor/three/three.module.js'
import {optics,surfaceNormal} from './night-lamps-common.js'
import {wetGeometry} from './rain-common.js'

// Use the model's actual lens mask. Only occupied vehicles get lights.
// Compensation for the atmospheric pass keeps the colour of a white
// low beam or red tail lamp independent of the blue night sky.
export const vehicleOptic=`
uniform float nightLevel;
uniform vec3 sceneGrade;
vec3 vehicleLens(vec3 plastic,float z,vec4 state){
  if(state.z<64.||nightLevel<=.184)return vec3(0.);
  float power=smoothstep(.184,.782,nightLevel);
  vec3 beam;
  if(z<0.){
    float tail=smoothstep(.027,.253,plastic.r-plastic.g);
    beam=vec3(.855,.014,.004)*tail*(.293+plastic.r)*(state.w<0.?2.36:1.);
  }else{
    float led=smoothstep(.287,.346,fract(state.z*.618033));
    float lens=smoothstep(.033,.723,min(plastic.r,plastic.g));
    beam=mix(vec3(1.,.715,.429),vec3(.927,.953,1.),led)*lens*(.334+2.19*plastic.g);
  }
  return power*beam/max(sceneGrade,vec3(.009));
}
`

// Centres of the primary lens clusters in the high resolution fleet
// meshes, measured from the vehicle pivot. Each triple gives lateral
// separation from the centre, height and longitudinal offset in metres.
const lenses=[
  [.682,.728,2.211,.737,.776,2.326],
  [.772,.879,2.367,.837,1.015,2.413],
  [.663,.793,1.894,.594,.942,2.052],
  [.745,.948,2.381,.828,1.074,2.414],
  [.677,.723,2.202,.669,.765,2.332],
  [.576,.933,1.853,.685,.906,1.841],
  [.752,.964,2.706,.817,1.105,2.746]
]

// Two small tapered volumes per vehicle share one instance and one
// additive draw call. Opposite ends retain the same winding order.
export function vehicleShape(){
  const box=new T.BoxGeometry(2,2,2,1,1,2),vertices=[],index=[]
  const p=box.getAttribute('position')
  for(const sign of [-1,1]){
    const offset=vertices.length/3
    for(let i=0;i<p.count;i++)vertices.push(p.getX(i),p.getY(i),1.5*sign+.5*p.getZ(i))
    for(const i of box.index.array)index.push(i+offset)
    for(const side of [3,4]){
      const v=vertices.length/3
      for(const y of [-1,1])for(const x of [-1,1])vertices.push(x,y,sign*side)
      index.push(v,v+2,v+1,v+1,v+2,v+3)
    }
  }
  box.dispose()
  const shape=new T.BufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  shape.setIndex(index)
  return shape
}

export function movingOptics(mesh,quality){
  const limit=quality===2?183:134
  const data=new T.InstancedInterleavedBuffer(new Float32Array(16*256),16).setUsage(T.DynamicDrawUsage)
  const names=['heading','upright','pivot','housing']
  for(let i=0;i<names.length;i++)mesh.geometry.setAttribute(names[i],new T.InterleavedBufferAttribute(data,4,i*4))
  const matrix=new T.Matrix4()
  mesh.visible=false
  return (traffic,camera)=>{
    let n=0
    const v=camera.position
    if(traffic)for(const [i,bin] of traffic.bins.entries()){
      const car=bin.mesh
      if(!car.visible||!car.count)continue
      const centres=lenses[i>>2]
      if(!centres)continue
      for(let j=0;j<car.count&&n<data.count;j++){
        const key=bin.transit.getZ(j)
        if(key<64)continue
        matrix.fromArray(car.instanceMatrix.array,j*16).premultiply(car.matrixWorld)
        const e=matrix.elements
        if((e[12]-v.x)**2+(e[13]-v.y)**2+(e[14]-v.z)**2>limit**2)continue
        const scale=Math.hypot(e[8],e[9],e[10])
        const k=n++*16,a=data.array
        for(let axis=0;axis<3;axis++){
          a[k+axis]=e[8+axis]/scale
          a[k+4+axis]=e[4+axis]/scale
          a[k+8+axis]=e[12+axis]
          a[k+12+axis]=centres[axis]*scale
        }
        a[k+3]=centres[3]*scale
        a[k+7]=centres[4]*scale
        a[k+11]=bin.transit.getW(j)<0?-key:key
        a[k+15]=centres[5]*scale
      }
    }
    mesh.geometry.instanceCount=n
    mesh.visible=n>0
    if(n){
      data.clearUpdateRanges()
      data.addUpdateRange(0,n*16)
      data.needsUpdate=true
    }
    return n
  }
}

const vehicleVaryings=`
flat varying mat3 frame;
flat varying vec4 source;
flat varying vec3 spectrum;
varying vec2 aperture;
`
export const vehicleVertex=vehicleVaryings+optics+`
attribute vec4 heading;
attribute vec4 upright;
attribute vec4 pivot;
attribute vec4 housing;
void main(){
  bool front=position.z>0.;
  float side=front?1.:-1.;
  float d=length(cameraPosition-pivot.xyz);
  #if LAMP_STEPS > 3
    float reach=front?183.:79.;
  #else
    float reach=front?134.:61.;
  #endif
  if(d>=reach){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  vec3 Z=heading.xyz*side,Y=upright.xyz,X=cross(Y,Z);
  frame=mat3(X,Y,Z);
  vec3 origin=pivot.xyz+Y*(front?housing.y:upright.w)+Z*(front?housing.z:housing.w);
  source=vec4(origin,front?housing.x:-heading.w);
  float led=smoothstep(.287,.346,fract(abs(pivot.w)*.618033));
  vec3 cold=mix(vec3(1.,.715,.429),vec3(.927,.953,1.),led);
  vec3 red=vec3(.955,.019,.005)*(pivot.w<0.?3.37:1.);
  spectrum=(front?cold:red)*(1.-smoothstep(reach*.641,reach,d));
  aperture=vec2(0.);
  if(abs(position.z)>2.){
    // Keep the faint lens scatter centred over each model's glass.
    // Test visibility from its centre, not from the edge of the halo.
    vec3 head=origin+Z*.052+X*(abs(position.z)>3.5?source.w:-source.w);
    vec3 local=cameraPosition-head;
    vec3 eye=mat3(viewMatrix)*(-local);
    float facing=dot(Z,normalize(local));
    if(eye.z>-.106||facing<.096){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
    vec2 uv=.5+.5*(eye.xy/(-eye.z*lampLens.xy)-lampLens.zw);
    float obscured=-eye.z-lampZ(uv);
    float open=1.-smoothstep(.08+.0016*d,.34+.0025*d,obscured);
    float align=smoothstep(.096,.814,facing);
    float gain=front?.284:.102;
    spectrum*=gain*open*align*(1.+.643*rainLevel);
    float radius=(front?.469:.319)+.00937*d;
    eye.xy+=position.xy*radius;
    aperture=position.xy;
    source.w=2.;
    gl_Position=projectionMatrix*vec4(eye,1.);
    return;
  }
  float t=abs(position.z)-1.;
  float z=front?max(18.*t,50.*t-16.):3.*t;
  float width=front?1.196+min(.477*z,3.51+.086*z):1.279+.536*z;
  float base=front?-1.193-.044*z:-1.365;
  float top=front?.126+.049*z:.759;
  vec3 p=origin+frame*vec3(width*position.x*side,mix(base,top,.5+.5*position.y),z);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
`
export const vehicleFragment=vehicleVaryings+optics+surfaceNormal+`
uniform sampler2D lampScene;
uniform float wetness;
${wetGeometry}
float blocker(vec3 viewP,vec3 delta){
  if(viewP.z< -52.)return 1.;
  float occluded=0.;
  for(int i=0;i<LAMP_STEPS;i++){
    vec3 p=viewP+delta*((float(i)+.486)/float(LAMP_STEPS));
    if(p.z>=-.15)break;
    vec2 uv=.5+.5*(p.xy/(-p.z*lampLens.xy)-lampLens.zw);
    float rim=max(abs(uv.x-.5),abs(uv.y-.5));
    if(rim>.498)break;
    float diff=-p.z-lampZ(uv);
    float opaque=smoothstep(.139,.281,diff)*(1.-smoothstep(.884,2.35,diff));
    occluded=max(occluded,opaque*(1.-smoothstep(.424,.492,rim)));
  }
  return 1.-.868*occluded*(1.-smoothstep(21.,52.,-viewP.z));
}
vec2 beam(vec3 q,vec3 N,vec3 V,float wet){
  float d2=dot(q,q);
  float power;
  if(source.w>0.){
    // Dipped beams rise towards the left kerb. Their upper cut-off
    // stays below oncoming windscreens on the right.
    vec2 slope=q.xy/(q.z+.491);
    float left=clamp((slope.x+.008)/.261,0.,1.);
    float edge=slope.y-.054*left;
    float cut=(1.-smoothstep(-.026,-.001,edge))*smoothstep(-.734,-.141,edge);
    float rim=min(.441,.078+3.142/(q.z+.491));
    float width=1.-smoothstep(.071,rim,abs(slope.x-.018));
    // The hot spot on the lens is close to the horizon. Reducing the
    // intensity off-axis keeps the patch close to the bumper subdued.
    float hot=13.7+208./(1.+33.8*abs(slope.y+.018));
    power=hot*cut*width*width/(d2+4.74);
  }else{
    power=.079*(1.-smoothstep(1.,8.14,d2))/(d2+.303);
  }
  vec3 L=-q*inversesqrt(max(.0001,d2));
  float nl=max(0.,dot(N,L));
  float smoothEdge=smoothstep(.0,.039,nl);
  float shine=0.;
  if(wet>.004&&nl>.0){
    vec3 H=lampHalfVector(L,V);
    float nh=max(dot(H,N),0.);
    float heel=1.-min(1.,abs(dot(V,H)));
    float fresnel=.026+.974*pow(heel,5.);
    float a=mix(.157,.048,wet);
    float b=nh*nh*(a*a-1.)+1.;
    shine=wet*fresnel*min(5.15,.067*a*a/max(.000008,b*b));
  }
  return power*vec2(nl,shine*smoothEdge);
}
void main(){
  if(source.w>1.){
    float r=dot(aperture,aperture);
    float glow=exp(-32.*r)+.099*exp(-4.76*r);
    gl_FragColor=vec4(spectrum*glow*(1.-smoothstep(.658,1.,r)),1.);
    return;
  }
  vec2 uv=gl_FragCoord.xy/lampSize;
  float z=lampZ(uv);
  vec3 ray=lampRay(uv),viewP=ray*z;
  vec3 world=transpose(mat3(viewMatrix))*viewP;
  vec3 v=cameraPosition-source.xyz+world;
  vec3 q=transpose(frame)*v;
  bool front=source.w>0.;
  float limit=front?34.:3.;
  if(q.z<=.084||q.z>=limit||abs(q.x)>1.17+.529*q.z)discard;
  if(front&&(q.y>.097+.048*q.z||q.y< -1.167-.042*q.z))discard;
  vec4 film=textureLod(lampScene,uv,0.);
  bool tunnel=abs(film.a-.792)<.004;
  if((!tunnel&&abs(film.a-.775)<.027)||abs(film.a-.625)<.012)discard;
  vec3 normal=litNormal(uv,ray,z);
  bool finish=abs(film.a-.5625)<.011;
  float wet=finish?.247+.384*wetness:0.;
  if(wetness>.012&&normal.y>.777&&(abs(film.a-.3125)<.014||abs(film.a-.375)<.014)){
    vec3 at=cameraPosition+world;
    float lake=wetPile(at,normal);
    // Use the same geographic depression and macrotexture as rain.
    vec2 grain=vec2(rainNoise(at.xz*5.34),rainNoise(at.zx*4.75))-.5;
    grain*=mix(.072,.017,lake)*(1.-smoothstep(21.,76.,z));
    normal=mix(normal,vec3(0.,1.,0.),.726*lake);
    normal=normalize(normal+vec3(grain.x,0.,grain.y));
    wet=wetness*(.453+.547*lake);
  }
  vec3 N=transpose(frame)*normal,V=transpose(frame)*(-normalize(world));
  vec3 off=vec3(abs(source.w),0.,0.);
  vec2 flux=beam(q-off,N,V,wet)+beam(q+off,N,V,wet);
  if(flux.x+flux.y<.001)discard;
  float fade=smoothstep(.084,front?.96:.556,q.z)*(1.-smoothstep(.666*limit,limit,q.z));
  if(front)fade*=smoothstep(-1.167-.042*q.z,-1.049-.034*q.z,q.y);
  float transmit=blocker(viewP,mat3(viewMatrix)*(-v));
  vec3 base=clamp(film.rgb,.011,.588)*(tunnel?.573:finish?.663:1.);
  float luma=dot(base,vec3(.213,.715,.072));
  base*=.854+.216/(.182+luma);
  vec3 diffuse=base*(1.-.441*wet)*flux.x;
  vec3 light=diffuse/(1.+diffuse*1.54)+min(.727,flux.y);
  gl_FragColor=vec4(spectrum*fade*transmit*light,1.);
}
`
