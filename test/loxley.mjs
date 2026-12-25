// node test/loxley.mjs [laser.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {unpackSheet} from '../src/auckland/archive.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {loxley} from '../src/auckland/architecture-loxley-plan.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {nearSegment,within} from '../src/auckland/world.js'
import {forecourts} from '../src/auckland/streetscape-access.js'
import {treesIn} from '../src/auckland/forest.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {apartmentStamp} from '../src/auckland/architecture-apartment-site.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'
import {packRoofs} from '../scripts/auckland/packed-roofs.mjs'

const {get,area,world}=district(),key='1_-6',s=get(key)
const data=name=>gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const raw=data('sheets/'+key),page=data('outlook/'+key)
const {units,unit,former,spans,point,routes}=loxley
const old=r=>former.some(([id])=>r[0]===id)
const plans=units.map(u=>s.b.find(r=>unit(r)===u))
assert(plans.every(Boolean))
for(const sheet of [s,unpackSheet(raw),unpackSheet(raw,true)]){
  assert.equal(sheet.b.length,1065)
  assert.deepEqual(sheet.b.filter(unit),plans)
  assert(!sheet.b.some(old))
  for(const id of [3820326,3820327,3820329,3820333])assert.equal(sheet.b.filter(r=>r[0]===id).length,1)
}
const size=raw.readUInt32LE(16)
const original=JSON.parse(raw.subarray(-size))
for(const [id,d,stamp] of former){
  const source=original.b.find(q=>q[0]===id)
  assert.equal(structureStamp(source),d,'Different Tennyson outline '+id)
  assert.equal(apartmentStamp(source),stamp,'Different Tennyson source '+id)
}
for(const edit of [
  ...former.map(([id])=>s=>s.b.find(r=>r[0]===id)[7]++),
  s=>s.b.find(r=>r[0]===3820329)[1][0]++,
  s=>s.b.find(r=>r[0]===3820328)[10][0][1][0]++,
  ...routes.map(([id])=>s=>s.r.find(r=>r[0]===id)[7][2]++)
]){
  const rows=JSON.parse(raw.subarray(-size))
  edit(rows)
  const payload=Buffer.from(JSON.stringify(rows))
  const revised=Buffer.concat([raw.subarray(0,raw.length-size),payload])
  revised.writeUInt32LE(payload.length,16)
  const sheet=unpackSheet(revised)
  assert(!sheet.b.some(unit))
  assert.equal(sheet.b.filter(old).length,former.length)
}
const present=r=>old(r)||units.some(u=>r[0]===u.id)
assert(!JSON.parse(data('skyline')).skyline.some(([i,j,b])=>i===1&&j===-6&&b.some(present)))
const off=16+page.readUInt32LE(8)*14,n=page.readUInt32LE(off),len=page.readUInt32LE(off+4)
const p=page.subarray(off+8),{city}=outlook(page)
assert(!JSON.parse(p.subarray(16*n+len)).some(present))
assert.deepEqual([n,len],spans.slice(0,2))
assert(packRoofs(1,-6,plans).length>1024)
const ranges=spans.slice(2)
function active(){
  return registeredBuildings(1,-6,p,n,len).filter(q=>ranges.some(([i])=>i===q.first))
}
assert.deepEqual(active().map(q=>q.r),[...plans,null,null,null])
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

area(2025,-6878,165)
const buildings=[...world.houses(2025,-6878,43)].filter(m=>present(m.r))
assert.equal(buildings.length,2)
const D=new District(world,1983,-6920,86,0,2)
const fences=boundaryRuns(D)
const walkway=[]
for(const e of world.segments(2025,-6878,58)){
  if(!routes.some(([id])=>id===e.id))continue
  for(let i=.01;i<e.len;i+=.103){
    const x=e.ax+e.tx*i,z=e.az+e.tz*i
    if(Math.hypot(x-2025,z+6878)>41.8)continue
    for(const d of [-.41,0,.41])walkway.push([x+e.tz*d,z-e.tx*d])
  }
}
const access=[]
for(let i=0;i<=100;i++){
  const t=i/100
  for(const u of [7.01,15,23.42])access.push(point(u,-4.86+7.19*t))
  for(const v of [11.71,13.52,15.21])access.push(point(-4.4+5.31*t,v))
  for(const v of [24.62,25.31])access.push(point(-4.39+18.63*t,v))
  for(const u of [11.34,12.07,12.77])access.push(point(u,23.27+3.14*t))
}
assert(walkway.length>5400)
for(const [x,z] of walkway.concat(access)){
  assert(!world.blocked(x,z,.179))
  assert(!fences.some(q=>nearSegment(x,z,q.ax,q.az,q.bx,q.bz)<.225**2))
}
for(const p of [[1.42,13.51],[-.15,6],[12,4],[12,22.41],[12,27.02],[6,33],[24,41]]){
  assert(world.blocked(...point(...p),.12))
}
const pads=[...forecourts(world,2025,-6878,53)].filter(p=>units.some(u=>p.entrance===u.id))
const far=loxley.aprons(s,[])
assert.equal(pads.length,8)
assert.equal(far.length,pads.length)
const nearPads=pads.map(q=>q.points.flat())
const farPads=far.map(row=>row[2].map((q,i)=>q*.1+(i%2?-7200:1200)))
for(const [x,z] of access){
  assert(nearPads.some(p=>within(p,x,z)))
  assert(farPads.some(p=>within(p,x,z)))
}
const [x,z,a]=loxley.axis
const local=(u,v)=>[(u-x)*Math.cos(a)+(v-z)*Math.sin(a),(v-z)*Math.cos(a)-(u-x)*Math.sin(a)]
let hedges=0
for(let i=33;i<=34;i++)for(let j=-116;j<=-115;j++){
  const b=new District(world,i*60,j*60,60,0,2)
  treesIn(b)
  for(const plant of b.crowns){
    const [u,v]=local(plant.x+b.ox,plant.z+b.oz)
    assert(!(u> -4.76&&u<1.43&&v>10.5&&v<16.51))
    assert(!(u>10.78&&u<13.14&&v>22.92&&v<26.78))
    if(plant.deck&&plant.form==='hedge'&&Math.abs(v)<.1){
      assert(![7.01,15,23.42].some(t=>Math.abs(t-u)<plant.rx+.225))
      hedges++
    }
  }
}
assert(hedges>24)
const laser=process.argv[2]&&JSON.parse(readFileSync(process.argv[2],'utf8'))
const stations=[[4,3,29.849],[10.42,3.31,26.815],[15,15,30.63],[20,12,30.226],
  [12,24.05,26.815],[2.12,34.02,23.905],[16,38,27.001],[26,30,26.914]]
const probes=stations.map(([u,v,y])=>[...point(u,v),y])
const totals=[]
for(let level=0;level<=3;level++){
  const check=rays(probes,true),sample=laser&&rays(laser,true)
  function mesh(p,index,x,z,scale=1){
    assert(p.every(Number.isFinite))
    check.mesh(p,index,x,z,scale)
    sample?.mesh(p,index,x,z,scale)
  }
  if(level===3)mesh(city.position,city.index,1800,-6600,1/32)
  else for(const host of buildings){
    const b=new District(world,host.x-.05,host.z-.05,.1,level,2)
    homes(b)
    const trace=districtHeights([b])
    if(host.id===units[0].id){
      for(const v of [23.17,24.84,26.55])for(const u of [11.04,12.01,12.96]){
        const p=point(u,v),decks=[]
        trace(...p,(mat,h)=>decks.push(h))
        assert(Math.min(...decks)>world.terrain(...p)+2.78)
        for(let k=0;k<5;k++)assert(decks.some(h=>Math.abs(h-14.775-k*3.01)<.01))
      }
      for(const v of [11.19,13.27,15.71]){
        const p=point(.57,v),decks=[]
        trace(...p,(mat,h)=>decks.push(h))
        const ceiling=Math.min(...decks)
        assert(ceiling>14.28&&ceiling<14.47)
      }
      for(let u=.22;u<27.4;u+=.39)for(const v of [.998,1.35,1.722,2.228,2.421]){
        const p=point(u,v),decks=[]
        trace(...p,(mat,h)=>decks.push(h))
        assert(decks.some(h=>Math.abs(h-14.902)<.01))
        const skin=groundAt(b,...p)+.132
        assert(skin<14.902,JSON.stringify([u,v,skin]))
      }
    }
    const {parts,labels,solids}=b.finish()
    assert(!labels.length&&!solids.length)
    const count=parts.reduce((n,q)=>n+q.i.length/3,0)
    totals.push(count)
    assert(count<[11600,9300,7100][level])
    assert(parts.some(q=>q.id==='urbanGlass'&&q.i.length>250))
    for(const q of parts)mesh(q.p,q.i,b.ox,b.oz)
  }
  assert(check.error().every(q=>q<.025))
  if(sample){
    const e=sample.error().sort((a,b)=>a-b)
    const mean=e.reduce((a,b)=>a+b,0)/e.length
    const median=e[Math.floor(.5*e.length)],p95=e[Math.floor(.95*e.length)]
    assert(e.length>=3150&&mean<.217&&median<.029&&p95<.18)
    console.log(level,e.length,mean,median,p95,e.filter(k=>k>.3).length)
  }
}
console.log({walkway:walkway.length,access:access.length,totals})
