// Run node test/public-alban.mjs. Exercise the actual civic dispatch,
// porch steps and public approach, plus the split roof heights at all
// four levels of detail. The parent survey polygon covers two of the
// porch treads and must no longer block them.
import assert from 'node:assert/strict'
import {Ray,Vector3} from '../vendor/three/three.module.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla,home} from '../src/auckland/archive.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {civic} from '../src/auckland/architecture-civic.js'
import {alban as f,albanFloor,albanPlan} from '../src/auckland/architecture-public-alban-plan.js'

const {area,world}=district()
const point=(u,v)=>[f.x+u*f.c-v*f.s,f.z+u*f.s+v*f.c]
area(-228,3040,265)
const church=[...world.houses(-228,3040,61)].find(m=>m.id===f.id)
assert(church,'LINZ footprint')
const outline=corners(church.r[1],church.s)
const lines=edges(outline)
assert.equal(lines.length,23)
const stream=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},gardenSteps:{at:()=>-Infinity},obstacles:new Map()})
const samples=[]
let steps=0,peak=0
for(const [u,v,x,z] of [
  [6.81,2.848,f.centre,2.648],
  [19.75,5.11,29.64,7.516],
  [20.128,6.2,21.14,17.86],
  ...[-.688,0,.688].map(k=>[f.centre+k,2.648,f.centre+k,4.711])
])for(const back of [true,false]){
  const n=Math.ceil(Math.hypot(u-x,v-z)/.096)
  let previous=null
  for(let i=0;i<=n;i++){
    const t=(back?n-i:i)/n,[X,Z]=point((1-t)*u+x*t,(1-t)*v+z*t)
    const p=toVilla(X,Z).slice(0,2),h=stream.floor(...p,previous)
    assert(!stream.blocked(...p,previous),'open approach '+X+', '+Z)
    if(previous!=null)peak=Math.max(peak,Math.abs(previous-h))
    const actual=albanFloor(X,Z)
    if(actual!=null){
      assert(Math.abs(h+home.alt-actual)<.001,'tread elevation')
      if(back)samples.push([X,Z,actual])
    }
    previous=h
    steps++
  }
}
assert(peak<.172,'largest step '+peak)
assert(samples.length>31,'three open routes up the steps')
for(const [u,v] of [[f.centre,4.954],[f.centre,5.277],[33.48,5.272],[23.609,13.881]]){
  const p=toVilla(...point(u,v)).slice(0,2)
  assert(stream.blocked(...p,stream.floor(...p)),'closed wall '+u+', '+v)
}
const tri=[new Vector3(),new Vector3(),new Vector3()],q=new Vector3()
const ray=new Ray(new Vector3(),new Vector3(0,-1,0))
function top(b,x,z,y=69){
  ray.origin.set(x-b.ox,y,z-b.oz)
  let highest=-Infinity
  for(const {p,i} of b.batches.values()){
    for(let k=0;k<i.length;k+=3){
      for(let j=0;j<3;j++)tri[j].fromArray(p,i[k+j]*3)
      if(ray.intersectTriangle(...tri,false,q))highest=Math.max(highest,q.y)
    }
  }
  return highest
}
for(const [id,[u,v,x,z,h]] of Object.entries(albanPlan)){
  for(const [a,b] of [[u,v],[u,z],[x,z],[x,v]]){
    const land=world.terrain(...point(a,b))
    assert(h<land,'foundation under terrain for '+id+' at '+a+', '+b)
  }
}
for(const level of [0,1,2,3]){
  const b=new District(world,-240,3000,120,level,1)
  assert(civic(b,church,outline,lines,church.r[2]*.1))
  let count=0
  for(const m of b.batches.values()){
    for(const a of Object.values(m))assert(a.every(Number.isFinite),'finite mesh channels')
    count+=m.i.length/3
  }
  assert(count<[29000,9500,2400,2400][level],'draw budget')
  for(const [x,z,y] of samples)assert(Math.abs(top(b,x,z,y+1)-y)<.004,'physical tread '+x+', '+z)
  for(const [u,v,y] of [[30.889,5.221,64.56],[27.596,13.882,62.293],
    [37.464,7.138,56.264],[50.793,13.881,61.015],[54.79,33.322,54.521]]){
    const h=top(b,...point(u,v))
    assert(Math.abs(h-y)<.112,'survey ridge '+u+', '+v+' y='+h)
  }
}
console.log('Saint Alban’s. '+steps+' approach samples, '+samples.length*4+' physical steps, '+peak.toFixed(3)+' m largest rise.')
