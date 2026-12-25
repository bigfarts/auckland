// node test/domus.mjs [laser.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {unpackSheet} from '../src/auckland/archive.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {domusID,domusPlan,domusFormer,domusSpans,domusPoint as point}
  from '../src/auckland/architecture-domus-plan.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {nearSegment,within} from '../src/auckland/world.js'
import {forecourts,accessPaths} from '../src/auckland/streetscape-access.js'
import {domusCut,domusCourt,domusAprons} from '../src/auckland/architecture-domus-grounds.js'
import {roadsideCars} from '../src/auckland/parking.js'
import {treesIn} from '../src/auckland/forest.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'
import {packRoofs} from '../scripts/auckland/packed-roofs.mjs'

const {get,area,world}=district(),key='-1_0',s=get(key)
const data=name=>gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const raw=data('sheets/'+key),page=data('outlook/'+key)
const old=r=>domusFormer.some(([id])=>r[0]===id)
const plan=s.b.find(domusPlan)
assert(plan)
for(const sheet of [s,unpackSheet(raw),unpackSheet(raw,true)]){
  assert.equal(sheet.b.length,2109)
  assert.deepEqual(sheet.b.filter(r=>r[0]===domusID),[plan])
  assert.equal(plan[7],6)
  assert(!sheet.b.some(old))
  for(const id of [3977205,3977207,3977209,3977213,3977219,3977197])
    assert.equal(sheet.b.filter(r=>r[0]===id).length,1)
}
for(const no of ['8','8A','8B'])assert(s.d.some(r=>r[2]===no&&r[3]==='Rose Road'))
const size=raw.readUInt32LE(16)
for(const edit of [
  ...domusFormer.map(([id])=>s=>s.b.find(r=>r[0]===id)[7]++),
  s=>s.b.find(r=>r[0]===3977197)[1][0]++,
  s=>s.r.find(r=>r[0]===4343238)[2]++,
  s=>s.r.find(r=>r[0]===1214700505)[7][2]++
]){
  const rows=JSON.parse(raw.subarray(-size))
  edit(rows)
  const payload=Buffer.from(JSON.stringify(rows))
  const revised=Buffer.concat([raw.subarray(0,raw.length-size),payload])
  revised.writeUInt32LE(payload.length,16)
  const sheet=unpackSheet(revised)
  assert(!sheet.b.some(domusPlan))
  assert.equal(sheet.b.filter(old).length,3)
}
const present=r=>old(r)||r[0]===domusID
assert(!JSON.parse(data('skyline')).skyline.some(([i,j,b])=>i===-1&&j===0&&b.some(present)))
const off=16+page.readUInt32LE(8)*14,n=page.readUInt32LE(off),len=page.readUInt32LE(off+4)
const p=page.subarray(off+8),{city}=outlook(page)
assert(!JSON.parse(p.subarray(16*n+len)).some(present))
assert.deepEqual([n,len],domusSpans.slice(0,2))
assert(packRoofs(-1,0,[plan]).length>1024)
const ranges=domusSpans.slice(2)
function active(){
  return registeredBuildings(-1,0,p,n,len).filter(q=>ranges.some(([i])=>i===q.first))
}
assert.deepEqual(active().map(q=>q.r),[plan,null,null])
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

area(-234,190,167)
const buildings=[...world.houses(-234,190,42)].filter(m=>present(m.r))
assert.equal(buildings.length,1)
const host=buildings[0]
assert.equal(host.id,domusID)
const walkway=[]
for(const e of world.segments(-234,190,58)){
  if(![4343238,1214700505].includes(e.id))continue
  for(let i=.01;i<e.len;i+=.103){
    const x=e.ax+e.tx*i,z=e.az+e.tz*i
    if(Math.hypot(x+234,z-190)>20.38)continue
    for(const d of [-.41,0,.41])walkway.push([x+e.tz*d,z-e.tx*d])
  }
}
assert(walkway.length>1400)
const access=[]
for(let i=0;i<=100;i++){
  const t=i/100
  for(const u of [14.3,15.39,16.44])access.push(point(u,-1.2+2.34*t))
  for(const u of [31.8,33.2,34.4])access.push(point(u,-1.2+6.68*t))
}
for(const [u,v] of [[1,.46],[11,12],[14,23],[24,14],[35,11],[15.38,1.6],[33,6.4]])
  assert(world.blocked(...point(u,v),.12))
for(const [u,v] of [[17.9,24.1],[33,18.5],[3.55,16.59]])
  assert(!world.blocked(...point(u,v),.12))
const D=new District(world,-277,143,82,0,2)
const fences=boundaryRuns(D)
for(const [x,z] of walkway.concat(access)){
  assert(!world.blocked(x,z,.179),JSON.stringify([x,z]))
  assert(!fences.some(q=>nearSegment(x,z,q.ax,q.az,q.bx,q.bz)<.225**2))
}

const [apron]=[...forecourts(world,-234,190,60)].filter(p=>p.entrance===domusID)
assert.deepEqual(domusCourt(plan).pads,[apron])
const revised=structuredClone(plan)
revised[1][2]++
assert(!domusCut(revised)&&!domusCourt(revised))
assert.equal(domusAprons({...s,b:[revised]},[]).length,0)
const [[id,finish,ring]]=domusAprons(s,[])
assert.equal(id,domusID)
assert(finish<0&&ring.length===2*apron.points.length+2)
const path=apron.points.flat()
const distant=ring.map((q,i)=>q*.1+(i%2?0:-1200))
assert(path.every((q,k)=>Math.abs(q-distant[k])<.051))
function paved(x,z){
  assert(within(path,x,z)&&within(distant,x,z))
}
for(const p of access)paved(...p)
for(let u=.05;u<36.4;u+=.24)for(const v of [-3.91,-2.33,.28])paved(...point(u,v))
const opening=domusCut(plan)
assert(accessPaths(D,7).garageCuts.includes(opening))
let planted=0
for(let i=-5;i<=-4;i++)for(let j=2;j<=3;j++){
  const b=new District(world,i*60,j*60,60,0,2)
  treesIn(b)
  roadsideCars(b)
  for(const [,,x,,z] of b.cars)
    assert(nearSegment(x,z,opening.ax,opening.az,opening.bx,opening.bz)>(opening.half+2.4)**2)
  for(const t of b.crowns){
    const x=b.ox+t.x,z=b.oz+t.z
    assert(!within(path,x,z))
    if(!t.vessel||t.form!=='verge'||Math.hypot(x+259,z-180)>5)continue
    assert(!world.blocked(x,z,.23)&&!world.roadAt(x,z,.24,r=>r.k<=12,true))
    assert(b.covers(x,z)&&t.h>3&&t.h<5.1)
    planted++
  }
}
assert.equal(planted,3)

const laser=process.argv[2]&&JSON.parse(readFileSync(process.argv[2],'utf8'))
const stations=[[21,1.34,71.413],[1.16,5,71.413],[32.1,7,74.48],[17.9,7,74.652],
  [11.6,15,74.604],[24.7,15.8,74.744],[22.47,17.2,76.02],[19.4,14.37,75.443],
  [6.5,26,71.413],[21,23.85,74.405],[13.1,-1.05,59.211]]
const probes=stations.map(([u,v,y])=>[...point(u,v),y])
const totals=[]
for(let level=0;level<=3;level++){
  const check=rays(probes,true),sample=laser&&rays(laser,true)
  const covered=access.filter((q,i)=>i%6<3)
  const cover=rays(covered,'levels')
  function mesh(p,index,x,z,scale=1){
    assert(p.every(Number.isFinite))
    check.mesh(p,index,x,z,scale)
    sample?.mesh(p,index,x,z,scale)
    cover.mesh(p,index,x,z,scale)
  }
  if(level===3)mesh(city.position,city.index,-600,600,1/32)
  else{
    const b=new District(world,host.x-.05,host.z-.05,.1,level,2)
    homes(b)
    const trace=districtHeights([b])
    for(const [u,v] of [[14.46,.69],[15.42,1.13],[16.79,.54],[32.2,1.02],[34.4,4.49]]){
      const p=point(u,v)
      let slab=-Infinity,ceiling=Infinity
      trace(...p,(mat,h)=>{
        if(h>56.13)ceiling=Math.min(ceiling,h)
        else slab=Math.max(slab,h)
      })
      const rise=slab-world.terrain(...p)
      if(u<20)assert(rise>.02&&rise<.157)
      else assert(rise<0)
      assert(ceiling>58.31&&ceiling<58.84,JSON.stringify([u,v,ceiling]))
    }
    const {parts,labels,solids}=b.finish()
    assert.deepEqual(labels.map(q=>q[0]),level<2?['D O M U S','8']:[])
    assert.equal(solids.length,2)
    for(const [x,z] of access)assert(!solids.some(([u,v])=>Math.hypot(u-x,v-z)<.32))
    const count=parts.reduce((n,q)=>n+q.i.length/3,0)
    totals.push(count)
    assert(count<[5700,5100,4400][level])
    assert(parts.some(q=>q.id==='urbanGlass'&&q.i.length>600))
    assert(parts.some(q=>q.id==='screenGlass'&&q.i.length===24))
    for(const q of parts)mesh(q.p,q.i,b.ox,b.oz)
  }
  const err=check.error()
  assert(err.every(q=>q<.025))
  const heights=cover.error()
  for(const [i,[x,z]] of covered.entries())assert(heights[i]-world.terrain(x,z)>3.12)
  if(sample){
    const e=sample.error().sort((a,b)=>a-b)
    const mean=e.reduce((a,b)=>a+b,0)/e.length
    const median=e[Math.floor(.5*e.length)],p95=e[Math.floor(.95*e.length)]
    assert(e.length>2850&&mean<.206&&median<.032&&p95<.49)
    console.log(level,e.length,mean,median,p95,e.filter(k=>k>.3).length)
  }
}
console.log({walkway:walkway.length,access:access.length,totals})
