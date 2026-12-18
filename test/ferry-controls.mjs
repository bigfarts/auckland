import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {FerrySchedule} from '../src/auckland/ferry-schedule.js'
import {FerryService} from '../src/auckland/ferry-service.js'
import {FerryRide,portName} from '../src/auckland/ferry-ride.js'
import {ferryNetwork} from '../src/auckland/ferry-map.js'
import {serviceTime} from '../src/auckland/service-clock.js'
import {cityInstant} from '../src/auckland/celestial.js'
import {home,toVilla,toRegion} from '../src/auckland/archive.js'
import {shorePoint} from '../src/auckland/ferry-slips.js'

const text=readFileSync(new URL('../Auckland-data/ferries.js',import.meta.url),'utf8')
const data=JSON.parse(gunzipSync(Buffer.from(text.split('"')[3],'base64')))
const timetable=await new FerrySchedule(data).ready
const sim=await new FerryService(timetable).ready
const weather={epochMs:{value:0},clockRevision:{value:0},timeRate:{value:0}}
const climate={set({date,hours}){
  weather.epochMs.value=cityInstant(date,hours*60)
  weather.clockRevision.value++
}}
const ride=new FerryRide({view:{weather,climate},marina:{ferries:sim}},()=>true,()=>{},'still',true)
const {places,paths}=ferryNetwork(sim)
assert.ok(places.length>=2&&paths.length>0)
const p={}
let yaw=0
function put({x,z,y}){
  const [u,v]=toVilla(x,z)
  Object.assign(p,{x:u,z:v,y:y-home.alt+1.67})
}
function step(){
  const q=ride.update(p,yaw,false)
  if(q){
    assert.ok([q.x,q.z,q.y,q.yaw].every(Number.isFinite))
    yaw=q.yaw
    p.x=q.x;p.y=q.y;p.z=q.z
  }
  return q
}
function press(kind){
  assert.equal(ride.action?.kind,kind,JSON.stringify(ride.action))
  assert.ok(ride.press())
  assert.ok(!ride.press(),'only consume once until next frame')
  return step()
}
const visited=new Set(),seen=new Set(),day=86400000
let direct=0,through=0,midnight=0
for(const stamp of [Date.UTC(2027,1,15),Date.UTC(2026,11,31),Date.UTC(2027,1,13),Date.UTC(2027,1,14)]){
  timetable.set(stamp,0)
  for(const entry of timetable.sailings){
    const path=sim.path(entry)
    if(!path||!entry.pickup||entry.departure<6||entry.departure>=86400)continue
    const key=[entry.route,entry.from.code,entry.to.code,entry.fromSlot,entry.toSlot,entry.dropOff,entry.arrival>=86400].join(' ')
    if(seen.has(key))continue
    seen.add(key)
    ride.reset()
    const start=shorePoint(path.from)
    put(start)
    serviceTime(climate,stamp+Math.max(entry.start+1,entry.departure-5)*1000)
    step()
    const tag=key+' '+new Date(stamp).toISOString().slice(0,10)+' '+entry.departure
    assert.equal(ride.action?.kind,'board',tag+' pier '+JSON.stringify(ride.action))
    const boarded=press('board')
    assert.ok(boarded?.transfer&&ride.aboard,tag+' board')
    const passage=(entry.departure+entry.arrival)/2
    serviceTime(climate,stamp+passage*1000)
    step()
    assert.ok(ride.aboard,tag+' stay on deck')
    assert.ok(!sim.blocked(...toRegion(p.x,p.z)),tag+' clear standing room')
    const info=sim.context(...toRegion(p.x,p.z))
    const target=info.skipTo??info.to
    if(!entry.dropOff){
      assert.notEqual(target.id,entry.to.id,tag+' pickup-only call')
      through++
    }else direct++
    const arrival=info.skipArrival??info.arrival
    assert.ok(ride.action?.title.includes(portName(target)),tag+' destination')
    press('skip')
    assert.equal(ride.action?.kind,'leave',tag+' arrive at '+target.code)
    const exit=press('leave')
    assert.ok(exit?.transfer&&!ride.aboard,tag+' disembark')
    const [x,z]=toRegion(p.x,p.z)
    assert.ok(sim.gates.some(g=>g.stop.id===target.id&&Math.hypot(g.x-x,g.z-z)<7),tag+' correct wharf')
    if(entry.arrival>=86400){
      midnight++
      assert.equal(ride.clock.day,stamp+day)
    }
    assert.ok(Math.abs((ride.clock.seconds-arrival-1+129600)%86400-43200)<.08,tag+' time')
    visited.add(target.id)
  }
}
// A high bridge above a berth cannot trigger the boarding control.
ride.reset()
const start=shorePoint(sim.gates.find(g=>g.stop.code==='9702'))
serviceTime(climate,Date.UTC(2027,1,15,13,28))
put({...start,y:23})
step()
assert.ok(!ride.action&&!ride.aboard)
put(start)
step()
const transfer=press('board')
assert.ok(transfer?.transfer&&ride.aboard)
ride.update(p,yaw,true)
assert.ok(!ride.aboard&&!ride.action,'detach in flight')
assert.ok(direct>=2)
console.log(places.length,'map gates,',visited.size,'destinations,',direct,'direct legs,',through,'through trips,',midnight,'midnight crossings')
