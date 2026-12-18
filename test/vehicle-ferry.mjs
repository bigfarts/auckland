// Board the vehicle ferry by the public lane on its bow ramp. Walk
// both stair flights in both directions, then repeat each GTFS crossing
// on the shared map using the boarding shortcut and a time jump.
import {landingLevel,landingBlocked,landingDecks} from '../src/auckland/ferry-landing.js'
import {deckIndex,decodeDeck} from '../src/auckland/quay-access.js'
import {shorePoint} from '../src/auckland/ferry-slips.js'
import {ferryPoint,ferryLocal} from '../src/auckland/quay-ferries.js'
import {seaway,overlook,saloon,observation} from '../src/auckland/ferry-seaway.js'
import {garage} from '../src/auckland/seaway-access.js'
import {ferryNetwork} from '../src/auckland/ferry-map.js'
import {District} from '../src/auckland/batch.js'
import {lowerDeck,bowRamp,blockedGate,seawayProxy,rampAngle} from '../src/auckland/seaway-hull.js'
import {upperWorks} from '../src/auckland/seaway-house.js'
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
const sim=await new FerryService(schedule,undefined,{vehicles:true}).ready
assert.ok(sim?.loaded)
assert.equal(sim.tracks.length,schedule.paths.length)
const map=ferryNetwork(sim),shared=map.places.filter(p=>p.pier.code==='9793')
assert.equal(map.places.length,schedule.stops.length+1)
assert.equal(map.paths.filter(p=>p.vehicle).length,2)
assert.equal(shared.length,2)
assert.notEqual(shared[0].name,shared[1].name)
for(const p of shared){
  const g=sim.nearest(p.x,p.z)
  assert.equal(g.slot,p.vehicle?2:0)
  assert.equal(p.sub.includes('Pine Harbour'),!p.vehicle)
  assert.equal(p.sub.includes('Hamer Street'),p.vehicle)
  assert.equal(p.sub.includes('Half Moon Bay'),p.vehicle)
}

// A detached, pitched ramp and the near, mid and far hulls each have
// separate batches. Exercise the same builders as the WebGL display.
for(const [level,build] of [[0,lowerDeck],[1,lowerDeck],[0,upperWorks],[1,upperWorks],
  [0,b=>bowRamp(b,true)],[1,b=>bowRamp(b,false)],[1,blockedGate],[1,seawayProxy]]){
  const b=new District(null,0,0,0,level,1)
  build(b)
  const {parts}=b.finish()
  assert.ok(parts.length>0)
  for(const {p,n,u,i} of parts){
    assert.ok(p.every(Number.isFinite)&&n.every(Number.isFinite)&&u.every(Number.isFinite))
    assert.ok(i.every(j=>j<p.length/3))
  }
}

const decks=read('docks').decks.map(decodeDeck)
decks.push(...landingDecks(decks))
const pier=deckIndex(decks)
const floor=(x,z)=>sim.floor(x,z)??landingLevel(x,z)??pier(x,z)
const near=(u,v)=>Math.abs(u-v)<.0001
const trials=new Map()
for(let day=schedule.first;day<=schedule.last;day+=86400000){
  schedule.set(day,0)
  for(const leg of schedule.sailings)if(leg.vehicle&&!trials.has(leg.trackId))
    trials.set(leg.trackId,{day,leg})
}
assert.equal(trials.size,4)
const firstFlight=[[4.18,34.764],[5.773,34.764],[5.773,4.14]]
const upper=[[-2.682,4.14],[-2.682,1.305],[-5.861,1.305],[-5.861,7.34],[overlook.u,overlook.d]]
const lounge=[[-.131,4.14],[-.131,6.894],[-2.69,6.894],[-2.69,22.061]]
let samples=0,step=0
function walk(b,points){
  let last
  for(let i=1;i<points.length;i++){
    const [a,c]=points[i-1],[x,z]=points[i],n=Math.ceil(Math.hypot(x-a,z-c)/.077)
    for(let j=0;j<=n;j++){
      const u=a+(x-a)*j/n,d=c+(z-c)*j/n
      const [p,q]=ferryPoint(b.model,u,d),y=floor(p,q)
      const at=[b.gate.stop.code,p,q,u,d,sim.deck].join(' ')
      assert.ok(Number.isFinite(y),'Missing floor '+at)
      assert.ok(!sim.blocked(p,q)&&!landingBlocked(p,q),'Blocked '+at)
      if(last!=null){
        step=Math.max(step,Math.abs(last-y))
        assert.ok(step<.167,'Step '+at)
      }
      sim.tick(sim.day,sim.second,p,q)
      sim.carry(p,q)
      last=y
      samples++
    }
  }
  return last
}

for(const {day,leg} of trials.values()){
  const route=sim.path(leg),gate=route.from,at=shorePoint(gate)
  assert.ok(gate.vehicle&&route.to.vehicle)
  sim.detach()
  sim.tick(day,leg.departure-8,at.x,at.z)
  const start=sim.active.find(b=>b.legId===leg.legId)
  assert.ok(start?.berthed&&start.gate===gate)
  const marker=map.places.find(p=>p.pier.code===gate.stop.code&&p.vehicle)
  assert.ok(near(marker.x,at.x)&&near(marker.z,at.z))
  assert.ok(near(rampAngle(start),Math.atan2(gate.y+.021-seaway.y,gate.gap+.327)))
  assert.equal(sim.context(at.x,at.z).canBoard,true)
  for(const p of garage)
    assert.ok(sim.blocked(...ferryPoint(start.model,p.u,p.d)))
  const approach=[[4.18,seaway.l+gate.gap+1.224],...firstFlight]
  for(const [target,h] of [[upper,observation],[lounge,saloon]]){
    const path=[...approach,...target]
    assert.ok(near(walk(start,path),start.model.y+h))
    assert.equal(sim.rider,leg.id)
    walk(start,path.reverse())
    assert.equal(sim.rider,null)
  }
  let p=sim.toggle(at.x,at.z)
  assert.ok(p?.aboard&&sim.deck===2)
  for(const second of [leg.departure+6,(leg.departure+leg.arrival)*.5,leg.arrival+1]){
    sim.tick(day,second,p.x,p.z)
    p=sim.carry(p.x,p.z)
    const ship=sim.active.find(b=>b.id===leg.id)
    const [u,d]=ferryLocal(ship.model,p.x,p.z)
    assert.ok(near(u,overlook.u)&&near(d,overlook.d))
    assert.ok(near(p.y,ship.model.y+observation))
    assert.equal(sim.blocked(p.x,p.z),false)
    if(!ship.berthed)assert.equal(sim.toggle(p.x,p.z),null)
  }
  const off=sim.toggle(p.x,p.z)
  assert.equal(off.aboard,false)
  assert.ok(near(floor(off.x,off.z),off.y))
  assert.ok(!landingBlocked(off.x,off.z))
}
console.log('Drive-on ferries.',trials.size,'journeys,',samples,'walking samples,',
  garage.length,'vehicles,',Math.ceil(step*100),'cm maximum step.')
