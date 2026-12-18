import * as T from '../../vendor/three/three.module.js'

// A low, broad penumbra under the chassis, with much narrower contact
// patches under the four tyres. This term occludes the diffuse sky even
// when the car is already in shade. The direct shadow still comes from
// the independently projected depth map.
const material=()=>new T.ShaderMaterial({
  wgslProgram:'contact/receiver',
  transparent:true,depthWrite:false,
  blending:T.CustomBlending,
  blendSrc:T.DstColorFactor,blendDst:T.ZeroFactor,
  blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2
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
