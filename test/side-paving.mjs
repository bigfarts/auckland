// Replay the original and observed materials in each real worker plan.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {crossingObservation,crossingStamp,reading} from '../src/auckland/streetscape-vehicle-survey.js'
import {finishFor,accessFinish} from '../src/auckland/access-surface.js'
import paving from '../src/auckland/streetscape-side-paving.js'
import gardens from '../src/auckland/streetscape-side-gardens.js'

const {world,get}=district()
const sheets=new Map()
const stats={observed:0,known:0,changed:0,grass:0,recoloured:0}
for(const [id,entry]of paving){
  const key=entry[1]
  assert(!gardens.has(id))
  if(!sheets.has(key))sheets.set(key,new Map())
  sheets.get(key).set(id,entry)
}

function drives(s,ids){
  world.tiles.clear()
  world.tiles.set(s.i+'_'+s.j,s)
  const b=new District(world,s.x,s.z,1200,0,1)
  const out=new Map()
  for(const m of world.houses(b.cx,b.cz,600))if(ids.has(m.id)){
    const q=frontagePlan(b,m)
    assert(q?.drive?.side&&!q.drive.joined&&q.foot&&q.paths.includes(q.drive),m.id)
    out.set(m.id,q)
  }
  assert.equal(out.size,ids.size)
  return out
}

function check(a,q,[stamp,,tone]){
  assert.equal(stamp,crossingStamp(a))
  assert.equal(stamp,crossingStamp(q))
  const prior=reading(crossingObservation(a))
  assert.equal(prior.kind,'pave')
  assert.equal(prior.tone,tone)
  assert.equal(crossingObservation({...a,rim:a.rim+.12}),undefined)
  assert.equal(crossingObservation({...a,drive:{...a.drive,side:false}}),undefined)
  assert.deepEqual(q.foot,a.foot)
  assert.deepEqual(q.drive,{...a.drive,fullPaving:true,driveTone:tone})
  const old=finishFor(a.drive),now=finishFor(q.drive)
  assert(!now.strips)
  assert.equal(now.kind,[old.kind,0,1,4][tone])
  // Check what actually reaches the ground atlas. An unpainted centre
  // would add another rectangle in green rather than concrete.
  const calls=[]
  accessFinish({
    save(){},restore(){},transform(){},
    fillRect(x,z,w,d){calls.push([this.fillStyle,w,d])}
  },q.drive,false)
  assert.equal(calls.length,1)
  const [[colour,width,depth]]=calls
  assert.equal(colour,'rgb(0,219,'+[8,18,28,38,48][now.kind]+')')
  assert.equal(width,2*q.drive.half)
  assert(depth>now.length)
  if(old.strips)stats.grass++
  if(old.kind!==now.kind)stats.recoloured++
  if(old.strips||now.kind!==old.kind)stats.changed++
  if(tone)stats.known++
  stats.observed++
}
for(const [key,items]of sheets){
  const s=get(key)
  for(const id of items.keys())paving.delete(id)
  const prev=drives(s,items)
  for(const [id,row]of items)paving.set(id,row)
  const now=drives({...s,houses:undefined,houseMasks:undefined,lots:undefined},items)
  for(const [id,entry]of items){
    try{check(prev.get(id),now.get(id),entry)}
    catch(e){throw Error('House '+id+' on '+key,{cause:e})}
  }
}
console.log(stats)
assert.equal(stats.observed,paving.size)
assert(stats.known>=100&&stats.changed>=100&&stats.grass>=50)
