import * as T from '../../vendor/three/three.module.js'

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
