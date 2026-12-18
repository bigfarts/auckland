// The door, raised threshold and mask must come from the same fitted wall.
// Add --all to include every mapped apartment block.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {lobbyCandidate,lobbyLinks} from '../src/auckland/streetscape-attached.js'
import {attachedCandidate,attachedPlan} from '../src/auckland/architecture-attached.js'
import {lobbyEntries} from '../src/auckland/architecture-lobby-entry.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'

const {world,area,get,keys}=district()
const sample=[[3687307,-5785.1,6107.35],[-1002166259,-8176.75,-6919.175],
  [3919980,1516.35,-196.85],[3922341,625.6,-355.45],[-682574975,706.8,-443.9]]
const full=process.argv.includes('--all')
const seen=new Set(),affected=new Set()
const stats={candidates:0,lobbies:0,connected:0,walk:0,maskOnly:0}
function scan(m,expected=false){
  if(!m||seen.has(m.id))return
  seen.add(m.id)
  if(!expected&&!lobbyCandidate(m.r))return
  if(attachedCandidate(m.r)&&attachedPlan(world,m))return
  stats.candidates++
  const doors=lobbyEntries(world,m)
  if(expected)assert.equal(doors.length,1,'missing lobby '+m.id)
  if(!doors.length)return
  assert.equal(doors.length,1)
  const [d]=doors
  const [p]=lobbyLinks(world,m)
  assert(p&&p.lobby&&p.lobby.m===m&&p.row===m.id&&!p.drive)
  assert(Math.hypot(p.ax-d.x,p.az-d.z)<.0001)
  assert(Number.isFinite(d.grade)&&p.half>=.333)
  assert((p.bx-p.ax)*d.nx+(p.bz-p.az)*d.nz>.163)
  stats.lobbies++
  if(p.maskOnly)stats.maskOnly++
  else{
    assert(!trunkInPath(p.ax,p.az,p.bx,p.bz,p.half,world))
    if(p.way)stats.connected++
    if(p.walk)stats.walk++
  }
  for(const [x,z] of [[d.x,d.z],[d.x-d.nx*3,d.z-d.nz*3],[p.bx,p.bz]]){
    const b=new District(world,x-24,z-24,48,1,1)
    const q=accessPaths(b,2).find(q=>q.row===m.id&&q.lobby)
    assert(q,'missing in detail mask '+m.id)
    assert(Math.hypot(q.ax-p.ax,q.az-p.az,q.bx-p.bx,q.bz-p.bz)<.0001)
    for(const a of [-9,9])for(const c of [-9,9])
      affected.add(Math.floor((x+a)/1200)+'_'+Math.floor((z+c)/1200))
  }
}
for(const [id,x,z] of sample){
  area(x,z,310)
  const m=[...world.houses(x,z,102)].find(m=>m.id===id)
  assert(m,'missing sample '+id)
  scan(m,true)
}
if(full)for(const key of keys){
  const s=get(key)
  if(!s.b.some(lobbyCandidate))continue
  area(s.x+600,s.z+600,834)
  for(const m of world.houses(s.x+600,s.z+600,600))scan(m)
}
const output=process.argv.find(v=>v.startsWith('--keys='))
if(output)writeFileSync(output.slice(7),[...affected].sort().join('\n')+'\n')
console.log({...stats,sheets:affected.size})
assert(stats.connected>=sample.length)
