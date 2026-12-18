// O’Connell Street. Exercise the seven live survey dispatches with street
// furniture, walking gradients, clearance below the suspended disc,
// and measured eaves. Run with node test/public-oconnell.mjs.
import assert from 'node:assert/strict'
import {Ray,Vector3} from '../vendor/three/three.module.js'
import {district} from './district.mjs'
import {Stream} from '../src/auckland/stream.js'
import {toVilla} from '../src/auckland/archive.js'
import {District} from '../src/auckland/batch.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {civic} from '../src/auckland/architecture-civic.js'
import {campusVolumes} from '../src/auckland/university-volumes.js'
import {oc,ocSections,ocLocal,ocPoint} from '../src/auckland/architecture-public-oconnell-plan.js'
import {sharedFurniture} from '../src/auckland/architecture-public-furniture.js'

const {area,world}=district(),[x,z]=ocPoint(54,0)
area(x,z,266)
const sites=[...world.houses(x,z,100)].filter(m=>ocSections(m.id))
assert(sites.length===7)
const stream=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},gardenSteps:{at:()=>-Infinity,rebuild(){}},
  view:{camera:{position:{x:0,z:0}}},obstacles:new Map(),ready:[],stats:{compile:0},reindex:true})
let peak=0,total=0
const route=[[-.901,98.237,-1.297,-1.297],[-1.159,98.136,.112,.112],
  [1.213,98.537,1.389,1.389],[41.734,42.224,-14.8,3.938],
  [52.61,96.71,4.637,4.291]]
function build(level){
  const b=new District(world,1500,-1080,120,level,1)
  let count=0
  for(const m of sites){
    const p=corners(m.r[1],m.s)
    assert(civic(b,m,p,edges(p),m.r[2]*.1),'unregistered '+m.id)
    assert(campusVolumes(m.id)?.length>=ocSections(m.id).length)
  }
  for(const g of b.batches.values()){
    count+=g.i.length/3
    for(const a of Object.values(g))assert(a.every(Number.isFinite),'invalid vertex data')
  }
  assert(count<[61500,24700,1700,1330][level],'geometry budget '+count)
  const disc=b.batches.get('streetMirror')
  assert(disc.i.length/3<=176,'one compact probe mirror')
  let optical=null
  const center=ocPoint(55.01,-1.6)
  let low=Infinity,high=-Infinity
  for(let j=0;j<disc.p.length;j+=3){
    const [u,v]=ocLocal(disc.p[j]+b.ox,disc.p[j+2]+b.oz)
    assert(Math.hypot(u-55.01,v+1.6)<1.22)
    assert(Math.abs(disc.p[j]+b.ox-center[0]-disc.u[j/3*2])<1e-5)
    assert(Math.abs(disc.p[j+2]+b.oz-center[1]-disc.u[j/3*2+1])<1e-5)
    if(disc.c[j+2]>.31){
      optical??=disc.n.slice(j,j+3)
      for(let k=0;k<3;k++)assert(Math.abs(optical[k]-disc.n[j+k])<1e-6,'flat reflective face')
    }
    low=Math.min(low,disc.p[j+1])
    high=Math.max(high,disc.p[j+1])
  }
  assert(optical&&low>14.26&&Math.abs(high-low-2.4)<.022,'2.4m suspension')
  return b
}
const street=build(0)
for(const level of [1,2,3])build(level)
const ray=new Ray(new Vector3(),new Vector3(0,-1,0))
const hit=new Vector3(),tri=[new Vector3(),new Vector3(),new Vector3()]
function ceiling(u,v,id){
  const [x,z]=ocPoint(u,v)
  ray.origin.set(x-street.ox,100,z-street.oz)
  let h=-Infinity
  const {p,i}=street.batches.get(id)
  for(let j=0;j<i.length;j+=3){
    for(let k=0;k<3;k++)tri[k].fromArray(p,i[j+k]*3)
    if(ray.intersectTriangle(...tri,false,hit))h=Math.max(h,hit.y)
  }
  return h
}
for(const [u,v,id,y] of [[60.5,-9.3,'archDeck',17.849],[58.3,9.13,'archDeck',24.489],
  [80.556,6.071,'archIron',42.14],[5.926,10.477,'roof',40.551]]){
  const h=ceiling(u,v,id)
  assert(Math.abs(y-h)<.58,'roof at '+u+' m was '+h)
}
const furniture=new District(world,1500,-1080,120,0,1)
sharedFurniture(furniture)
stream.groups=new Map([
  ['street',{solids:street.obstacles}],
  ['furniture',{solids:furniture.obstacles}]
])
stream.apply()
for(const [a,b,c,d] of route)for(const way of [-1,1]){
  const n=Math.ceil(Math.hypot(b-a,d-c)/.088)
  let prior=null
  for(let j=0;j<=n;j++){
    const t=way===1?j/n:1-j/n
    const u=a+(b-a)*t,v=c+(d-c)*t
    const [x,z]=toVilla(...ocPoint(u,v))
    const y=stream.floor(x,z,prior)
    assert(!stream.blocked(x,z,prior),'inaccessible at '+u+', '+v)
    if(prior!=null)peak=Math.max(peak,Math.abs(prior-y))
    total++
    prior=y
  }
}
assert(peak<.124,'shared-space discontinuity '+peak)
for(const p of [[54.3,5.276],[56.5,5.264],[62.934,5.272],[60,-5.721],[79.2,5.153]]){
  const [x,z]=toVilla(...ocPoint(...p))
  assert(stream.blocked(x,z,stream.floor(x,z)),'incomplete facade '+p)
}
console.log(total+' O’Connell Street observations, 7 surveys, 4 roof probes, maximum foot step '+peak.toFixed(3)+' m.')
