// node test/takapuna.mjs [BA32_2705.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {unpackSheet} from '../src/auckland/archive.js'
import {registeredBuildings,surveyBuildings} from '../src/auckland/architecture-registration.js'
import {sentinel,deck,firstSlab,slabRise} from '../src/auckland/architecture-takapuna-plan.js'
import {sentinelPlants} from '../src/auckland/architecture-sentinel-terrace.js'
import {apartmentStamp} from '../src/auckland/architecture-apartment-site.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {footprint} from '../src/survey/geometry.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'
import {forecourts} from '../src/auckland/streetscape-access.js'
import {falsePeak} from '../src/auckland/vegetation-returns.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'
import {packRoofs} from '../scripts/auckland/packed-roofs.mjs'

const laser=process.argv[2]&&JSON.parse(readFileSync(process.argv[2],'utf8'))
const {get,area,world}=district(),key='1_-7',s=get(key)
const data=name=>gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const raw=data('sheets/'+key),page=data('outlook/'+key),roof=data('roofs/'+key)
const size=raw.readUInt32LE(16),original=JSON.parse(raw.subarray(-size))
const off=16+page.readUInt32LE(8)*14,n=page.readUInt32LE(off),len=page.readUInt32LE(off+4)
const p=page.subarray(off+8),{city,trees}=outlook(page)
const sky=JSON.parse(data('skyline')).skyline.find(([i,j])=>i===1&&j===-7)
const direct=JSON.parse(p.subarray(16*n+len))
const whole=outlook(new TextEncoder().encode(JSON.stringify({cells:[],skyline:[sky]})),true).city
area(2040,-7342,252)

function inspect(site){
  const {unit,former,spans,routes}=site
  const old=r=>former.some(([id])=>r[0]===id)
  const plans=s.b.filter(unit)
  assert.equal(plans.length,1)
  for(const [id,d,stamp] of former){
    const source=original.b.find(q=>q[0]===id)
    assert.equal(structureStamp(source),d)
    assert.equal(apartmentStamp(source),stamp)
  }
  for(const sheet of [s,unpackSheet(raw),unpackSheet(raw,true),unpackSheet(raw,false,roof)]){
    assert.deepEqual(sheet.b.filter(unit),plans)
    assert(!sheet.b.some(old))
    assert.deepEqual(sheet.d,original.d)
    assert.deepEqual(sheet.l.filter(q=>q[0]===4),original.l.filter(q=>q[0]===4))
  }
  for(const edit of [
    ...former.map(([id])=>s=>s.b.find(r=>r[0]===id)[7]++),
    ...routes.map(([id])=>s=>s.r.find(r=>r[0]===id)[7][2]++),
    ...site.surfaces.map(([,stamp])=>s=>s.a.find(q=>apartmentStamp(q)===stamp)[2][0]++)
  ]){
    const rows=structuredClone(original)
    edit(rows)
    const payload=Buffer.from(JSON.stringify(rows))
    const revised=Buffer.concat([raw.subarray(0,raw.length-size),payload])
    revised.writeUInt32LE(payload.length,16)
    const sheet=unpackSheet(revised)
    assert(!sheet.b.some(unit))
    assert.equal(sheet.b.filter(old).length,former.length)
  }
  for(const source of [direct,sky[2]]){
    const revised=structuredClone(source)
    assert.deepEqual(surveyBuildings(1,-7,revised).filter(unit),plans)
    assert(!revised.some(old))
    assert.deepEqual(surveyBuildings(1,-7,revised).filter(unit),plans)
    const stale=structuredClone(source)
    stale.find(old)[7]++
    assert(!surveyBuildings(1,-7,stale).some(unit))
  }
  assert.deepEqual([n,len],spans.slice(0,2))
  assert(packRoofs(1,-7,plans).length>1024)
  const ranges=spans.slice(2)
  function active(){
    return registeredBuildings(1,-7,p,n,len).filter(q=>ranges.some(([i])=>i===q.first))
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
  const [x,z]=site.axis
  const m=[...world.houses(x,z,92)].find(q=>unit(q.r))
  const f=footprint(m.r,s),u=unit(m.r)
  assert.equal(f.name,u.name)
  assert(Math.abs(f.height+f.base-u.peak)<.051)
  assert(Math.abs(f.lower+f.base-u.eave)<.051)
  const pads=[...forecourts(world,x,z,86)].filter(q=>q.entrance===u.id)
  assert.equal(pads.length,u.walks.length)
  assert.equal(site.aprons(s,[]).length,pads.length)
  return m
}
function checkHits(mesh,tier,controls){
  const probe=rays(controls,true)
  for(const [p,i,x,z] of mesh)probe.mesh(p,i,x,z)
  const errors=probe.error().sort((a,b)=>a-b)
  if(tier!=='checks')console.log(tier,errors.length,errors.filter(Number.isFinite).length,
    errors[Math.floor(errors.length*.5)],errors[Math.floor(errors.length*.9)])
  return errors
}

const m=inspect(sentinel),[x,z]=sentinel.axis
const paths=[]
for(const q of world.segments(x,z,91)){
  if(![1098192775,1257632206,7634055].includes(q.id))continue
  for(let j=.005;j<q.len;j+=.128)for(const d of [-.31,0,.31]){
    const X=q.ax+q.tx*j-q.tz*d,Z=q.az+q.tz*j+q.tx*d
    if(Math.hypot(X-x,Z-z)>64)continue
    paths.push([X,Z])
    assert(!world.blocked(X,Z,.21),'Blocked route '+q.id)
  }
}
const D=new District(world,1982,-7478,120,0,2)
assert(paths.length>=4800)
const planted=[]
sentinelPlants(D,(b,[u,v],y,form,h,r)=>{
  assert(y>deck&&h>.55)
  planted.push([u,v,y])
})
assert.equal(planted.length,90)
for(const [x,z,h] of [[2035,-7455,42],[2037,-7447,55],[2009,-7434,74],[2022,-7434,64],
    [2042,-7434,237],[2030,-7429,52],[2009,-7423,58],[2012,-7415,74]]){
  const t={x:x+.5,z:z+.5,h:h*.2}
  assert(falsePeak(t)&&!falsePeak({...t,h:t.h+.2})&&!falsePeak({...t,tagged:true}))
  for(let j=0;j<trees.stem.length;j+=4)assert(Math.hypot(trees.stem[j]-t.x,trees.stem[j+2]-t.z)>.04)
}
const controls=[[0,1,131.383],[-8,0,131.383],[-7,5,135.797],[-12,3,136.00],[-14,-18,29.643],
  [-14,-31,28.881],[-14,-39.5,28.859],[1,-49,29.247],[2,-24,deck+.038],[9,-33,deck+.038]]
  .map(([u,v,h])=>[...sentinel.point(u,v),h])
const totals=[]
for(let tier=0;tier<5;tier++){
  const mesh=[]
  if(tier>=3){
    const far=tier===3?blocks([[1,-7,[m.r]]]):whole
    mesh.push([far.position,far.index,0,0])
  }else{
    const b=new District(world,m.x-.04,m.z-.04,.08,tier,2)
    homes(b)
    const probe=districtHeights([b])
    for(const [X,Z] of paths){
      const base=b.ground(X,Z)
      probe(X,Z,(id,h)=>assert(h<base+.02||h>base+2.11))
    }
    const {parts,labels,solids}=b.finish()
    assert(!labels.length&&!solids.length)
    for(const q of parts)mesh.push([q.p,q.i,b.ox,b.oz])
    const p=parts.find(q=>q.id==='urbanGlass')
    const levels=new Set()
    let glass=0
    for(let j=0;j<p.p.length;j+=12){
      const h=p.p[j+1]
      if(h<25.8)continue
      assert.equal(Math.floor(p.u[j*2/3]/512),5)
      const floor=Math.round((h-firstSlab-.229)/slabRise)
      assert(Math.abs(h-firstSlab-.229-floor*slabRise)<.00002)
      levels.add(floor)
      glass++
    }
    assert.equal(levels.size,25)
    assert.equal(glass,tier===2?400:550)
    assert(parts.find(q=>q.id==='cityPool').i.length>240)
  }
  const count=mesh.reduce((n,[,index])=>n+index.length/3,0)
  totals.push(count)
  if(tier<4)assert(count<[26000,17500,5500,3400][tier])
  assert(checkHits(mesh,'checks',controls).every(q=>q<.033))
  if(laser)for(const [j,bank] of laser.sentinel.entries()){
    const errors=checkHits(mesh,tier,bank)
    assert(errors.filter(Number.isFinite).length>=(j?7350:2150))
    assert(errors[Math.floor(errors.length*.5)]<(j?.228:.074))
    assert(errors[Math.floor(errors.length*.90)]<(j?3.79:.55))
  }
}
console.log({paths:paths.length,terracePlants:planted.length,totals})
