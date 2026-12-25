// node test/northbridge.mjs [laser.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {unpackSheet} from '../src/auckland/archive.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {northbridge,turn,end,main} from '../src/auckland/architecture-northbridge-plan.js'
import {northbridgeFrontage,northbridgePlants} from '../src/auckland/architecture-northbridge-grounds.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {nearSegment,within} from '../src/auckland/world.js'
import {forecourts} from '../src/auckland/streetscape-access.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {apartmentStamp} from '../src/auckland/architecture-apartment-site.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'
import {packRoofs} from '../scripts/auckland/packed-roofs.mjs'

const {get,area,world}=district(),key='0_-6',s=get(key)
const data=name=>gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const raw=data('sheets/'+key),page=data('outlook/'+key),roof=data('roofs/'+key)
const {units,unit,former,spans,routes}=northbridge
const old=r=>former.some(([id])=>r[0]===id)
const plans=units.map(u=>s.b.find(r=>unit(r)===u))
assert(plans.every(Boolean))
const size=raw.readUInt32LE(16)
const original=JSON.parse(raw.subarray(-size))
for(const [id,d,stamp] of former){
  const source=original.b.find(q=>q[0]===id)
  assert.equal(structureStamp(source),d)
  assert.equal(apartmentStamp(source),stamp)
}
for(const sheet of [s,unpackSheet(raw),unpackSheet(raw,true),unpackSheet(raw,false,roof)]){
  assert.equal(sheet.b.length,591)
  assert.deepEqual(sheet.b.filter(unit),plans)
  assert(!sheet.b.some(old))
  assert.deepEqual(sheet.d,original.d)
  assert.deepEqual(sheet.l.filter(q=>q[0]===4),original.l.filter(q=>q[0]===4))
  for(const id of [3868747,3868285,3883006,3882988,3883401])assert.equal(sheet.b.filter(r=>r[0]===id).length,1)
}
for(const edit of [
  ...former.map(([id])=>s=>s.b.find(r=>r[0]===id)[7]++),
  s=>s.b.find(r=>r[0]===3868747)[1][0]++,
  s=>s.b.find(r=>r[0]===3868742)[10][0][1][0]++,
  ...routes.map(([id])=>s=>s.r.find(r=>r[0]===id)[7][2]++)
]){
  const rows=structuredClone(original)
  edit(rows)
  const payload=Buffer.from(JSON.stringify(rows))
  const revised=Buffer.concat([raw.subarray(0,raw.length-size),payload])
  revised.writeUInt32LE(payload.length,16)
  const sheet=unpackSheet(revised)
  assert(!sheet.b.some(unit))
  assert.equal(northbridgeFrontage(sheet),undefined)
  assert.equal(sheet.b.filter(old).length,former.length)
}
const present=r=>old(r)||units.some(u=>r[0]===u.id)
assert(!JSON.parse(data('skyline')).skyline.some(([i,j,b])=>i===0&&j===-6&&b.some(present)))
const off=16+page.readUInt32LE(8)*14,n=page.readUInt32LE(off),len=page.readUInt32LE(off+4)
const p=page.subarray(off+8),{city}=outlook(page)
assert(!JSON.parse(p.subarray(16*n+len)).some(present))
assert.deepEqual([n,len],spans.slice(0,2))
assert(packRoofs(0,-6,plans).length>1024)
const ranges=spans.slice(2)
function active(){
  return registeredBuildings(0,-6,p,n,len).filter(q=>ranges.some(([i])=>i===q.first))
}
assert.deepEqual(active().map(q=>q.r),ranges.map(q=>q[3]))
const span=new Uint8Array(n)
for(const [i,[start,count]] of ranges.entries()){
  span.fill(i+1,start,start+count)
  for(const k of [start,2*n+start+1,5*n+start+count-1]){
    p[k]^=1
    assert.deepEqual(active(),[])
    p[k]^=1
  }
}
let vertex=0
for(let k=0;k<len;k+=3){
  const part=span[vertex+=p.readInt8(16*n+k)]
  assert.equal(span[vertex+=p.readInt8(16*n+k+1)],part)
  assert.equal(span[vertex+=p.readInt8(16*n+k+2)],part)
}
assert(city.index.every(k=>!span[k]))

area(707,-6389,196)
const buildings=[...world.houses(707,-6389,125)].filter(m=>present(m.r))
assert.equal(buildings.length,4)
const D=new District(world,584,-6502,240,0,2)
const fences=boundaryRuns(D)
for(const u of [12.4,14.4,16.4,18.1])for(const v of [-93,-91,-89]){
  const [x,z]=main.point([u,v])
  assert(!world.blocked(x,z,.22))
  assert(!fences.some(q=>nearSegment(x,z,q.ax,q.az,q.bx,q.bz)<.218**2))
}
const {lines}=survey(D)
const fence=lines.filter(q=>q.k===4&&q.h>=1.7&&q.record&&(q.spec==='bars'||q.spec==='wall'))
const edits=northbridgeFrontage(s)
const altered=s.l.filter(row=>!edits.lines.includes(row))
assert.equal(altered.length,3)
const length=path=>{
  let d=0
  for(let i=2;i<path.length;i+=2)d+=Math.hypot(path[i]-path[i-2],path[i+1]-path[i-1])
  return d*.1
}
const initial=altered.reduce((d,a)=>d+length(a[3]),0)
assert.equal(fence.length,edits.tint.size)
assert(Math.abs(fence.reduce((d,q)=>d+q.length,0)-initial)<.00001)
for(const row of altered){
  const path=row[3]
  for(let i=0;i<path.length;i+=2){
    const x=s.x+path[i]*.1,z=s.z+path[i+1]*.1
    assert(fence.some(q=>Math.hypot(x-q.ax,z-q.az)<.00001||Math.hypot(x-q.bx,z-q.bz)<.00001))
  }
  for(const edit of [r=>r[1]++,r=>r[2]='wood',r=>r[3][1]++]){
    const l=structuredClone(s.l)
    edit(l[s.l.indexOf(row)])
    assert.equal(northbridgeFrontage({...s,l}),undefined)
  }
}
const walkway=[],segments=[]
for(const e of world.segments(707,-6389,124)){
  if(!routes.some(([id])=>id===e.id))continue
  segments.push(e)
  for(let i=.01;i<e.len;i+=.118){
    const x=e.ax+e.tx*i,z=e.az+e.tz*i
    if(Math.hypot(x-707,z+6389)>120)continue
    for(const d of [-.36,0,.36]){
      const X=x+e.tz*d,Z=z-e.tx*d
      walkway.push([X,Z])
      assert(!world.blocked(X,Z,.22),'blocked road '+e.id)
      assert(!fences.some(q=>nearSegment(X,Z,q.ax,q.az,q.bx,q.bz)<.218**2))
    }
  }
}
assert.equal(new Set(segments.map(e=>e.id)).size,routes.length)
assert(walkway.length>=16500)
const pads=[...forecourts(world,707,-6389,122)].filter(p=>units.some(u=>p.entrance===u.id))
const far=northbridge.aprons(s,[])
assert.equal(pads.length,13)
assert.equal(far.length,pads.length)
const nearPads=pads.map(q=>q.points.flat())
const farPads=far.map(row=>row[2].map((q,i)=>q*.1+(i%2?s.z:s.x)))
const connected=new Set()
for(const {id,ax,az,bx,bz} of segments){
  for(const [x,z] of [[ax,az],[bx,bz]]){
    if(nearPads.some(p=>within(p,x,z))&&farPads.some(p=>within(p,x,z)))connected.add(id)
  }
}
assert.equal(connected.size,13)
const access=[]
for(const [coords,a,d] of [
  [end,[10.99,-53.12],[10.99,-50.64]],
  [end,[-.59,-18.23],[.54,-17.09]],
  [end,[-.71,-4.35],[.54,-3.67]],
  [main,[.96,-20.18],[2.18,-19.21]],
  [main,[-5.1,32.61],[2.18,32.41]],
  [turn,[-31.57,-.66],[-31.91,1.23]],
  [turn,[-4.36,-2.49],[-4.36,16.66]],
  [turn,[-5.3,15.43],[.96,15.43]],
  [turn,[-30.24,15.93],[-3.26,15.93]]
]){
  for(let j=0;j<=100;j++){
    const [x,z]=coords.point(a.map((p,i)=>p+(d[i]-p)*j/100))
    assert(!world.blocked(x,z,.22))
    assert(nearPads.some(p=>within(p,x,z)))
    assert(farPads.some(p=>within(p,x,z)))
    access.push([x,z])
  }
}
for(const coords of [end.point([8,-14]),main.point([8,-25]),main.point([6,26]),turn.point([-25,10])]){
  assert(world.blocked(...coords,.22))
}
let plants=0
northbridgePlants(D,(b,[x,z],soil,form,h,r)=>{
  plants++
  assert(!world.blocked(x,z,r))
  assert(!nearPads.some(p=>within(p,x,z)))
  assert(segments.every(e=>nearSegment(x,z,e.ax,e.az,e.bx,e.bz)>(e.half+r)**2))
})
assert.equal(plants,259)
const laser=process.argv[2]&&JSON.parse(readFileSync(process.argv[2],'utf8'))
const probes=[
  [end,4,-34,34.102],[end,13,-6,35.98],[main,6,-29,34.143],[main,8,-6,34.49],
  [main,8,4,40.471],[main,5,21,40.263],[turn,4,7,42.072],
  [turn,-32,13,40.429],[turn,-40,10,39.94],[turn,-3,15,40.112]
].map(([system,u,v,y])=>[...system.point([u,v]),y])
const totals=[]
for(let level=0;level<=3;level++){
  const check=rays(probes,true),sample=laser&&rays(laser,true)
  function mesh(p,index,x,z,scale=1){
    assert(p.every(Number.isFinite))
    check.mesh(p,index,x,z,scale)
    sample?.mesh(p,index,x,z,scale)
  }
  if(level===3)mesh(city.position,city.index,600,-6600,1/32)
  else for(const host of buildings){
    const b=new District(world,host.x-.05,host.z-.05,.1,level,2)
    homes(b)
    const trace=districtHeights([b])
    const under=host.id===units[3].id
    if(under){
      for(const v of [1.21,2.27,6.92,13.01,15.42])for(const x of [-4.981,-3.228,.777]){
        const p=turn.point([x,v]),deck=[]
        trace(...p,(m,y)=>deck.push(y))
        const ceiling=Math.min(...deck)
        assert(Math.abs(ceiling-27.564)<.003)
        assert(ceiling>groundAt(b,...p)+2.61)
      }
    }
    const {parts,labels,solids}=b.finish()
    assert.equal(labels.length,0)
    assert.equal(solids.length,under?5:0)
    for(const [x,z,w,d,a] of solids)for(const [X,Z] of walkway.concat(access)){
      const u=(X-x)*Math.cos(a)-(Z-z)*Math.sin(a)
      const v=(X-x)*Math.sin(a)+(Z-z)*Math.cos(a)
      assert(Math.hypot(Math.max(Math.abs(u)-w,0),Math.max(Math.abs(v)-d,0))>.202)
    }
    const count=parts.reduce((n,q)=>n+q.i.length/3,0)
    totals.push(count)
    assert(count<[6800,6200,4400][level])
    assert(parts.some(q=>q.id==='urbanGlass'&&q.i.length>220))
    for(const q of parts)mesh(q.p,q.i,b.ox,b.oz)
  }
  assert(check.error().every(q=>q<.021))
  if(sample){
    const e=sample.error().sort((a,b)=>a-b)
    const hit=e.filter(Number.isFinite)
    const mean=hit.reduce((a,b)=>a+b,0)/hit.length
    const median=e[Math.floor(.5*e.length)],p95=e[Math.floor(.95*e.length)]
    assert(e.length>=11700&&hit.length>11600&&median<.03&&p95<.27)
    console.log(level,e.length,hit.length,mean,median,p95,e.filter(k=>k>.3).length)
  }
}
console.log({walkway:walkway.length,access:access.length,plants,totals})
