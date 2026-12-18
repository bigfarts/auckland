import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {groundStep,meshVertex} from '../src/auckland/streetscape-height.js'
import {gridSampler} from '../src/auckland/paving.js'
import {volcanicFaces} from '../src/auckland/coastal-relief.js'

// Use the ground triangles visible at each level. Project the applied
// sections back to the terrain to check attachment and access masking.
const {area,world}=district()
area(-25468,10339)
let faces=0,contacts=0,raised=0,sections=0
for(let level=0;level<=2;level++){
  const b=new District(world,-25560,10320,120,level,1)
  const step=groundStep(b),n=120/step+1
  const y=new Float32Array(n*n)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)y[i+j*n]=meshVertex(b,b.ox+i*step,b.oz+j*step,step)
  const surface=gridSampler(b,y,n,step)
  const open=(x,z)=>x< -25453&&z<10417
  const count=volcanicFaces(b,surface,open)
  assert.ok(count>60&&count<366)
  sections+=count
  const mesh=b.batches.get('outcrop')
  assert.ok(mesh.i.length>600&&mesh.i.length<32768)
  faces+=mesh.i.length/3
  for(let k=0;k<mesh.p.length;k+=3){
    const x=b.ox+mesh.p[k],z=b.oz+mesh.p[k+2]
    const dy=mesh.p[k+1]-surface(x,z)-.132
    assert.ok(Math.abs(Math.hypot(mesh.n[k],mesh.n[k+1],mesh.n[k+2])-1)<.0001)
    assert.ok(x< -25452&&z<10418)
    assert.ok(Number.isFinite(dy)&&dy>=-.5&&dy<6.)
    if(Math.abs(dy+.36)<.001)contacts++
    else if(dy>.06)raised++
  }
  assert.equal(volcanicFaces(b,surface,()=>false),0)
}
assert.ok(contacts>=sections*4&&raised>=sections*2)
for(const [x,z] of [[2408,-7685],[-167,-3324],[-25520,9954]]){
  area(x,z)
  const b=new District(world,x-60,z-60,120,0,1)
  const ground=(x,z)=>world.terrain(x,z)
  assert.equal(volcanicFaces(b,ground,()=>true),0)
}
console.log({sections,faces,contacts,raised})
