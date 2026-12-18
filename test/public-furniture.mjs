// node test/public-furniture.mjs [--all | --meters] [--diag]
// Exercise the production transforms and supports, including their
// relative positions alongside the signs, lamp bases and walking strip.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {survey,junctions} from '../src/auckland/streetscape-survey.js'
import {furniture} from '../src/auckland/streetscape-furniture.js'
import {furnitureConflict} from '../src/auckland/streetscape-fittings.js'
import {signposts} from '../src/auckland/streetscape-signs.js'
import {utilities} from '../src/auckland/streetscape-power.js'
import {insideArcade} from '../src/auckland/architecture-walk.js'
import {nearSegment} from '../src/auckland/world.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {vehicleAccess,usableRoad,vergeLanes,accessPaths} from '../src/auckland/streetscape-access.js'
import {restoredWalks} from '../src/auckland/streetscape-walkway.js'
import {streetParking} from '../src/auckland/parking.js'
import {lengthOf} from '../src/auckland/fleet.js'
import {groundAt} from '../src/auckland/streetscape-height.js'

const {world,get,area,keys}=district()
const full=process.argv.includes('--all'),diag=process.argv.includes('--diag')
const meters=process.argv.includes('--meters')
const kinds=new Set([20,22,23,24,25,26,27,29,32,34,40,45,55,56])
const stats={sheets:0,blocks:0,inventory:0,placed:0,plates:0,anchors:0,samples:0,compact:0,triangles:0}
const machines=[],cars=[]
const types={},issues={},examples={},seen=new Set(),occupied=new Map()
function issue(kind,x,z,t){
  issues[kind]=(issues[kind]||0)+1
  const list=examples[kind]??=[]
  if(list.length<(diag?13:2))list.push([+x.toFixed(3),+z.toFixed(3),t])
}

class Audit extends District{
  box(x,y,z,w,h,d,col,id,ao){
    if(this.testing&&id==='kerb'){
      stats.plates++
      for(const s of [-.5,.5])for(const t of [-.5,.5]){
        const foot=this.worldPoint(x+s*w,y-h*.5,z+t*d)
        const g=groundAt(this,foot.x,foot.z)+.132
        stats.anchors++
        if(foot.y>g+.014)issue('floating foot',foot.x,foot.z,foot.y-g)
        if(foot.y+h<g-.014)issue('buried plate',foot.x,foot.z,g-foot.y-h)
      }
    }
    if(this.testing)super.box(x,y,z,w,h,d,col,id,ao)
  }
  face(...args){if(this.testing)super.face(...args)}
  pipe(...args){if(this.testing)super.pipe(...args)}
  line(...args){if(this.testing)super.line(...args)}
  label(){}
}

function probe(q,b,all,paths){
  const {x,z,p}=q
  const k=p.k
  stats.placed++
  types[k]=(types[k]||0)+1
  if(q.choice)stats.compact++
  if(k===56){
    const a=x+.814*q.nx,c=z+.814*q.nz
    const dx=p.x-x,dz=p.z-z
    if(Math.hypot(dx,dz)>2.188)issue('moved too far',x,z,k)
    if(world.blocked(a,c,.332,h=>!insideArcade(h,a,c,.332,world))||
      sealDistance(world,a,c,1)<.378||
      all.lines.some(e=>e.k>=4&&e.k<=8&&nearSegment(a,c,e.ax,e.az,e.bx,e.bz)<.187))
      issue('unreachable keypad',x,z,k)
    machines.push(q)
  }
  const cell=Math.floor(x/6)*65536+Math.floor(z/6)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    for(const a of occupied.get(cell+i*65536+j)||[])if(furnitureConflict(a,q))issue('overlap',x,z,k)
  }
  if(!occupied.has(cell))occupied.set(cell,[])
  occupied.get(cell).push(q)
  const n=Math.ceil(q.w*2/.275),m=Math.ceil(q.d*2/.269)
  const gaps=new Set()
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    stats.samples++
    const u=x+q.w*(2*i/n-1)*q.tx+q.d*(2*j/m-1)*q.nx
    const v=z+q.w*(2*i/n-1)*q.tz+q.d*(2*j/m-1)*q.nz
    if(world.blocked(u,v,.058,h=>!insideArcade(h,u,v,.058,world)))gaps.add('wall')
    const near=(r,d)=>nearSegment(u,v,r.ax,r.az,r.bx,r.bz)<d*d
    if(sealDistance(world,u,v,.238)<.08)gaps.add('seal')
    if(paths.some(a=>near(a,a.half)))gaps.add('drive')
    if(all.lines.some(a=>a.k>=4&&a.k<=8&&near(a,.09)))gaps.add('barrier')
    if(k!==20&&k!==55&&b.lanes.some(a=>near(a,a.k===11||a.k===17?a.half:.61)))gaps.add('path')
    if(b.posts.some(t=>(t.x-u)**2+(t.z-v)**2<.198**2))gaps.add('sign or lamp')
  }
  for(const name of gaps)issue(name,x,z,k)
}
function check(x,z){
  area(x+30,z+30,265)
  const b=new Audit(world,x,z,60,0,1)
  const all=survey(b,31)
  all.nodes=junctions(b)
  signposts(b,all)
  utilities(b,all)
  b.batches.clear()
  b.testing=true
  furniture(b,all)
  const paths=accessPaths(b,15)
  b.lanes=[]
  b.posts=[...all.signs||[],...all.columns||[],...all.stops||[]]
  for(const a of world.segments(b.cx,b.cz,43)){
    if(a.flags&6)continue
    if(vehicleAccess(a))paths.push(a)
    if(usableRoad(a)&&a.flags&768)b.lanes.push(...vergeLanes(a))
    if(a.k>=10&&a.k<=14||a.k===17)b.lanes.push(a)
    if(a.k===12)b.lanes.push(...restoredWalks(world,a))
  }
  if(meters){
    // Include cars owned by the neighbouring block at the street seam.
    const ext=new District(world,x-6,z-6,72,0,1)
    streetParking(ext)
    for(const [uid,k,x,,z,yaw] of ext.cars){
      const tx=Math.sin(yaw),tz=Math.cos(yaw),w=lengthOf(uid,k)*.5
      cars.push({x,z,tx,tz,nx:-tz,nz:tx,w,d:.966,radius:w+1})
    }
  }
  stats.blocks++
  for(const p of all.points)if(kinds.has(p.k)&&b.covers(p.x,p.z))stats.inventory++
  for(const q of all.fittings)if(b.covers(q.p.x,q.p.z))probe(q,b,all,paths)
  for(const [id,g] of b.batches){
    stats.triangles+=g.i.length/3
    if(g.p.some(a=>!Number.isFinite(a))||g.u.some(a=>!Number.isFinite(a))||g.c.some(a=>!Number.isFinite(a)))issue('invalid',x,z,id)
    for(let i=0;i<g.n.length;i+=3){
      const length=g.n[i]**2+g.n[i+1]**2+g.n[i+2]**2
      if(!(length>.94&&length<1.052)){issue('normal',x,z,id);break}
    }
  }
}

const samples=['-1_-1','0_1','0_-1','1_-1','1_0','-3_-8','5_-3','1_-5','7_2','13_3']
if(meters){
  const inventory=world.transport.parkingMeters.at(0,0,100000)
  const labels=inventory.filter(p=>p.area)
  assert(inventory.length>=1000&&labels.length>800&&labels.length<inventory.length)
  assert(labels.every(({area})=>/^\d{6}$/.test(String(area))))
  for(const p of inventory){
    const i=Math.floor(p.x/60),j=Math.floor(p.z/60),id=i*65536+j
    if(seen.has(id))continue
    seen.add(id)
    check(i*60,j*60)
  }
  for(const q of machines){
    const a={...q,x:q.x+.814*q.nx,z:q.z+.814*q.nz,w:.229,d:.198}
    if(cars.some(p=>furnitureConflict(p,q)||furnitureConflict(p,a)))issue('parked vehicle',q.x,q.z,56)
  }
  assert(types[56]>inventory.length*.61)
}
for(const key of meters?[]:full?keys:samples){
  const s=get(key)
  if(!s?.p?.some(([k])=>kinds.has(k)))continue
  for(const [k,u,v] of s.p){
    if(!kinds.has(k))continue
    const i=Math.floor((s.x+u/10)/60),j=Math.floor((s.z+v/10)/60)
    const id=i*65536+j
    if(seen.has(id))continue
    seen.add(id)
    check(i*60,j*60)
  }
  if(++stats.sheets%150===0&&diag)console.log(stats.blocks,stats.placed,issues)
}
console.log(JSON.stringify({stats,types,issues,examples}))
assert.deepEqual(issues,{})
if(!meters)assert(stats.placed>stats.inventory*.79&&stats.anchors>stats.placed&&stats.compact>2)
