// Check every lawn in the live house, road and stair planner. This
// operation must only shorten the paint under the pedestrian line.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontagePlan,accessPaths} from '../src/auckland/streetscape-access.js'
import {gardenPath} from '../src/auckland/streetscape-garden.js'
import {boundaryRuns,frontageFixtures} from '../src/auckland/streetscape-fronts.js'
import {footStation} from '../src/auckland/streetscape-foot-gates.js'
import {stoopHeight,stepPlan} from '../src/auckland/architecture-steps.js'
import {accessFinish} from '../src/auckland/access-surface.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {nearSegment,pathBounds} from '../src/auckland/world-math.js'
import {walkSignature,measuredWalk} from '../src/auckland/streetscape-entrance-walks.js'
import data from '../src/auckland/streetscape-entrance-lawns.js'

const omit=process.argv.includes('--filter')
const ids=new Set(),reasons={}
let state=district(),probes=0,meters=0,flights=0
function test(key,index,stamp){
  const {world,get,area}=state,sheet=get(key),row=sheet.b[index]
  assert(!ids.has(row[0]))
  ids.add(row[0])
  const {x,z}=pathBounds(row[1],.1,sheet.x,sheet.z)
  area(x,z,152)
  // Loading a page corner can evict the original sheet instance.
  // Compare the active row at that address, even after a reload.
  const active=get(key).b[index]
  assert.equal(active[0],row[0])
  const m=[...world.houses(x,z,28)].find(m=>m.r===active)
  if(!m)return 'house'
  const b=new District(world,x-25,z-25,50,0,1)
  const q=frontagePlan(b,m),p=q?.foot
  if(p?.lawnStart==null||walkSignature(q)!==stamp)return 'changed'
  assert(!q.observed&&!p.observed&&!p.joined&&!q.entry.turn)
  assert.equal(footStation(q),undefined)
  assert.equal(p.entranceWalk,undefined)
  // Confirm no changes to the physical route, gate or neighbouring drive.
  const {lawnStart,...prior}=p
  const oldDrive=q.drive&&{...q.drive}
  const trial={...q,foot:{...prior}}
  measuredWalk(world,trial)
  assert.deepEqual(trial.foot,p)
  assert.deepEqual(q.drive,oldDrive)
  const moved={...q,foot:{...prior,bx:prior.bx+.82}}
  measuredWalk(world,moved)
  assert.equal(moved.foot.lawnStart,undefined)

  const {entry:e}=q
  const length=Math.hypot(p.bx-p.ax,p.bz-p.az)
  assert(length-lawnStart>4.9)
  const x1=p.ax+(p.bx-p.ax)*lawnStart/length,z1=p.az+(p.bz-p.az)*lawnStart/length
  assert(Math.hypot(e.x-x1,e.z-z1)<.204)
  const fills=[]
  const g={save(){},restore(){},transform(){},fillRect(x,y,w,d){fills.push(y+d)}}
  accessFinish(g,prior,false)
  accessFinish(g,p,false)
  assert(Math.abs(fills[0]-length-.16)<1e-6)
  assert(Math.abs(fills[1]-lawnStart)<1e-6)

  const X=(e.x+p.bx)*.5,Z=(e.z+p.bz)*.5
  const B=new District(world,X-13,Z-13,26,0,1)
  const paths=accessPaths(B,3)
  if(!paths.includes(p))return 'no path'
  gardenPath(B,q)
  if(B.gardenSteps?.length)return 'garden flight'
  const fences=boundaryRuns(B,3),fixtures=frontageFixtures(B,3)
  const step=stepPlan(world,m,q.f)
  if(step.count)flights++
  if(Math.abs(e.y-stoopHeight(world,m,e.x,e.z))>.05)return 'landing'
  const run=Math.hypot(e.x-p.bx,e.z-p.bz)
  const count=Math.ceil(run/.273)
  let prev=e.y
  for(let i=0;i<=count;i++){
    const t=i/count,u=e.x+t*(p.bx-e.x),v=e.z+t*(p.bz-e.z)
    if(world.blocked(u,v,.31))return 'building'
    if(fences.some(r=>nearSegment(u,v,r.ax,r.az,r.bx,r.bz)<.33**2))return 'fence'
    if(fixtures.some(r=>Math.hypot(r.x-u,r.z-v)<r.r+.27))return 'post'
    const y=groundAt(B,u,v)
    if(Math.abs(y-prev)>(i?.145:.34))return 'rise'
    prev=y
    probes++
  }
  meters+=run
}

for(const [key,text] of Object.entries(data)){
  const page=Buffer.from(text,'base64')
  assert(page.length%6===0)
  for(let i=0;i<page.length;i+=6){
    const index=page.readUInt16LE(i)
    const reason=test(key,index,page.readUInt32LE(i+2))
    if(reason){
      const id=state.get(key).b[index][0]
      if(omit)console.log(JSON.stringify([id,reason]))
      else console.error(id,reason)
      reasons[reason]=(reasons[reason]||0)+1
    }
    if(ids.size%157===0)state=district()
  }
}
console.error({homes:ids.size,meters:Math.round(meters),flights,probes,reasons})
if(!omit){
  assert(ids.size>500)
  assert.deepEqual(reasons,{})
}
