// Exercise the same gate, boarding, carrying and disembarkation methods
// used during a normal trip or a seek. No renderer or synthetic paths.
import {shorePoint} from '../src/auckland/ferry-slips.js'
import {ferryPoint,ferryLocal,passengerDecks,ferries,ferryBlocked,scheduled} from '../src/auckland/quay-ferries.js'
import {deckIndex,decodeDeck} from '../src/auckland/quay-access.js'
import {queensFloat,railGuard} from '../src/auckland/quay-queen-levels.js'
import {landingDecks,landingBlocked,landingLevel} from '../src/auckland/ferry-landing.js'
import {pierBlocked} from '../src/auckland/quay-pier-access.js'
import {blockedCourt,court} from '../src/auckland/architecture-signature.js'
import {clearMoorings} from '../src/auckland/ferry-clearance.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {FerrySchedule} from '../src/auckland/ferry-schedule.js'
import {FerryService} from '../src/auckland/ferry-service.js'

function read(name){
  const text=readFileSync(new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8')
  return JSON.parse(gunzipSync(Buffer.from(text.split('"')[3],'base64')))
}
const schedule=await new FerrySchedule(read('ferries')).ready
const sim=await new FerryService(schedule).ready
assert.ok(sim?.loaded)

const docks=read('docks'),decks=docks.decks.map(decodeDeck)
decks.push(...passengerDecks().filter(d=>!scheduled(ferries[d.voyage])),...landingDecks(decks))
const pier=deckIndex(decks)
const rails=railGuard(decks.find(d=>d.id===queensFloat).edges)
const floor=(x,z)=>sim.floor(x,z)??landingLevel(x,z)??court(x,z)??pier(x,z)
const blocked=(x,z)=>sim.blocked(x,z)||rails(x,z)||landingBlocked(x,z)||
  blockedCourt(x,z)||pierBlocked(x,z)||ferryBlocked(x,z,true)
const near=(x,y)=>Math.abs(x-y)<1e-5
const dates=new Map(),skips=new Map(),checked=new Set()
let samples=0,midnight=false
for(let d=schedule.first;d<=schedule.last;d+=86400000){
  schedule.set(d,0)
  for(const leg of schedule.sailings){
    if(leg.vehicle||leg.departure<0||!sim.path(leg))continue
    const key=[leg.route,leg.trackId,leg.fromSlot,leg.toSlot,leg.pickup,leg.dropOff].join('/')
    if(!dates.has(key))dates.set(key,[d,leg])
    if(!leg.dropOff)skips.set(leg.route,[d,leg])
    if(leg.arrival>86400&&!midnight)midnight=[d,leg]
  }
}
function cross(b,boarding){
  const {model:f,gate:g}=b
  if(checked.has(g))return
  checked.add(g)
  const span=f.w+f.gap+(g.landing??1.224)
  const n=Math.ceil(span/.058)
  let previous
  for(let i=0;i<=n;i++){
    const u=f.side*span*(boarding?1-i/n:i/n)
    const [x,z]=ferryPoint(f,u,f.gate)
    const y=floor(x,z)
    const at=' at '+[g.stop.code,g.slot,x,z]
    assert.ok(Number.isFinite(y),'Missing plate'+at)
    assert.ok(!blocked(x,z),'Blocked plate'+at)
    assert.ok(previous==null||Math.abs(y-previous)<.19,'Plate step'+at)
    previous=y
    samples++
  }
}
function ride(day,leg){
  sim.reset()
  const route=sim.path(leg),p=shorePoint(route.from)
  sim.tick(day,leg.departure-4,p.x,p.z)
  const boat=sim.active.find(b=>b.legId===leg.legId)
  assert.ok(boat?.berthed)
  const c=sim.context(p.x,p.z)
  if(!leg.pickup){
    assert.notEqual(c?.legId,leg.legId)
    return
  }
  assert.ok(c?.canBoard&&c.legId===leg.legId,'Boarding '+leg.from.code+'/'+leg.fromSlot)
  cross(boat,true)
  let q=sim.toggle(p.x,p.z)
  assert.ok(q?.aboard)
  assert.equal(sim.rider,boat.id)
  for(const when of [leg.departure+1,(leg.departure+leg.arrival)*.5,leg.arrival+1]){
    const old=q
    sim.tick(day,when,old.x,old.z)
    q=sim.carry(old.x,old.z)
    const current=sim.active.find(b=>b.id===leg.id)
    assert.ok(q&&current)
    const f=current.model
    const [u,d]=ferryLocal(f,q.x,q.z)
    assert.ok(near(u,0)&&near(d,f.gate)&&near(q.y,f.y))
    assert.equal(blocked(q.x,q.z),false)
    assert.ok(sim.label(q.x,q.z)?.includes(leg.route))
    if(!current.berthed){
      assert.equal(sim.context(q.x,q.z)?.canLeave,false)
      assert.equal(sim.toggle(q.x,q.z),null)
      assert.equal(sim.blocked(...ferryPoint(f,f.w-.12,f.gate)),true)
      assert.equal(sim.blocked(...ferryPoint(f,f.aisle,(f.aft+f.fore)*.5)),true)
    }else if(leg.dropOff)cross(current,false)
  }
  assert.equal(sim.context(q.x,q.z)?.canLeave,leg.dropOff)
  const leave=sim.toggle(q.x,q.z)
  if(!leg.dropOff)return assert.equal(leave,null)
  const shore=shorePoint(route.to)
  assert.ok(leave&&!leave.aboard&&near(leave.x,shore.x)&&near(leave.z,shore.z))
  assert.equal(sim.rider,null)
}
for(const [,args] of dates)ride(...args)
if(midnight)ride(...midnight)

// A pickup-only intermediate stop cannot become the advertised
// destination or offer an exit at either end of the layover.
for(const [, [day,leg]] of skips){
  const gate=sim.path(leg).from,p=shorePoint(gate)
  sim.detach()
  sim.tick(day,leg.start-1,p.x,p.z)
  const wait=sim.context(p.x,p.z)
  assert.equal(wait?.legId,leg.legId)
  assert.ok(wait.skipTo&&wait.skipTo!==leg.to)
  assert.ok(wait.skipScheduledArrival>=wait.skipArrival)
  for(const jump of [false,true]){
    sim.tick(day,leg.departure-4,p.x,p.z)
    let q=sim.toggle(p.x,p.z)
    for(const t of jump?[]:[leg.arrival+1,leg.end+1]){
      sim.tick(day,t,q.x,q.z)
      q=sim.carry(q.x,q.z)
      const at=sim.context(q.x,q.z)
      assert.equal(at.canLeave,false)
      assert.equal(at.skipTo.id,wait.skipTo.id)
    }
    sim.tick(day,wait.skipArrival+1,q.x,q.z)
    q=sim.carry(q.x,q.z)
    assert.equal(sim.context(q.x,q.z).gate.stop.id,wait.skipTo.id)
    assert.equal(sim.toggle(q.x,q.z).aboard,false)
  }
}

const cleared=clearMoorings(docks.boats,sim.paths.values())
if(sim.gates.some(g=>g.stop.code==='9810'))
  assert.ok(!cleared.some(v=>v[0]===-92236&&v[1]===-52581))
assert.ok(cleared.length>docks.boats.length*.98)
assert.equal(sim.tracks.length,schedule.paths.filter(q=>!q.vehicle).length)
console.log('Ferry rides.',dates.size,'distinct trips,',checked.size,'gates,',samples,
  'walking samples,',skips.size,'through services,',docks.boats.length-cleared.length,'clearances.')
