// Freyberg Place. Walk both directions through the open hall, across
// the public apron and up the stepped route beside the cascade.
import assert from 'node:assert/strict'
import {Ray,Vector3} from '../vendor/three/three.module.js'
import {district} from './district.mjs'
import {Stream} from '../src/auckland/stream.js'
import {toVilla,home} from '../src/auckland/archive.js'
import {District} from '../src/auckland/batch.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {civic} from '../src/auckland/architecture-civic.js'
import {frey,freyLocal,freyPoint,freySlab,freyLevel,freyRun,freyFalls} from '../src/auckland/architecture-public-frey-plan.js'

const {area,world}=district()
const [X,Z]=freyPoint(-17,14)
area(X,Z,240)
const stream=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},gardenSteps:{at:()=>-Infinity,rebuild(){}},
  view:{camera:{position:{x:0,z:0}}},obstacles:new Map(),ready:[],stats:{compile:0},reindex:true})
const sites=new Map([...world.houses(X,Z,91)].map(m=>[m.id,m]))
function build(level){
  const b=new District(world,1440,-960,120,level,1)
  for(const id of [frey.hall,frey.wing,frey.store]){
    const m=sites.get(id),outline=corners(m.r[1],m.s)
    assert(civic(b,m,outline,edges(outline),m.r[2]*.1),'missing hall assembly')
  }
  return b
}
const near=build(0)
stream.groups=new Map([[0,{solids:near.obstacles}]])
stream.apply()
assert(stream.obstacles.size>0,'physical seats and tables')
const through=[[-17.102,-7.13],[-17.102,8.46],freyRun(-1.16,-1.04),
  freyRun(-1.16,6.699),[-17.56,26.419],[-14.36,26.733],[-14.36,37.512]]
const routes=[through,[[-34.26,7.71],[-12.18,8.316],[-3.14,6.783]],
  [[-28.419,14.849],[-15.184,12.283],[-10.357,8.997]]]
let samples=0,peak=0
const rays=[]
for(const route of routes)for(const way of [route,[...route].reverse()]){
  let last
  for(let i=1;i<way.length;i++){
    const [a,b]=way[i-1],[c,d]=way[i],n=Math.ceil(Math.hypot(c-a,d-b)/.088)
    for(let j=0;j<=n;j++){
      const u=a+(c-a)*j/n,v=b+(d-b)*j/n
      const [x,z]=freyPoint(u,v),q=toVilla(x,z).slice(0,2)
      const y=stream.floor(...q,last)
      assert(!stream.blocked(...q,last),'inaccessible at '+u+', '+v)
      if(last!=null)peak=Math.max(peak,Math.abs(last-y))
      const t=freySlab(u,v)
      if(t){
        assert(Math.abs(t.y-y-home.alt)<.001,'wrong flight level')
        if(way===route&&j%2===1)rays.push([x,z,t.y])
      }
      last=y
      samples++
    }
  }
}
assert(peak<.177,'peak step '+peak)
for(const [u,v] of [freyRun(1,3),[-8.004,11.792],[frey.posts[2],frey.front],[-15.73,-8.91]]){
  const q=toVilla(...freyPoint(u,v)).slice(0,2)
  assert(stream.blocked(...q,stream.floor(...q)),'water, planter, wall or column protection')
}
const ray=new Ray(new Vector3(),new Vector3(0,-1,0))
const hit=new Vector3(),tri=[new Vector3(),new Vector3(),new Vector3()]
function depth(b,x,z,origin,material){
  let h=-Infinity
  const {p,i}=b.batches.get(material)
  ray.origin.set(x-b.ox,origin,z-b.oz)
  for(let j=0;j<i.length;j+=3){
    for(let k=0;k<3;k++)tri[k].fromArray(p,i[j+k]*3)
    if(ray.intersectTriangle(...tri,false,hit))h=Math.max(h,hit.y)
  }
  return h
}
for(const level of [0,1,2,3]){
  const b=level?build(level):near
  let count=0
  for(const batch of b.batches.values()){
    count+=batch.i.length/3
    for(const a of Object.values(batch))assert(a.every(Number.isFinite))
  }
  assert(count<[21800,8220,2940,2240][level],'geometry budget '+count)
  const h=depth(b,...freyPoint(-.868,38.591),19,'metal')
  assert(Math.abs(h-18.411)<.011,'flat service roof')
  for(const [x,z,h] of rays){
    const top=depth(b,x,z,h+.01,'kerb')
    assert(Math.abs(top-h)<.01,'missing top at '+freyLocal(x,z)+' h '+top+'/'+h)
  }
  for(const [i,d] of freyFalls.entries()){
    const [x,z]=freyPoint(...freyRun(1.295,d-.204))
    const h=depth(b,x,z,16,'cityRill')
    assert(Math.abs(h-freyLevel(i*3)-.019)<.001,'tray level')
  }
}
console.log(samples+' Freyberg walk steps, '+4*rays.length+' physical stair probes, maximum '+peak.toFixed(3)+' m.')
