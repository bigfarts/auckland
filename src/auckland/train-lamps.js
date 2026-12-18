import * as T from '../../vendor/three/three.module.js'

// Optical centres in car space, metres from the bogie midpoint. The
// DLP leads from either terminus. The two end cars can each trail.
const fixtures={
  cab:[[.157,0,3.731,11.392],[.873,0,1.643,11.682],[.873,0,1.785,11.668]],
  driving:[null,null,[1.017,0,2.931,7.72]],
  cafe:[null,null,[1.194,0,2.037,10.014]],
  diesel:[[.124,0,3.571,8.792],[.893,0,1.342,8.887],[.659,0,3.584,8.75]]
}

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
  const mesh=batch('lamps/train',volumes(),uniforms,quality===2?6:4,T.BackSide)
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
