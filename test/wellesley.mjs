import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla,home} from '../src/auckland/archive.js'
import {bridgeMeshes} from '../src/auckland/bridges.js'
import {wellesleySections} from '../src/auckland/terrain-wellesley.js'
import {wellesleyPoint,section,topLevel,kerbOffset} from '../src/auckland/terrain-wellesley-cut.js'

const {world,area}=district()
area(1620,-290,570)
// Run the production collision and elevation selectors with an empty
// fleet. Vehicles are exercised separately in the transport tests.
const camera={position:{x:0,y:0,z:0}}
const walk=Object.assign(Object.create(Stream.prototype),{world,marina:{},obstacles:new Map(),
  traffic:{used:false},trains:{},view:{camera},gardenSteps:{at:()=> -Infinity}})
let tested=0,biggest=0
function visit(x,z,h,expected,tolerance){
  const [a,c]=toVilla(x,z)
  const prior=(h??expected)-home.alt
  assert(!walk.blocked(a,c,prior),'Blocked at '+[x,z,expected])
  const y=walk.floor(a,c,prior)+home.alt
  const step=Math.abs(y-(h??y))
  assert(step<.19&&Math.abs(y-expected)<tolerance,'Wrong level at '+[x,z,y,expected])
  biggest=Math.max(biggest,step)
  tested++
  return y
}
for(const side of [-1,0,1])for(const reverse of [false,true]){
  const path=reverse?wellesleySections.slice().reverse():wellesleySections
  let y
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i]
    const n=Math.ceil(Math.abs(b.s-a.s)*15)
    for(let j=0;j<=n;j++){
      const t=j/n
      const x=(a.x+side*a.sideX)*(1-t)+(b.x+side*b.sideX)*t
      const z=(a.z+side*a.sideZ)*(1-t)+(b.z+side*b.sideZ)*t
      y=visit(x,z,y,a.y*(1-t)+b.y*t+.052,.012)
    }
  }
  const p=path.at(-1),sign=reverse?-1:1
  for(let j=1;j<=20;j++){
    const x=p.x+side*p.sideX-sign*p.sideZ*j*.112
    const z=p.z+side*p.sideZ+sign*p.sideX*j*.112
    y=visit(x,z,y,p.y+.052,.215)
  }
}
for(const p of wellesleySections){
  const road=world.roadAt(p.x,p.z,10,a=>a.k<=9&&!(a.flags&6))
  if(!road||road.d>road.road.half+.07)continue
  const ground=world.terrain(p.x,p.z)
  assert(!p.feature||p.feature==='signs','Support above a live lane')
  assert(p.y-ground>4.72,'Insufficient clearance')
  visit(p.x,p.z,ground,ground,.19)
}

// Walk the upper street, both footways and the arterial independently.
// The ramp roofs and tactile strips must never lift the street below.
for(const sign of [1,-1]){
  for(const v of [-5,-.91,2,4,6,8.13]){
    let h
    for(let i=0;i<=1440;i++){
      const u=sign>0?-75+i*.085:47.4-i*.085
      h=visit(...wellesleyPoint(u,v),h,section(u)[1],.165)
    }
  }
  for(const q of [-14,-10.3,-8,-3,0,5,8,10.33,13.4]){
    let h
    for(let i=0;i<=240;i++){
      const v=sign>0?-10+i*.1:14-i*.1,u=q+1.153-.3118*v
      h=visit(...wellesleyPoint(u,v),h,topLevel(u,v)+kerbOffset(u,v),.36)
    }
  }
}
let triangles=0
for(const [x,z] of [[1500,-480],[1500,-420],[1620,-300]])for(const level of [0,1,2]){
  const b=new District(world,x,z,60,level,1)
  bridgeMeshes(b)
  for(const g of b.batches.values()){
    assert(g.p.every(Number.isFinite)&&g.n.every(Number.isFinite)&&g.u.every(Number.isFinite))
    triangles+=g.i.length/3
  }
}
assert(triangles>8000)
console.log('Wellesley Street East · footbridge, ramp, overbridge, underpass',{tested,biggest,triangles})
