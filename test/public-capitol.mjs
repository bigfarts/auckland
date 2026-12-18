// Run node test/public-capitol.mjs. Verify the connected Dominion
// Road pavement, door recess, lights and roof returns through the same
// district and collision dispatch as the interactive viewer.
import assert from 'node:assert/strict'
import {Ray,Vector3} from '../vendor/three/three.module.js'
import {district} from './district.mjs'
import {Stream} from '../src/auckland/stream.js'
import {toVilla,home} from '../src/auckland/archive.js'
import {District} from '../src/auckland/batch.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {civic} from '../src/auckland/architecture-civic.js'
import {capitol as p,capitolRow,capitolPoint as point,capitolFloor,festoonSpan} from '../src/auckland/architecture-public-capitol-plan.js'

const {area,world}=district()
area(-299,3461,270)
const stream=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},gardenSteps:{at:()=>-Infinity},obstacles:new Map()})
const {centre,door}=p
let peak=0,count=0
const samples=[]
for(const [a,b,c,d] of [
  ...[-.21,.411,.872].map(v=>[-35.83,v,5.21,v]),
  ...[-1.749,0,1.749].map(x=>[centre+x,1.091,centre+x,door+.379])
])for(const back of [true,false]){
  let last=null
  const n=Math.ceil(Math.hypot(c-a,d-b)/.098)
  for(let i=0;i<=n;i++){
    const t=(back?n-i:i)/n,u=(1-t)*a+t*c,v=(1-t)*b+t*d
    const [x,z]=point(u,v),q=toVilla(x,z).slice(0,2)
    const h=stream.floor(...q,last)
    assert(!stream.blocked(...q,last),'accessible front '+u+', '+v)
    if(last!=null)peak=Math.max(peak,Math.abs(h-last))
    const deck=capitolFloor(x,z)
    if(deck!=null){
      assert(Math.abs(h+home.alt-deck)<.001,'recess support')
      if(!back&&i%3===0)samples.push([u,v,deck])
    }
    count++
    last=h
  }
}
assert(samples.length>=15)
assert(peak<.084,'approach step '+peak)
for(const [u,v] of [[centre,door+.142],[centre+3.163,p.front],[-12,p.front]]){
  const q=toVilla(...point(u,v)).slice(0,2)
  assert(stream.blocked(...q,stream.floor(...q)),'shop and lobby doors')
}
const ray=new Ray(new Vector3(),new Vector3(0,1,0)),hit=new Vector3()
const tri=[new Vector3(),new Vector3(),new Vector3()]
function ceiling(block,u,v,y){
  const [x,z]=point(u,v)
  ray.origin.set(x-block.ox,y,z-block.oz)
  let h=Infinity
  for(const {p:data,i} of block.batches.values()){
    for(let j=0;j<i.length;j+=3){
      for(let k=0;k<3;k++)tri[k].fromArray(data,i[j+k]*3)
      if(ray.intersectTriangle(...tri,false,hit))h=Math.min(h,hit.y)
    }
  }
  return h
}
const source=new Map([...world.houses(-299,3461,91)].map(m=>[m.id,m]))
for(const level of [0,1,2,3]){
  const block=new District(world,-360,3360,120,level,1)
  for(const id of [p.north,p.id,...Object.keys(capitolRow).map(Number)]){
    const m=source.get(id),outline=corners(m.r[1],m.s)
    assert(civic(block,m,outline,edges(outline),m.r[2]*.1),'civic '+id)
  }
  let n=0
  for(const m of block.batches.values()){
    for(const a of Object.values(m))assert(a.every(Number.isFinite),'all channels finite')
    n+=m.i.length/3
  }
  assert(n<[28500,9200,2890,2890][level],'geometry budget '+n)
  for(const [u,v,h] of samples){
    const deck=ceiling(block,u,v,h-.021)
    assert(Math.abs(h-deck)<.012,'vestibule floor')
    const head=ceiling(block,u,v,h+.113)
    assert(head-h>2.727&&head-h<3.373,'headroom at '+u+', '+v)
  }
  for(const [u,y] of [[-33,53.864],[-25,53.864],[-18,53.864],[-13,53.194],
    [centre,53.839],[.043,53.194],[3.859,53.194]]){
    const h=ceiling(block,u,.879,50.369)
    assert(Math.abs(h-y)<.232,'canopy level '+u+' at '+h)
  }
  if(level<2){
    assert(block.batches.get('archBeacon').i.length>1520,'festival lights')
    const {start,step,count}=festoonSpan
    for(let i=0;i<count;i++){
      const h=ceiling(block,start+step*i,8.634,50.357)
      assert(h>56.973&&h<57.644,'overhead cable at '+h)
    }
  }
}
console.log(count+' Capitol approaches, '+samples.length*4+' physical landing and soffit checks, max step '+peak.toFixed(3)+' m.')
