// node test/drive-sides.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {clearShutter} from '../scripts/auckland/driveway-shutter.mjs'
import {District} from '../src/auckland/batch.js'
import {nearSegment} from '../src/auckland/world.js'
import {homes} from '../src/auckland/homes.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {hasEntry} from '../src/auckland/architecture-entrances.js'
import {gardenStamp,gardenEntry} from '../src/auckland/architecture-garden-entry.js'
import entries from '../src/auckland/architecture-garden-data.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {frontagePlan,blockedCrossing} from '../src/auckland/streetscape-access.js'
import {measuredWalk} from '../src/auckland/streetscape-entrance-walks.js'

const {world,get}=district()
const pages=JSON.parse(readFileSync(new URL('./drive-side-pages.json',import.meta.url),'utf8'))
const stats={garden:0,repositioned:0,fence:0,upper:0,mesh:0}
function barriers(q){
  const b=new District(world,q.x+q.nx*q.rim-10,q.z+q.nz*q.rim-10,20,0,1)
  return boundaryRuns(b,4)
}
const field=(s,unchanged,baseline=false)=>{
  world.tiles.clear()
  world.tiles.set(s.i+'_'+s.j,s)
  const b=new District(world,s.x,s.z,1200,0,1)
  const properties=new Map()
  for(const m of world.houses(b.cx,b.cz,600)){
    if(!unchanged.has(m.id))continue
    const q=frontagePlan(b,m)
    assert(q?.foot&&!q.foot.joined&&q.f.door&&!hasEntry(m),m.id)
    const cut=baseline&&cuts(q.drive,barriers(q),.39)
    properties.set(m.id,{q,steps:stepPlan(world,m,q.f),cut})
  }
  return properties
}
function cuts(p,list,radius){
  const {ax,az,bx,bz}=p
  const n=Math.ceil(Math.hypot(bx-ax,bz-az)/.22)
  for(let k=0;k<=n;k++){
    const t=k/n,x=ax+t*(bx-ax),z=az+t*(bz-az)
    if(list.some(e=>nearSegment(x,z,e.ax,e.az,e.bx,e.bz)<radius*radius))return true
  }
  return false
}
function validate(old,current,id,record){
  const {q:a}=old,{q,steps}=current,{m,f}=q
  assert(a.drive&&a.f.garage&&steps&&steps.room>1.95,'initial')
  assert.equal(gardenStamp(m,a.f),record[0],'stamp')
  assert.equal(q.road.id,a.road.id,'road')
  // The walk surveys were registered after the drive correction.
  // Apply their finishes to a copy of the original walk and require
  // every path field to agree, including the registered finish.
  const expected={...q,foot:{...a.foot},paths:[]}
  measuredWalk(world,expected,blockedCrossing)
  assert.deepEqual(q.foot,expected.foot,'path')
  assert.deepEqual(q.f.door,a.f.door,'threshold')
  for(const k of ['x','y','l','r','width','depth','canopy','count','run','rise','turn','flush'])
    assert.equal(steps[k],old.steps[k],'stairs '+k)
  if(record.length===1){
    assert(f.gardenFront&&!q.drive&&!f.garage&&!q.paths.some(v=>v.drive),'remaining drive')
  }else{
    assert(f.garage&&q.drive&&!q.drive.joined&&q.drive.t*a.drive.t<0,'failed move')
    assert(Math.abs(f.garage.t*1000-record[1])<1,'station')
    assert.equal(f.garage.w,a.f.garage.w,'width')
    assert(Math.abs(q.foot.t-q.drive.t)>q.drive.half+q.foot.half,'overlap')
  }

  const fence=barriers(q)
  assert(!cuts(q.foot,fence,.41),'blocked walk')
  if(q.drive)assert(!cuts(q.drive,fence,q.drive.half-.19),'blocked drive')
  if(!old.cut&&cuts(a.drive,fence,.39))stats.fence++

  for(const level of [0,1]){
    const view=new District(world,m.x-.01,m.z-.01,.02,level,1)
    homes(view)
    const layout=frontage(view,m)
    assert.deepEqual(layout.door,f.door,'inconsistent threshold')
    assert.deepEqual(layout.garage,f.garage,'inconsistent shutter')
    const mesh=view.finish()
    assert(mesh.parts.every(p=>p.p.every(Number.isFinite)),'finite')
    assert(!clearShutter(mesh,m,a.f.garage),'old shutter')
    if(f.garage)assert(clearShutter(mesh,m,f.garage),'new shutter')
    stats.mesh++
  }
  // Mutating any aperture in a newer fit must invalidate this record.
  const revised={...a.f,door:{...a.f.door,t:a.f.door.t+.11}}
  gardenEntry(world,m,revised,[])
  assert.deepEqual(revised.garage,a.f.garage,'superseded')
  if(m.r[7]===2)stats.upper++
  if(f.garage)stats.repositioned++
  else stats.garden++
}

const seen=new Set()
for(const [key,ids]of Object.entries(pages)){
  const active=new Map()
  for(const id of ids){
    active.set(id,entries.get(id))
    assert(!seen.has(id)&&entries.delete(id),id)
    seen.add(id)
  }
  const sheet=get(key)
  const before=field(sheet,active,true)
  for(const [id,record]of active)entries.set(id,record)
  const after=field({...sheet,houses:undefined,houseMasks:undefined,lots:undefined},active)
  for(const [id,record]of active){
    try{validate(before.get(id),after.get(id),id,record)}
    catch(e){throw Error('Review '+key+' house '+id,{cause:e})}
  }
}
assert.equal(seen.size,entries.size)
console.log(stats)
assert(stats.garden>800&&stats.upper>60&&stats.repositioned&&stats.fence>360)
