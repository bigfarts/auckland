// Check the entire previous parking path, kerb and the remaining walk.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {nearSegment} from '../src/auckland/world.js'
import {crossingObservation,crossingStamp,reading} from '../src/auckland/streetscape-vehicle-survey.js'
import {accessPaths,frontagePlan} from '../src/auckland/streetscape-access.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {kerbOutline} from '../src/auckland/streetscape-curbs.js'
import {roadLayers} from '../src/auckland/paving.js'
import gardens from '../src/auckland/streetscape-side-gardens.js'

const {world,get}=district()
const sheets=new Map(),stats={sides:0,twoStorey:0,fences:0,kerbs:0}
for(const [id,[stamp,key]]of gardens){
  if(!sheets.has(key))sheets.set(key,new Map())
  sheets.get(key).set(id,[stamp,key])
}
function fences(p){
  const b=new District(world,p.bx-16,p.bz-16,32,0,1)
  return boundaryRuns(b,5)
}
function frames(s,ids){
  world.tiles.clear()
  world.tiles.set(s.i+'_'+s.j,s)
  const b=new District(world,s.x,s.z,1200,0,1),rows=new Map()
  for(const m of world.houses(b.cx,b.cz,600))if(ids.has(m.id)){
    const q=frontagePlan(b,m)
    assert(q?.foot&&!q.foot.joined&&!q.observed&&!q.f.garage&&!q.shared,m.id)
    rows.set(m.id,{q,crossed:q.drive&&cut(q.drive,fences(q.drive),.36)})
  }
  assert.equal(rows.size,ids.size)
  return rows
}
function cut(p,lines,radius){
  const {ax,az,bx,bz}=p
  const n=Math.ceil(Math.hypot(ax-bx,az-bz)/.18)
  for(let i=0;i<=n;i++){
    const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n
    if(lines.some(e=>nearSegment(x,z,e.ax,e.az,e.bx,e.bz)<radius*radius))return true
  }
  return false
}
function check({q:a,crossed},{q},stamp){
  const {drive:p}=a
  assert(p.side&&!p.joined&&!p.observed&&!p.pad)
  assert.equal(crossingStamp(a),stamp)
  assert.equal(reading(crossingObservation(a)).kind,'grass')
  assert.equal(crossingObservation({...a,drive:{...p,t:p.t+.17}}),undefined)
  assert(!q.drive&&!q.paths.some(u=>u.drive))
  assert.deepEqual(q.f.door,a.f.door)
  assert.deepEqual(q.foot,a.foot)
  const b=new District(world,p.bx-16,p.bz-16,32,0,1)
  const paths=accessPaths(b,4)
  assert(paths.includes(q.foot))
  const lines=boundaryRuns(b,5)
  assert(!cut(q.foot,lines,.36),'blocked pedestrian path')
  if(!crossed&&cut(p,lines,.36))stats.fences++
  const {kerbs}=roadLayers(b,3)
  const events=kerbs.flatMap(({x,z,rings})=>rings.flatMap((path,j)=>
    kerbOutline(b,x,z,path,!!j,[p],[]).events))
  if(events.length)stats.kerbs++
  if(q.m.r[7]===2)stats.twoStorey++
  stats.sides++
}
for(const [key,items]of sheets){
  const s=get(key)
  for(const id of items.keys())gardens.delete(id)
  const before=frames(s,items)
  for(const [id,row]of items)gardens.set(id,row)
  const now=frames({...s,houses:undefined,houseMasks:undefined,lots:undefined},items)
  for(const [id,[stamp]]of items){
    try{check(before.get(id),now.get(id),stamp)}
    catch(e){throw Error('House '+id+' on '+key,{cause:e})}
  }
}
console.log(stats)
assert.equal(stats.sides,gardens.size)
assert(stats.kerbs===stats.sides&&stats.fences>32&&stats.twoStorey>5)
