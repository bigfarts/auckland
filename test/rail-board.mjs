// node test/rail-board.mjs
// Station queries must work from anywhere without moving active trains.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Scene} from '../vendor/three/three.module.js'
import {StationDisplays} from '../src/auckland/station-displays.js'
import {entranceScreens} from '../src/auckland/station-entry-displays.js'
import {stations} from '../src/auckland/station-index.js'
import {Trains} from '../src/auckland/train-runtime.js'
import {toVilla} from '../src/auckland/archive.js'

const file=readFileSync(new URL('../Auckland-data/rail.js',import.meta.url),'utf8')
const data=JSON.parse(gunzipSync(Buffer.from(file.split('"')[3],'base64')))
const monday=Date.UTC(2027,1,15),day=86400000,nzdt=13*3600000,time=48465
const weather={epochMs:{value:monday+time*1000-nzdt},clockRevision:{value:0},timeRate:{value:0}}
const stationBoards={active:new Set(),update(x,z,t){
  assert.equal(this.tick,null,'Day and revision changes invalidate the five-second display cache')
  this.tick=Math.floor(t/5)
}}
let reads=0
const stream={view:{weather,invalidate(){},camera:{position:{}}},stationBoards,quality:1,
  archive:{async index(key){reads++;assert.equal(key,'rail');return data}}}
globalThis.matchMedia=()=>({matches:false})
const trains=new Trains(stream,new URLSearchParams('trains=still'))
const set=(date,t)=>{
  weather.epochMs.value=date+t*1000-nzdt
  weather.clockRevision.value++
}
const before={...trains.clock}
assert.equal(reads,0)
assert.deepEqual(trains.departures('New Lynn'),[])
assert.equal(reads,0,'Background reads should not fetch the archive')
const [lynn,code,full]=await Promise.all([
  trains.board('New Lynn Train Station',1),trains.board(9314),trains.board('9314-15d82116')
])
assert.equal(reads,1)
assert.deepEqual({...trains.clock},before,'Querying must not advance the passenger clock')
assert.deepEqual(code,lynn)
assert.deepEqual(full,lynn)
assert.equal(lynn.length,3)
const table=trains.table
const row=lynn[0],trip=table.services[row.id]
assert.equal(row.line,'E-W')
assert.equal(row.destination,'Manukau')
assert.equal(row.scheduled,'13:28')
assert.equal(row.departure,15)
assert.ok(row.eta<0)
assert.equal(row.dateUTC,monday)
assert.equal(row.serviceDateUTC,monday)
assert.equal(row.scheduledSeconds,48480)
assert.equal(row.calls[row.call].station,'New Lynn')
assert.equal(row.calls[row.call+1].station,'Avondale')
assert.equal(row.calls[row.call+1].scheduled,'13:32')
assert.ok(row.calls.every(q=>q.mapped&&Number.isFinite(q.x+q.z)))
assert.equal(row.calls.at(-1).pickup,false)
assert.ok(row.published&&row.pickup)
assert.equal(trip.route.calls[row.call],row.code)
assert.deepEqual(await trains.board('Unknown'),[])
assert.deepEqual(await trains.board('New Lynn',4),[])
assert.deepEqual(await trains.board('New Lynn',null,0),[])
assert.deepEqual(await trains.board('Waitemata'),await trains.board('Waitematā'))
assert.equal(trains.fleet,undefined)
assert.equal(trains.wake,undefined)

// A local station's board is refreshed even if a scrub only changes the
// day and puts the camera in the same five-second slot as before.
const [x,z]=toVilla(-17000,-30000)
Object.assign(stream.view.camera.position,{x,z,y:42})
assert.equal(table.nearby(-17000,-30000,trains.radius+106),false)
stationBoards.active.add(1)
trains.frame(0,false)
set(monday+day,time)
trains.frame(0,false)
assert.equal(table.stamp,monday+day)
assert.equal(stationBoards.tick,Math.floor(time/5))
stationBoards.active.clear()
const visible=table.visible.slice(),state=visible.map(({id,s,seconds})=>[id,s,seconds])
const active=table.active,index=table.byStop
const saturday=monday+5*day
set(saturday,7*3600)
trains.frame(0,false)
assert.equal(table.stamp,monday+day,'Physical simulation may sleep outside the rail radius')
const strand=(await trains.board('The Strand'))[0]
assert.equal(strand.scheduled,'15:10')
assert.equal(strand.dateUTC,saturday)
assert.equal(strand.serviceDateUTC,saturday)
assert.equal(strand.departure,15*3600+600-7*3600)
assert.equal(trains.departures('The Strand')[0].scheduled,strand.scheduled)
const cached=table.pendingDay
assert.ok(cached)
const sat=await trains.board('Puhinui',null,20)
assert.ok(sat.every(q=>q.pickup))
assert.equal(table.pendingDay,cached)
assert.equal(table.stamp,monday+day)
assert.equal(table.now,time)
assert.equal(table.active,active)
assert.equal(table.byStop,index)
assert.deepEqual(table.visible.map(({id,s,seconds})=>[id,s,seconds]),state)
for(let j=0;j<visible.length;j++)assert.equal(table.visible[j],visible[j])
assert.equal(reads,1)
table.set(saturday,7*3600)
assert.equal(table.byStop,cached.byStop,'The next local simulation reuses the query index')
assert.equal(table.pendingDay,null)

// The GTFS exit outside Auckland remains an itinerary entry only. Never
// expose the interpolated survey crossing as a passenger stop or a time.
set(monday,7*3600)
const [out]=await trains.board('The Strand')
assert.equal(out.scheduled,'09:40')
assert.equal(out.direction,1)
assert.equal(out.destination,'Hamilton')
assert.deepEqual(out.calls.map(q=>q.code),['9241','9217','9235','9031','9022','9011'])
assert.deepEqual(out.calls.map(q=>q.scheduled),['09:40','10:10','10:47','11:36','12:02','12:10'])
assert.deepEqual(out.calls.map(q=>q.mapped),[true,true,true,false,false,false])
assert.deepEqual(out.calls.map(q=>q.pickup),[true,true,true,true,true,false])
assert.deepEqual(out.calls.map(q=>q.dropOff),[true,false,false,true,true,true])
assert.ok(out.calls.slice(3).every(q=>q.x===undefined&&q.z===undefined))
for(const [platform,permitted] of [[9233,false],[9216,false],[9217,true],[9235,true]]){
  const rows=await trains.board(platform,null,200)
  assert.equal(rows.some(r=>r.line==='HUIA'),permitted)
  assert.ok(rows.every(q=>q.pickup&&!q.terminus))
}
const inbound=table.departuresAt(monday,7*3600,'9233',null,200,true).find(q=>q.line==='HUIA')
assert.equal(inbound.pickup,false)
assert.equal(inbound.dropOff,true)
assert.equal(inbound.scheduled,'07:27')
const p=table.routes.find(r=>r.leave)
assert.ok(Math.abs(p.end-p.stops.at(-2)-4923)<1,'Southbound survey limit after Pukekohe')
assert.equal(p.calls.at(-2),'9235')

// Calls near midnight may be on yesterday's service or tomorrow's.
set(saturday,0)
const late=(await trains.board('Waitematā',null,50)).find(q=>q.serviceDateUTC===saturday-day)
assert.ok(late)
assert.equal(late.dateUTC,saturday)
assert.equal(late.calls[late.call].scheduledSeconds,late.scheduledSeconds)
assert.match(late.scheduled,/^00:[0-5][0-9]$/)
const morning=(await trains.board('The Strand'))[0]
assert.equal(morning.serviceDateUTC,saturday)
set(saturday-day,86385)
const tomorrow=(await trains.board('The Strand'))[0]
assert.equal(tomorrow.serviceDateUTC,saturday)
assert.equal(tomorrow.scheduledSeconds,morning.scheduledSeconds+86400)
assert.equal(tomorrow.scheduled,morning.scheduled)

// Any weekday fallback must be distinguished from a published date.
set(Date.UTC(2027,3,2),time)
assert.ok((await trains.board('New Lynn')).every(r=>!r.published))
assert.equal(reads,1)
assert.equal(trains.fleet,undefined)
assert.equal(trains.wake,undefined)

// Recheck every source trip and every operating station call, including
// repeated stops at the city loop and adjusted overnight paths.
let calls=0,pickupOnly=0,alightOnly=0
for(const service of table.services){
  const route=service.route
  const all=service.itinerary(table.labels,0).filter(q=>q.mapped)
  const first=route.enter?1:0
  assert.equal(all.length,route.calls.length-first-(route.leave?1:0))
  for(const [k,q] of all.entries()){
    const j=k+first
    assert.equal(q.code,route.calls[j])
    assert.equal(q.scheduledSeconds,service.times[j]+(service.adjust[j]||0))
    assert.equal(q.pickup,service.pickup[j])
    assert.equal(q.dropOff,service.dropOff[j])
    if(!q.dropOff)pickupOnly++
    if(!q.pickup&&j<route.calls.length-1)alightOnly++
    calls++
  }
}
assert.equal(pickupOnly,12)
assert.equal(alightOnly,12)
console.log(calls,'mapped timetable calls,',pickupOnly,'pickup-only,',alightOnly,'drop-off-only intermediate calls')
console.log('Remote station lookup, shared loading, date changes and Te Huia permissions passed')

// The live entry LCD combines upcoming public pickups on both platforms.
// Drury has two such displays, sharing one texture. Paerātā's western
// opening is closed, so the only active LCD faces the park and ride.
set(monday,time)
const scene=new Scene()
const oldDocument=globalThis.document
globalThis.document={createElement(tag){
  assert.equal(tag,'canvas')
  const labels=[]
  return {labels,getContext(){return {
    fillRect(){},fillText(value){labels.push(String(value))}
  }}}
}}
try{
  const boards=new StationDisplays({trains,view:{scene,weather}})
  for(const [station,mounts] of [['Drury',2],['Paerata',1]]){
    const s=stations.get(station)[0]
    const first=entranceScreens(s)[0]
    boards.update(first.x,first.z,time)
    const q=boards.active.get(station+'/0/null')
    assert(q&&q.mesh.parent===scene,'LCD missing on approach to '+station)
    assert.equal(q.mesh.geometry.index.count,mounts*6)
    assert.equal(q.map.image.width,864)
    assert.equal(q.map.image.height,486)
    const rows=trains.departures(station,null,3)
    assert.equal(rows.length,3)
    assert.deepEqual(new Set(rows.map(r=>r.platform)),new Set(['1','2']))
    for(const row of rows){
      assert(row.pickup&&!row.terminus)
      assert(q.map.image.labels.includes(row.platform))
      assert(q.map.image.labels.includes(row.destination))
    }
    const v=q.map.version
    boards.update(first.x,first.z,time+.01)
    assert.equal(q.map.version,v,'re-uploaded an unchanged board')
    boards.update(first.x,first.z,time+65)
    assert(q.map.version>v)
    boards.update(-30000,-30000,time+66)
    assert.equal(boards.active.size,0)
    assert.equal(scene.children.length,0)
  }
}finally{
  if(oldDocument===undefined)delete globalThis.document
  else globalThis.document=oldDocument
}
assert.equal(reads,1)
console.log('Public LCD mounts and GTFS rows passed on both Drury approaches and Paerātā')
