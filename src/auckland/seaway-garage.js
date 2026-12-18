import * as T from '../../vendor/three/three.module.js'
import {garage} from './seaway-access.js'
import {seaway} from './ferry-seaway.js'

const paints=[
  0xd7dce1,0x455252,0xeeeae3,0x949b99,0x353e46,0xf4f2ea,0x9ca6aa,
  0xe0e0dc,0xb4bab7,0x83343a,0x424747,0x253e53,0xd8ddde,0xa6aeae,
  0x3e4e5b,0x303233,0xdee4ed,0x245380,0xbcbebf,0x34393b,0xf4efe6,
  0xf3f2eb,0xe1e1df,0x171f28,0x222325,0x90949b,0x427196
]

// Reuse the surveyed vehicle models, plate atlas and glazing without
// adding parked passengers to the independent road flow or its depth
// pass. Instance matrices stay in the ferry's local coordinate frame.
export function deckCars(traffic,near){
  const cars=new T.Group()
  if(!traffic?.bins)return cars
  cars.name='Drive-on deck • parked cars'
  for(let kind=0;kind<5;kind++){
    const rows=garage.filter(q=>q.kind===kind)
    const count=rows.length
    if(!count)continue
    const bin=traffic.bins[kind*4+(near?1:3)]
    const info=traffic.source[kind].car.info
    const transit=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
    for(const base of [bin.mesh,bin.glass]){
      if(!base)continue
      const src=base.geometry,geo=new T.BufferGeometry()
      for(const [k,attr] of Object.entries(src.attributes))if(k!=='transit')geo.setAttribute(k,attr)
      geo.setIndex(src.index)
      geo.setAttribute('transit',transit)
      geo.setDrawRange(src.drawRange.start,src.drawRange.count)
      const mesh=new T.InstancedMesh(geo,base.material,count)
      mesh.name=base.name+' • vehicle deck'
      mesh.receiveShadow=true
      mesh.castShadow=false
      for(const [i,v] of rows.entries()){
        const scale=v.length/info.length
        const axis=new T.Matrix4().makeRotationY((v.forward?Math.PI:0)+Math.sin(v.id*1.3)*.016)
        axis.scale(new T.Vector3(scale,scale,scale))
        axis.setPosition(v.u,seaway.y+.004,-v.d)
        mesh.setMatrixAt(i,axis)
        mesh.setColorAt(i,new T.Color(paints[v.id%paints.length]))
        transit.setXYZW(i,1,0,(v.id*27+19)%64,v.u<1.7?.418:1)
      }
      mesh.computeBoundingSphere()
      cars.add(mesh)
    }
  }
  return cars
}
