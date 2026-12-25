// node test/takapuna.mjs [BA32_2705.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {unpackSheet} from '../src/auckland/archive.js'
import {registeredBuildings,surveyBuildings} from '../src/auckland/architecture-registration.js'
import {spencerPlants} from '../src/auckland/architecture-spencer-front.js'
import {spencer,first,rise} from '../src/auckland/architecture-spencer-plan.js'
import {sentinel,deck,firstSlab,slabRise} from '../src/auckland/architecture-takapuna-plan.js'
import {sentinelPlants} from '../src/auckland/architecture-sentinel-terrace.js'
import {apartmentStamp} from '../src/auckland/architecture-apartment-site.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {footprint} from '../src/survey/geometry.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'
import {forecourts,forecourtBays} from '../src/auckland/streetscape-access.js'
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
  const old=r=>former.some(([id])=>r[0]===id)&&!unit(r)
  const plans=s.b.filter(unit)
  if(site.retain)assert.equal(s.b.filter(r=>r[0]===former[0][0]).length,1)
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

function checkByron(){
  const m=inspect(spencer),[x,z]=spencer.axis
  assert.equal(m.r[0],3820210)
  assert.equal(m.r[7],22)
  assert.equal(m.r[10].length,6)
  const former=sky[2].find(r=>r[0]===m.r[0])
  const prior=blocks([[1,-7,[former]]])
  const controls=[[0,1,87.704],[-4,11.45,91.325],[-7,3,91.325],[-33,-6,29.359],[25,9,28.09],
    [35,18,28.09],[-5.168,10.318,97.263],[12.784,23.86,31.272],[8.3,23.928,29.371],
    [25,24.319,23.264],[-34.129,10.39,20.838]].map(([u,v,h])=>[...spencer.point(u,v),h])
  const totals=[],paths=[]
  // The narrow west driveway runs close to a projecting lower corner.
  // Probe the route centre and both sides on all five access ways.
  for(const q of world.segments(x,z,88)){
    if(!spencer.routes.some(([id])=>q.id===id))continue
    for(let j=0;j<q.len+.127;j+=.127)for(const d of [-.875,0,.875]){
      const X=q.ax+q.tx*Math.min(j,q.len)-q.tz*d,Z=q.az+q.tz*Math.min(j,q.len)+q.tx*d
      paths.push([X,Z])
      assert(!world.blocked(X,Z,.189),'Blocked route '+q.id)
    }
  }
  assert(paths.length>=4700)
  const bays=[...forecourtBays(world,x,z,70)].filter(q=>q.id===m.id)
  assert.equal(bays.length,11)
  const corners=[]
  for(const q of bays)for(const u of [-2.4,2.4])for(const v of [-1.17,1.17]){
    const X=q.x+q.tx*u-q.tz*v,Z=q.z+q.tz*u+q.tx*v
    corners.push([X,Z])
    assert(!world.blocked(X,Z,.113))
    for(const r of world.segments(X,Z,7)){
      const t=Math.max(0,Math.min(r.len,(X-r.ax)*r.tx+(Z-r.az)*r.tz))
      assert(Math.hypot(X-r.ax-t*r.tx,Z-r.az-t*r.tz)>r.half+.111)
    }
  }
  const b=new District(world,x-68,z-68,136,0,2)
  const plants=[]
  spencerPlants(b,(b,p,y,form,h)=>{
    plants.push(p)
    assert(form==='hedge'&&y>b.ground(...p)+.132&&y+h>20.47&&y+h<20.86)
  })
  assert.equal(plants.length,44)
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
      assert(!labels.length&&solids.length===3)
      for(const [u,v,w,d,a] of solids)for(const [X,Z] of paths.concat(corners)){
        const dx=X-u,dz=Z-v,c=Math.cos(a),s=Math.sin(a)
        assert(Math.abs(dx*c-dz*s)>w+.019||Math.abs(dx*s+dz*c)>d+.019)
      }
      for(const q of parts)mesh.push([q.p,q.i,b.ox,b.oz])
      const p=parts.find(q=>q.id==='urbanGlass')
      const steps=new Set()
      let glass=0
      for(let j=0;j<p.p.length;j+=12){
        const y=p.p[j+1]
        if(y<28.06)continue
        assert.equal(Math.floor(p.u[j*2/3]/512),5)
        const floor=Math.round((y-first-.152)/rise)
        if(Math.abs(y-first-.152-floor*rise)<.00002)steps.add(floor)
        glass++
      }
      assert.equal(steps.size,15)
      assert.equal(glass,tier===2?500:616)
      assert(parts.find(q=>q.id==='cityPool').i.length>=18)
      if(tier<2)assert(parts.find(q=>q.id==='twine').i.length>144)
    }
    totals.push(mesh.reduce((n,[,index])=>n+index.length/3,0))
    if(tier<4)assert(totals[tier]<[18400,17200,9500,5700][tier])
    assert(checkHits(mesh,'checks',controls).every(q=>q<.034))
    if(laser)for(const [j,bank] of laser.spencer.entries()){
      const errors=checkHits(mesh,tier,bank)
      const old=checkHits([[prior.position,prior.index,0,0]],'checks',bank)
      assert(errors.filter(Number.isFinite).length>=(j?7160:7350))
      const median=Math.floor(errors.length*.5),tail=Math.floor(errors.length*.90)
      assert(errors[median]<.09&&errors[median]<old[median]*.23)
      assert(errors[tail]<(j?2.99:3)&&errors[tail]<old[tail])
    }
  }
  console.log({byronPaths:paths.length,totals})
}
checkByron()
