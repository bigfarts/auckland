// A continuous core and several hundred visible drops per wide nozzle.
// The endpoint and time of flight determine the launch velocity. Break
// up the column near its apex without moving the point of emission.
import * as T from '../../vendor/three/three.module.js'
import {sunDir,windTime} from '../materials.js'
import {jitterSeed} from './world.js'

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
  const material=new T.ShaderMaterial({wgslProgram:'vegetation/spray',uniforms,side:T.DoubleSide,
    transparent:true,depthWrite:false,forceSinglePass:true})
  material.userData.dynamic=true
  const mesh=new T.Mesh(g,material)
  mesh.name='Fountain spray'
  mesh.renderOrder=78
  return mesh
}
