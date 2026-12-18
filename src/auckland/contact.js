import * as T from '../../vendor/three/three.module.js'

// A low, broad penumbra under the chassis, with much narrower contact
// patches under the four tyres. This term occludes the diffuse sky even
// when the car is already in shade. The direct shadow still comes from
// the independently projected depth map.
const material=()=>new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  blending:T.CustomBlending,
  blendSrc:T.DstColorFactor,blendDst:T.ZeroFactor,
  blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
  vertexShader:`
    attribute vec4 wheelbase;
    varying vec2 p;
    varying vec4 bounds;
    varying float visibility;
    void main(){
      p=position.xy*vec2(2.42,4.154);
      bounds=wheelbase;
      vec4 v=modelViewMatrix*instanceMatrix*vec4(p.x,.059,p.y,1.);
      visibility=1.-smoothstep(89.,137.,-v.z);
      gl_Position=projectionMatrix*v;
    }`,
  fragmentShader:`
    varying vec2 p;
    varying vec4 bounds;
    varying float visibility;
    void main(){
      float track=bounds.x;
      float along=bounds.y;
      vec2 d=abs(p)-vec2(track-.029,along-.459);
      float border=length(max(d,vec2(0.)))+min(0.,max(d.x,d.y));
      float chassis=.72*(1.-smoothstep(-.34,.48,border))+.186*(1.-smoothstep(.0,1.47,border));
      float wheel=min(abs(p.y-bounds.z),abs(p.y-bounds.w));
      vec2 footprint=vec2((abs(p.x)-track)*.91,wheel*.84);
      float contact=length(footprint);
      float tire=.66*(1.-smoothstep(.048,.223,contact))+.26*(1.-smoothstep(.034,.61,contact));
      float obscured=clamp(chassis+tire*(1.-.86*chassis),0.,.978);
      gl_FragColor=vec4(vec3(1.-visibility*obscured),1.);
    }`
})
export function contact(group){
  const n=1024
  const geo=new T.PlaneGeometry(2,2)
  // The shader places the plane in XZ, and its front lies on -Y.
  geo.setIndex([0,1,2,2,1,3])
  const wheelbase=new T.InstancedBufferAttribute(new Float32Array(n*4),4)
  geo.setAttribute('wheelbase',wheelbase)
  wheelbase.setUsage(T.DynamicDrawUsage)
  const result=new T.InstancedMesh(geo,material(),n)
  result.name='Vehicle ground contact'
  result.renderOrder=-4
  result.instanceMatrix.setUsage(T.DynamicDrawUsage)
  result.frustumCulled=false
  result.count=0
  // The depth-only sun pass renders the vehicle group in isolation.
  // Keep the receiver out of that group and in exactly its coordinate frame.
  result.position.copy(group.position)
  result.quaternion.copy(group.quaternion)
  group.parent.add(result)
  return {
    begin(){result.count=0},
    stamp(matrix,vehicle){
      if(result.count>=n)return
      const j=result.count++
      result.setMatrixAt(j,matrix)
      wheelbase.setXYZW(j,vehicle.track,vehicle.length*.5,vehicle.axles[0],vehicle.axles[1])
    },
    finish(){
      result.visible=result.count>0
      if(result.visible){
        result.instanceMatrix.needsUpdate=true
        wheelbase.needsUpdate=true
      }
    }
  }
}
