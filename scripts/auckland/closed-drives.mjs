// Exercise the same active pages with and without the survey rows.
// Verify the existing threshold, walk, width and gate, then inspect the
// new wall at each crossing and the two finished residential meshes.
import {isDeepStrictEqual as equal} from 'node:util'
import assert from 'node:assert/strict'
import {district} from '../../test/district.mjs'
import {clearShutter} from './driveway-shutter.mjs'
import {District} from '../../src/auckland/batch.js'
import {homes} from '../../src/auckland/homes.js'
import {nearSegment,pathBounds} from '../../src/auckland/world.js'
import {stepPlan} from '../../src/auckland/architecture-steps.js'
import {frontage} from '../../src/auckland/architecture-front.js'
import {entranceModel} from '../../src/auckland/architecture-entry-facets.js'
import {gardenStamp,gardenEntry} from '../../src/auckland/architecture-garden-entry.js'
import {boundaryRuns,frontageFixtures} from '../../src/auckland/streetscape-fronts.js'
import {frontagePlan} from '../../src/auckland/streetscape-access.js'
import closed from '../../src/auckland/architecture-closed-drives.js'

function capture(book,key,id){
  const {world,area,get}=book,s=get(key),r=s.b.find(t=>t[0]===id)
  const {x,z}=pathBounds(r[1],.1,s.x,s.z)
  area(x,z,108)
  const m=[...world.houses(x,z,1,true)].find(p=>p.id===id)
  const q=frontagePlan(new District(world,x-1,z-1,2,0,1),m)
  if(!q)return
  const b=new District(world,q.x+q.nx*q.rim-7,q.z+q.nz*q.rim-7,14,0,1)
  return {q,m,step:stepPlan(world,m,q.f),barriers:boundaryRuns(b,5),fixtures:frontageFixtures(b,5)}
}

const dist=(x,z,p)=>Math.sqrt(nearSegment(x,z,p.ax,p.az,p.bx,p.bz))
function validate(old,current,world,record){
  const {q:a}=old,{q,m,step,barriers,fixtures}=current
  if(!a.drive||!a.f.garage||!step||step.room<1.95||!q.f.gardenFront||
    a.drive.observed||a.drive.joined||a.drive.side||q.f.garage||q.drive||q.paths.some(p=>p.drive))return 'not removable'
  if(!equal(a.f.door,q.f.door)||!equal(a.foot,q.foot)||!equal(a.lot?.guide,q.lot?.guide))return 'access'
  for(const k of ['x','y','l','r','width','depth','canopy','count','run','rise','turn','flush'])
    if(step[k]!==old.step[k])return 'stairs'
  const source=entranceModel(m)
  assert.equal(gardenStamp(source,a.f),record[0])
  const revised={...a.f,door:{...a.f.door,t:a.f.door.t+.11}}
  gardenEntry(world,source,revised,[])
  assert(revised.garage,'Stale threshold accepted')
  const mapped=record.length>1
  if(mapped!==!!q.f.mappedGate)return 'lane'
  const {door:d,garage:g}=a.f
  const {nx,nz}=q
  const X=q.x+nx*q.rim,Z=q.z+nz*q.rim
  if(mapped&&!world.roadAt(X,Z,1.18,r=>r.id===record[1],true))return 'missing lane'
  const walk=q.foot??{ax:d.x,az:d.z,bx:X,bz:Z}
  const {ax,az,bx,bz}=walk
  const n=Math.ceil(Math.hypot(bx-ax,bz-az)/.2)
  for(let k=0;k<=n;k++){
    const x=ax+(bx-ax)*k/n,z=az+(bz-az)*k/n
    if(barriers.some(e=>dist(x,z,e)<.42))return 'blocked walk'
    if(fixtures.some(e=>Math.hypot(e.x-x,e.z-z)<.34+e.r))return 'fitting'
  }
  const guide=q.lot.guide
  // Clip both original and new runs to this owner's straight guide.
  const station=(x,z)=>(x-guide.ax)*guide.tx+(z-guide.az)*guide.tz
  const length=list=>list.reduce((sum,e)=>{
    if(Math.abs((e.ax-guide.ax)*guide.tz-(e.az-guide.az)*guide.tx)>.05||
       Math.abs((e.bx-guide.ax)*guide.tz-(e.bz-guide.az)*guide.tx)>.05)return sum
    const a=station(e.ax,e.az),b=station(e.bx,e.bz)
    return sum+Math.max(0,Math.min(Math.max(a,b),guide.length)-Math.max(Math.min(a,b),0))
  },0)
  const initial=length(old.barriers),final=length(barriers)
  if(final-initial<1.05)return 'unresolved fence'
  if(mapped){
    const prior=old.fixtures.find(e=>e.kind==='letterbox'&&Math.hypot(e.x-X,e.z-Z)<3)
    if(!prior||!fixtures.some(e=>equal(e,prior)))return 'mailbox'
    const stale={...a.f}
    closed.set(m.id,[record[0],record[1],record[2]^1])
    gardenEntry(world,source,stale,[])
    closed.set(m.id,record)
    assert(stale.garage,'Stale drive accepted')
  }
  for(const level of [0,1]){
    const view=new District(world,m.x-.01,m.z-.01,.02,level,1)
    homes(view)
    const f=frontage(view,m),mesh=view.finish()
    if(!equal(f.door,q.f.door)||f.garage||clearShutter(mesh,m,g))return 'shutter'
    assert(mesh.parts.every(p=>p.p.every(Number.isFinite)))
  }
  return {mapped,upper:m.r[7]===2,initial,final,steps:step.count}
}

export function closedCrossings(pages,records){
  const before=district(),after=district(),pass=new Map()
  const stored=new Map(closed),offers=new Map(records)
  const failures={}
  for(const [key,ids]of pages){
    closed.clear()
    const prior=ids.map(id=>capture(before,key,id))
    for(const [id,r]of offers)closed.set(id,r)
    for(const [index,id]of ids.entries()){
      const next=capture(after,key,id)
      const result=prior[index]&&next?validate(prior[index],next,after.world,offers.get(id)):'planning'
      if(typeof result==='string')(failures[result]??=[]).push(id)
      else pass.set(id,result)
    }
  }
  closed.clear()
  for(const [id,r]of stored)closed.set(id,r)
  if(Object.keys(failures).length)console.error(failures)
  return pass
}
