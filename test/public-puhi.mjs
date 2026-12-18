// The visitor crossing, short approach and covered boardwalk must meet
// on foot, including after worker-to-direct renderer transitions.
import assert from 'node:assert/strict'
import {Ray,Vector3} from '../vendor/three/three.module.js'
import {district} from './district.mjs'
import {Stream} from '../src/auckland/stream.js'
import {toVilla,home} from '../src/auckland/archive.js'
import {District} from '../src/auckland/batch.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {civic} from '../src/auckland/architecture-civic.js'
import {visitorWC,visitorWorld,visitorLocal,visitorFloor} from '../src/auckland/architecture-public-puhi-plan.js'

const {area,world}=district()
area(visitorWC.x,visitorWC.z,211)
const stream=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},gardenSteps:{at:()=>-Infinity,rebuild(){}},
  view:{camera:{position:{x:0,z:0}}},obstacles:new Map(),ready:[],stats:{compile:0},reindex:true})
const m=[...world.houses(visitorWC.x,visitorWC.z,20)].find(m=>m.id===visitorWC.id)
assert(m)
assert(Math.abs(m.x-1250.15)<.026&&Math.abs(m.z-2044.615)<.026)
const ring=corners(m.r[1],m.s)
const samples=[]
let peak=0,steps=0
const doors=[1.312,2.419,3.529,5.061,6.715,8.265,9.384,10.495]
const approach=[visitorLocal(1237.802,2049.29),visitorLocal(1238.9,2049.58),[-4.881,-.925],[-3.393,-1.731],[-1.734,-2.486],[10.879,-2.486]]
const routes=[approach,...doors.map(u=>[[u,-3.153],[u,-1.957]])]
for(const path of routes)for(const route of [path,[...path].reverse()]){
  let prior=null
  for(let i=1;i<route.length;i++){
    const [a,b]=route[i-1],[d,e]=route[i]
    const count=Math.ceil(Math.hypot(d-a,e-b)/.071)
    for(let j=0;j<=count;j++){
      const u=a+(d-a)*j/count,v=b+(e-b)*j/count
      const [x,z]=visitorWorld(u,v)
      const q=toVilla(x,z).slice(0,2)
      const y=stream.floor(...q,prior)
      assert(!stream.blocked(...q,prior),'blocked approach '+u+' '+v)
      if(prior!=null)peak=Math.max(peak,Math.abs(y-prior))
      prior=y
      steps++
      if(visitorFloor(x,z)!=null){
        assert(Math.abs(y+home.alt-visitorFloor(x,z))<.002)
        if(route===path&&j%4===1)samples.push([x,z,y+home.alt])
      }
    }
  }
}
assert(peak<.055,'steep step '+peak)
for(const [u,v] of [[4,-3.606],[5,-1.422],[visitorWC.east-.02,-2.246],[visitorWC.posts[1],visitorWC.kerb]]){
  const q=toVilla(...visitorWorld(u,v)).slice(0,2)
  assert(stream.blocked(...q),'missing protection '+u+' '+v)
}
const ray=new Ray(new Vector3(),new Vector3(0,-1,0))
const hit=new Vector3(),tri=[new Vector3(),new Vector3(),new Vector3()]
function head(b,x,z,y){
  ray.origin.set(x-b.ox,y+2.114,z-b.oz)
  let h=-Infinity
  for(const {p,i} of b.batches.values())for(let j=0;j<i.length;j+=3){
    for(let k=0;k<3;k++)tri[k].fromArray(p,i[j+k]*3)
    if(ray.intersectTriangle(...tri,false,hit))h=Math.max(h,hit.y)
  }
  return h
}
const counts=[]
for(let i=0;i<4;i++){
  const b=new District(world,1200,2016,64,i,1)
  assert(civic(b,m,ring,edges(ring),m.r[2]*.1))
  for(const batch of b.batches.values())
    for(const a of Object.values(batch))assert(a.every(Number.isFinite))
  const count=[...b.batches.values()].reduce((s,g)=>s+g.i.length/3,0)
  counts.push(count)
  assert(count<[8900,3620,2440,2440][i])
  for(const [x,z,y] of samples){
    const h=head(b,x,z,y)
    assert(Math.abs(h-y)<.024,'physical step '+visitorLocal(x,z)+' '+(h-y))
  }
}
console.log({steps,peak,probes:samples.length*4,counts})
