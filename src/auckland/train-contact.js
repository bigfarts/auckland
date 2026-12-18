import * as T from '../../vendor/three/three.module.js'

// Ambient underframe occlusion modulates the rendered ballast. It lives
// outside the depth pass so a passing shadow cannot occlude its own sun.
export function railShadow(group){
  const max=72
  const shape=new T.PlaneGeometry(2,2)
  const size=new T.InstancedBufferAttribute(new Float32Array(max*3),3)
  shape.setAttribute('span',size)
  shape.setIndex([0,1,2,2,1,3])
  const material=new T.ShaderMaterial({
    wgslProgram:'train/contact',
    transparent:true,depthWrite:false,
    blending:T.CustomBlending,blendSrc:T.DstColorFactor,blendDst:T.ZeroFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor
  })
  const mesh=new T.InstancedMesh(shape,material,max)
  mesh.name='Train underframe occlusion'
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.renderOrder=-4
  mesh.frustumCulled=false
  mesh.position.copy(group.position)
  mesh.quaternion.copy(group.quaternion)
  group.parent.add(mesh)
  return {
    reset(){mesh.count=0},
    stamp(matrix,car){
      if(mesh.count>=max)return
      const i=mesh.count++
      size.setXYZ(i,.5*car.size,car.bogies,car.axle)
      mesh.setMatrixAt(i,matrix)
    },
    finish(){
      mesh.visible=mesh.count>0
      if(!mesh.visible)return
      size.needsUpdate=true
      mesh.instanceMatrix.needsUpdate=true
    }
  }
}
