// Run from the application directory with node test/ferry-schedule.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {FerrySchedule} from '../src/auckland/ferry-schedule.js'

const source=readFileSync(new URL('../Auckland-data/ferries.js',import.meta.url),'utf8')
assert.ok(source.startsWith('globalThis.loadAuckland("ferries","'))
const data=JSON.parse(gunzipSync(Buffer.from(source.split('"')[3],'base64')))
const schedule=await new FerrySchedule(data).ready
const {routes,stops,paths,first,last}=schedule
const day=86400000,noon=43200,date=Date.UTC(2027,1,15),second=13*3600+28*60

assert.equal(first,Date.UTC(2026,11,10))
assert.equal(last,Date.UTC(2027,2,28))
assert.equal(data.days.length,109)
assert.equal(data.calendars.length,50)
assert.equal(data.runs.length,805)
assert.equal(stops.length,29)
assert.equal(paths.length,51)
assert.equal(routes.length,45)
assert.equal(new Set(routes.map(r=>r.route)).size,18)
assert.equal(new Set(routes.map(r=>r.shapeId)).size,routes.length)
assert.equal(schedule.stop(9670).name,'Devonport Ferry Terminal')
for(const stop of stops){
  assert.equal(schedule.stop(stop.id),stop)
  assert.equal(schedule.stop(stop.code),stop)
  assert.ok(Number.isFinite(stop.x+stop.z))
}
for(const r of routes){
  assert.ok(r.name&&r.agency)
  assert.equal(r.vehicle,['KPHM','KPHS'].includes(r.route))
  assert.equal(r.stops.length,r.legs.length+1)
  for(const [j,p] of r.legs.entries()){
    assert.equal(p.from,r.stops[j])
    assert.equal(p.to,r.stops[j+1])
    assert.equal(p.route,r.route)
    assert.equal(p.track,paths[p.trackId].track)
    assert.deepEqual(p.track[0],[p.from.x,p.from.z])
    assert.deepEqual(p.track.at(-1),[p.to.x,p.to.z])
  }
  assert.deepEqual(r.track,r.legs.flatMap((p,i)=>p.track.slice(i?1:0)))
}

// The scheduled arrival at Pier 2 turns into the next departure with
// no disappearance or duplicate vessel at the instant of transition.
const active=schedule.set(date,second)
assert.equal(active.length,14)
assert.equal(active.filter(l=>!l.vehicle).length,13)
const inbound=active.find(l=>l.to.code==='9702')
assert.equal(inbound.route,'DEV')
assert.equal(inbound.arrival,48720)
const next=schedule.departures('9702',second)
assert.deepEqual(next.map(l=>l.scheduledDeparture),[49200,50400,51600])
assert.deepEqual(schedule.departures(inbound.to.id),next)
assert.deepEqual(schedule.departures('missing'),[])
assert.deepEqual(schedule.departures('9702',second,0),[])
assert.equal(next[0].id,inbound.id)
assert.equal(next[0].to.code,'9670')
assert.equal(next[0].legId,inbound.nextLeg)
assert.equal(schedule.set(date,inbound.end-.001).find(l=>l.id===inbound.id),inbound)
assert.equal(schedule.set(date,inbound.end).find(l=>l.id===inbound.id),next[0])

// Christmas Day exceptions, New Year's Eve trips beyond 24:00 and
// regular next-day results must use the actual GTFS calendar.
schedule.set(Date.UTC(2026,11,25),0)
assert.equal(schedule.departures(9702,0,100).filter(l=>l.scheduledDeparture<86400).length,16)
const eve=Date.UTC(2026,11,31)
schedule.set(eve,86399)
const [late,tomorrow]=schedule.departures('9702',86400,2)
assert.equal(late.scheduledDeparture,87300)
assert.equal(tomorrow.scheduledDeparture,112500)
const midnight=schedule.set(eve+day,901).find(l=>l.id===late.id)
assert.equal(midnight.legId,late.legId)
assert.equal(midnight.scheduledDeparture,900)
assert.equal(schedule.set(eve,87301).find(l=>l.id===late.id),midnight)
const crossing=schedule.set(date,86399).find(l=>l.route==='MTIA')
assert.equal(schedule.set(date+day,0).find(l=>l.id===crossing.id).legId,crossing.legId)
for(const d of [first-day,last+day,Date.UTC(2030,5,1)]){
  assert.deepEqual(schedule.set(d,noon),[])
  assert.deepEqual(schedule.departures('9702'),[])
}

// Reconcile every movement, leg, calendar and pickup with the public
// calls. Keep linked legs in a common absolute time frame across midnight.
const legs=new Map(),berths=new Map(),boards=new Set()
let linked=0,trips=0,expected=0
function occupy(stop,slot,start,end){
  assert.ok(slot===0||slot===1)
  const key=stop.code+'/'+slot
  if(!berths.has(key))berths.set(key,[])
  berths.get(key).push([start,end])
}
for(let d=first;d<=last;d+=day){
  schedule.set(d,0)
  const base=d/1000
  for(const p of stops){
    const rows=schedule.departures(p.code,0,256)
    for(let i=0;i<rows.length;i++){
      const l=rows[i]
      assert.ok(l.pickup&&l.from===p)
      if(i)assert.ok(rows[i-1].scheduledDeparture<=l.scheduledDeparture)
      if(l.scheduledDeparture<86400)boards.add(l.legId)
    }
  }
  for(const l of schedule.sailings){
    const old=legs.get(l.legId)
    if(old){
      assert.equal(old.l.id,l.id)
      assert.equal(old.base+old.l.departure,base+l.departure)
      continue
    }
    assert.ok(Number.isSafeInteger(l.id)&&Number.isSafeInteger(l.legId))
    assert.ok(l.start<=l.departure&&l.departure<l.arrival&&l.arrival<=l.end)
    assert.ok(l.scheduledDeparture<=l.departure&&l.arrival<=l.scheduledArrival)
    occupy(l.from,l.fromSlot,base+l.start,base+l.departure)
    occupy(l.to,l.toSlot,base+l.arrival,base+l.end)
    legs.set(l.legId,{l,base})
  }
}
for(const rows of berths.values()){
  rows.sort((a,b)=>a[0]-b[0])
  for(let i=1;i<rows.length;i++)assert.ok(rows[i-1][1]<=rows[i][0],'Double-booked berth')
}
for(let i=0;i<data.days.length;i++){
  const d=first+i*day
  for(const index of data.calendars[data.days[i]]){
    const [route,calls]=data.runs[index]
    const trip=d/day*2048+index+1
    trips++
    for(let j=0;j+1<calls.length;j++){
      const {l,base}=legs.get(trip*8+j)
      expected++
      assert.equal(l.tripId,trip)
      assert.equal(l.trackId,routes[route].legs[j].trackId)
      assert.equal(l.route,routes[route].route)
      assert.equal(l.name,data.names[calls[j][2]])
      assert.equal(base+l.scheduledDeparture,d/1000+calls[j][1])
      assert.equal(base+l.scheduledArrival,d/1000+calls[j+1][0])
      assert.equal(l.pickup,calls[j][3]!==1)
      assert.equal(l.pickup,boards.has(l.legId))
      assert.equal(l.dropOff,calls[j+1][4]!==1)
      assert.equal(l.fromDropOff,calls[j][4]!==1)
      assert.equal(l.toPickup,calls[j+1][3]!==1)
      if(j)assert.equal(l.prevLeg,l.legId-1)
      if(!l.nextLeg)continue
      const {l:q,base:t}=legs.get(l.nextLeg)
      linked++
      assert.equal(l.id,q.id)
      assert.equal(l.to,q.from)
      assert.equal(l.toSlot,q.fromSlot)
      assert.equal(l.legId,q.prevLeg)
      assert.equal(l.end+base,q.start+t)
      assert.ok(q.departure+t-(l.arrival+base)>=25)
    }
  }
}
assert.equal(trips,44291)
assert.equal(expected,legs.size)
assert.equal(expected,50754)
console.log('Ferry calendar verified.',trips,'sailings,',legs.size,'legs,',linked,'connections,',boards.size,'boardable departures.')
