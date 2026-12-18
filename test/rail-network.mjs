// node test/rail-network.mjs
// Add --full to re-evaluate track reservations and sample every
// independent service calendar (including special and late trains).
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Timetable,unitLength} from '../src/auckland/train-schedule.js'
import {formation} from '../src/auckland/train-layout.js'
import {unitIDs} from '../src/auckland/train-labels.js'
import {doors,landing,matches,platformFace} from '../src/auckland/train-platform.js'
import {evaluate} from '../scripts/auckland/rail_clearance.mjs'

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
const payload=read('../Auckland-data/rail.js').match(/"rail","([^"]+)"/)
assert.ok(payload,'Portable rail schedule')
const data=JSON.parse(gunzipSync(Buffer.from(payload[1],'base64')))
const centres=JSON.parse(read('../scripts/auckland/station-centres.json'))
const table=new Timetable(data)
const monday=Date.UTC(2027,1,15)
const t=13*3600+27*60+45
const current=table.set(monday,t)

assert.equal(Object.keys(centres).length,98)
assert.equal(new Set(Object.values(centres).map(p=>p.name)).size,45)
assert.equal(table.services.length,1656)
assert.equal(unitIDs.length,95)
assert.equal(new Set(unitIDs).size,95)
assert.equal(unitLength,72.03)
assert.deepEqual(new Set(table.routes.map(r=>r.line)),new Set(['HUIA','S-C','E-W','O-W']))

const newLynn=current.find(s=>s.stop==='9314')
assert.equal(newLynn.route.destination,'Manukau')
assert.equal(newLynn.doors,1)
assert.equal(newLynn.side,-1)
assert.equal(newLynn.speed,0)
assert.equal(table.departures('New Lynn',1)[0].departure,15)
assert.equal(table.departures('New Lynn Train Station','1')[0].scheduled,'13:28')
assert.deepEqual(table.codes('Waitemata'),table.codes('Waitematā'))
assert.deepEqual(table.codes('Sturges Rd'),table.codes('Sturges Road'))
assert.deepEqual(table.codes('Mt Albert'),table.codes('Mount Albert'))
assert.deepEqual(table.departures('unmapped'),[])
assert.ok(table.nearby(newLynn.x,newLynn.z,1))
assert.equal(table.nearby(-12345,-45678,250),false)

const boarding=new Set()
let checks=0
for(const [code,p] of Object.entries(centres)){
  const face=platformFace(p.px,p.y+.75,p.pz)
  assert.ok(matches(table,face,code),'Boarding point '+code)
}
for(const route of table.routes){
  const cars=formation(route)
  assert.ok(Math.abs(cars.reduce((n,c)=>n+c.size,0)-route.length)<.00001)
  if(route.units)assert.equal(cars.length,3*route.units)
  else{
    assert.equal(cars[0].type,'diesel')
    assert.equal(cars[0].size,18.51)
    assert.ok(cars[0].axle>1.6)
    assert.equal(cars[1].type,route.direction?'driving':'cafe')
    assert.equal(cars.at(-1).type,route.direction?'cafe':'driving')
    assert.equal(cars.at(-1).sign,-1)
  }
  assert.ok(route.enter||route.low< -route.half)
  assert.ok(route.leave||route.high>route.end+route.half)
  for(let i=1;i<route.chain.length;i++)assert.ok(route.chain[i]>route.chain[i-1])
  for(let i=0;i<route.calls.length;i++){
    const stop=route.calls[i],s=route.stops[i],site=centres[stop],side=route.sides[i]
    if(!site){assert.equal(side,0);continue}
    boarding.add(stop)
    const p=route.point(s)
    assert.ok(Math.hypot(p.x-site.x,p.z-site.z)<.106,'Platform alignment '+stop)
    assert.ok(side*((site.px-site.x)*p.tz-(site.pz-site.z)*p.tx)>1.32,'Door side '+stop)
    for(const d of doors(cars)){
      assert.ok(Math.abs(d.offset)+.846<site.length*.5,'Platform length '+stop)
      const q=landing(table,{route,s,side,stop},d.offset)
      assert.ok(q,'Alighting '+stop+' at '+d.offset+' m')
      assert.ok(matches(table,platformFace(q.x,q.y,q.z),stop))
      checks++
    }
  }
}
assert.equal(boarding.size,Object.keys(centres).length)

for(const trip of table.services){
  for(let j=0;j<trip.duration.length;j++){
    const c=trip.curves[j],available=trip.duration[j],scale=c.duration/available
    assert.ok(available>0&&scale<=1.001)
    if(j>0||!trip.route.enter)assert.equal(c.velocity[0],0)
    if(j<trip.duration.length-1||!trip.route.leave)assert.equal(c.velocity.at(-1),0)
    for(const phase of [.007,.215,.51,.931,.999]){
      const time=trip.times[j]+available*phase
      const state=trip.move(time)
      assert.equal(state.doors,0)
      assert.ok(state.speed>=0&&state.speed<=110/3.6+.02)
      assert.ok(Math.abs(trip.when(state.s)-time)<.00001,'Motion invertibility')
    }
    if(!trip.route.sides[j])continue
    assert.ok(Math.abs(trip.adjust[j]||0)<=100)
    const dwell=trip.times[j]-trip.arrive[j]
    assert.ok(dwell>=18)
    const stopped=trip.move(trip.arrive[j]+.48*dwell)
    assert.equal(stopped.stop,trip.route.calls[j])
    assert.equal(stopped.doors,1)
    assert.equal(stopped.speed,0)
    assert.equal(stopped.side,trip.route.sides[j])
  }
}

// Midnight is in civil seconds, but trips past 24:00 still belong to
// the preceding service day. Out-of-period dates use matching weekdays.
assert.ok(table.set(monday,86400+1).every(t=>t.trip.start<=t.seconds||t.held))
assert.equal(table.stamp,monday+86400000)
assert.deepEqual(table.serviceDay(Date.UTC(2030,1,18)),table.schedules[data.weekly[1]])

function auditPairs(active){
  let candidates=0
  for(let i=0;i<active.length;i++){
    const a=active[i]
    for(let j=0;j<i;j++){
      const b=active[j]
      if(Math.abs(a.x-b.x)>150||Math.abs(a.z-b.z)>150||Math.abs(a.y-b.y)>11)continue
      candidates++
      for(const [p,q] of [[a,b],[b,a]]){
        const lo=q.s-q.route.half+.8,hi=q.s+q.route.half-.8
        const {chain:d,path}=q.route
        let begin=0,end=d.length-1
        while(begin+1<end){
          const k=(begin+end)>>1
          if(d[k]<=lo)begin=k
          else end=k
        }
        for(let t=p.s-p.route.half+.8;t<p.s+p.route.half;t+=3.7){
          const point=p.route.point(t)
          for(let k=begin;k+1<d.length&&d[k]<hi;k++){
            const A=path[k],B=path[k+1]
            const x=point.x-A.x,z=point.z-A.z
            if(Math.abs(x)>54||Math.abs(z)>54)continue
            const dx=B.x-A.x,dz=B.z-A.z,s=d[k+1]-d[k]
            const u=Math.min(hi-d[k],s,Math.max(0,lo-d[k],(x*dx+z*dz)/s))/s
            if((x-u*dx)**2+(z-u*dz)**2<2.79**2&&Math.abs(point.y-A.y-u*(B.y-A.y))<3.9)
              assert.fail('Overlapping services '+[a.id,b.id]+' at '+a.seconds)
          }
        }
      }
    }
  }
  return candidates
}

if(process.argv.includes('--full')){
  const report=evaluate(data)
  assert.equal(report.needs.length,0,'Runtime grade and clearance reservations')
  const calendars=new Map()
  for(const [date,index] of Object.entries(data.calendar)){
    if(!calendars.has(index))calendars.set(index,Date.UTC(+date.slice(0,4),+date.slice(4,6)-1,+date.slice(6)))
  }
  let pairs=0
  for(const date of calendars.values()){
    table.set(date,0)
    const release=Array(unitIDs.length).fill(-Infinity)
    for(const row of table.active.slice().sort((a,b)=>a.start-b.start)){
      for(const {id} of row.sets){
        assert.ok(release[id]<=row.start,'Duplicate AM set in use')
        release[id]=row.end
      }
    }
    for(let t=0;t<86400;t+=4)pairs+=auditPairs(table.set(date,t))
  }
  console.log(calendars.size,'different service days,',pairs,'train pairs checked')
}
console.log(table.services.length,'services,',table.routes.length,'patterns,',checks,'alighting checks passed')

