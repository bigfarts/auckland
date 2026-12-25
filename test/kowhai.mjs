// node test/kowhai.mjs [laser.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {unpackSheet} from '../src/auckland/archive.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {gardens,kowhaiID,kowhaiPoint,shell,floor,terrace,kowhaiFloor} from '../src/auckland/architecture-kowhai-plan.js'
import {kowhaiPlants} from '../src/auckland/architecture-kowhai-grounds.js'
import {insideArcade} from '../src/auckland/architecture-walk.js'
import {publicFloor} from '../src/auckland/architecture-public-walk.js'
import {footprint} from '../src/survey/geometry.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {nearSegment,within} from '../src/auckland/world.js'
import {forecourts} from '../src/auckland/streetscape-access.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {apartmentStamp} from '../src/auckland/architecture-apartment-site.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'
import {packRoofs} from '../scripts/auckland/packed-roofs.mjs'

const {get,area,world}=district(),key='0_-6',s=get(key)
const data=name=>gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const raw=data('sheets/'+key),page=data('outlook/'+key),roof=data('roofs/'+key)
const {units,unit,former,spans,routes}=gardens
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
  s=>s.b.find(r=>r[0]===3881975)[5]++,
  ...routes.map(([id])=>s=>s.r.find(r=>r[0]===id)[7][2]++)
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

area(689,-6361,175)
const hosts=[...world.houses(689,-6361,68)].filter(m=>unit(m.r))
assert.equal(hosts.length,2)
for(const host of hosts){
  const f=footprint(host.r,host.s),u=unit(host.r)
  assert.equal(f.name,u.name)
  assert(Math.abs(f.height+f.base-u.peak)<.051)
  assert(Math.abs(f.lower+f.base-u.eave)<.051)
}
const D=new District(world,621,-6425,129,0,2)
const boundaries=boundaryRuns(D)
const pads=[...forecourts(world,689,-6361,74)].filter(q=>units.some(u=>u.id===q.entrance))
assert.equal(pads.length,4)
const plaza=pads.find(p=>p.entrance===kowhaiID).points.flat()
const distant=gardens.aprons(s,[]).find(p=>p[0]===kowhaiID)[2].map((v,i)=>v*.1+(i%2?s.z:s.x))
const walkway=[],interior=[]
const paths=[...world.segments(689,-6361,98)].filter(q=>routes.some(([id])=>id===q.id))
assert.equal(new Set(paths.map(q=>q.id)).size,routes.length)
for(const q of paths){
  for(let i=.002;i<q.len;i+=.077)for(const d of [-.35,0,.35]){
    const x=q.ax+q.tx*i-q.tz*d,z=q.az+q.tz*i+q.tx*d
    if(Math.hypot(x-689,z+6361)>47)continue
    walkway.push([x,z])
    assert(!world.blocked(x,z,.22,m=>!insideArcade(m,x,z,.22,world)),'Blocked path '+q.id)
    assert(!boundaries.some(q=>nearSegment(x,z,q.ax,q.az,q.bx,q.bz)<.228**2))
    if(q.id!==1486420960)continue
    assert(within(plaza,x,z)&&within(distant,x,z))
    if(publicFloor(x,z,world)===floor)interior.push([x,z])
  }
}
assert(walkway.length>=8050&&interior.length>=320)
const apron=walkway.flatMap(([x,z])=>{
  const y=kowhaiFloor(x,z,world)
  return y<floor?[[x,z,y]]:[]
})
assert(apron.length>400)
let planted=0
kowhaiPlants(D,(b,[x,z],soil,form,h,r)=>{
  assert(Math.abs(soil-.059-publicFloor(x,z,world))<.001)
  assert(h<.62&&r<.43)
  for(const [X,Z] of walkway)assert(Math.hypot(X-x,Z-z)>r+.253)
  planted++
})
assert(planted>=26)
const absent={at:()=>original}
assert.equal(kowhaiFloor(...kowhaiPoint([0,7]),absent),undefined)
kowhaiPlants({...D,region:absent},()=>assert.fail())
for(const x of [-4,-2,3,4])assert(world.blocked(...kowhaiPoint([x,4.16]),.81,
  m=>!insideArcade(m,...kowhaiPoint([x,4.16]),.81,world)))

// Cross-section at handle height. Measure both the observed sliding
// front and the inferred return opening where the path turns. Include
// glass in the solid interval so an uncut sheet cannot span the door.
function aperture(b,edge){
  const [x,z]=kowhaiPoint(shell[edge]),[u,v]=kowhaiPoint(shell[edge+1])
  const n=Math.hypot(u-x,v-z),tx=(u-x)/n,tz=(v-z)/n,occupied=new Uint8Array(Math.ceil(n*500))
  for(const g of b.batches.values()){
    const point=k=>{
      const j=3*g.i[k],X=g.p[j]+b.ox-x,Z=g.p[j+2]+b.oz-z
      return [X*tx+Z*tz,Z*tx-X*tz,g.p[j+1]-floor-1.143]
    }
    for(let k=0;k<g.i.length;k+=3){
      const t=[point(k),point(k+1),point(k+2)],span=[]
      for(let i=0;i<3;i++){
        const [a,c,h]=t[i],[d,e,f]=t[(i+1)%3]
        if((h<0)===(f<0))continue
        const y=h/(h-f)
        span.push([a+(d-a)*y,c+(e-c)*y])
      }
      if(span.length===2&&span.every(q=>Math.abs(q[1])<.108)){
        const a=span[0][0],d=span[1][0]
        occupied.fill(1,Math.max(0,Math.floor(Math.min(a,d)*500)),Math.max(0,Math.ceil(Math.max(a,d)*500)))
      }
    }
  }
  let width=0,run=0
  for(const v of occupied){run=v?0:run+1;width=Math.max(width,run)}
  return width/500
}

const samples=process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):[]
const probes=[[0,0,28.825],[4,2,28.65],[-4,-2,28.60]].map(([u,v,h])=>[...kowhaiPoint([u,v]),h])
const totals=[]
for(let tier=0;tier<=3;tier++){
  const check=rays(probes,true),tests=samples.map(p=>rays(p,true))
  function measure(p,i,x,z,scale=1){
    check.mesh(p,i,x,z,scale)
    for(const t of tests)t.mesh(p,i,x,z,scale)
  }
  if(tier===3)measure(city.position,city.index,600,-6600,1/32)
  else for(const m of hosts){
    const b=new District(world,m.x-.05,m.z-.05,.1,tier,2)
    homes(b)
    const trace=districtHeights([b])
    const pavilion=m.id===kowhaiID
    if(pavilion){
      assert(Math.abs(aperture(b,3)-2.152)<.012)
      assert(Math.abs(aperture(b,8)-2.062)<.012)
      // Shared thresholds and walking surface. Check contact above
      // both terrain grids as well as the outdoor circulation.
      for(const [a,c,d] of terrace){
        for(let j=0;j<=23;j++)for(let k=0;k+j<=23;k++){
          const [u,y,v]=a.map((t,i)=>t+(c[i]-t)*j/23+(d[i]-t)*k/23)
          const [x,z]=kowhaiPoint([u,v])
          assert(Math.abs(publicFloor(x,z,world)-y)<.001)
          assert(groundAt(b,x,z)+.132+.013<y)
        }
      }
      for(const [x,z,y] of apron){
        const hits=[]
        trace(x,z,(id,h)=>hits.push(h))
        assert(hits.some(h=>Math.abs(h-y)<.001))
        assert(!hits.some(h=>h>y+.024&&h<y+2.091))
      }
      for(const [x,z] of interior){
        const hits=[]
        trace(x,z,(id,y)=>hits.push(y))
        assert(hits.some(h=>Math.abs(h-floor)<.001))
        assert(!hits.some(h=>h>floor+.024&&h<floor+2.093))
        assert(groundAt(b,x,z)+.132<floor)
      }
    }
    const {parts,solids,labels}=b.finish()
    assert.equal(labels.length,0)
    if(pavilion){
      assert.equal(solids.length,tier<2?46:32)
      const chairs=solids.filter(q=>Math.abs(q[2]-.2395)<.0001)
      const tables=solids.filter(q=>Math.abs(q[2]-.346)<.0001)
      assert.equal(chairs.length,tier<2?10:0)
      assert.equal(tables.length,tier<2?4:0)
      for(const [x,z,w] of [...tables,...chairs]){
        const y=publicFloor(x,z,world),hits=[]
        trace(x,z,(material,h)=>hits.push(h))
        assert(y<floor&&hits.some(h=>Math.abs(h-y-(w>.3?.749:.461))<.008))
      }
      assert.equal(parts.find(q=>q.id==='screenGlass').i.length/6,17)
    }else{
      // The apartment windows are estimates. Keep both high bays and
      // the single-storey extension at consistent heights on all walks.
      const windows=parts.find(q=>q.id==='urbanGlass')
      assert.equal(windows.i.length/6,26)
      let high=0
      for(let k=0;k<windows.p.length;k+=12){
        if(windows.p[k+1]>27.3)high++
      }
      assert.equal(high,10)
    }
    for(const [x,z,w,d,a] of solids)for(const [X,Z] of walkway){
      const u=(X-x)*Math.cos(a)-(Z-z)*Math.sin(a)
      const v=(X-x)*Math.sin(a)+(Z-z)*Math.cos(a)
      assert(Math.hypot(Math.max(Math.abs(u)-w,0),Math.max(Math.abs(v)-d,0))>.202)
    }
    const count=parts.reduce((n,q)=>n+q.i.length/3,0)
    totals.push(count)
    assert(count<(pavilion?[8900,5800,3200][tier]:2400))
    for(const q of parts)measure(q.p,q.i,b.ox,b.oz)
  }
  assert(check.error().every(q=>q<.09))
  for(const [k,t] of tests.entries()){
    const e=t.error().sort((a,b)=>a-b)
    const median=e[Math.floor(.5*e.length)],p95=e[Math.floor(.95*e.length)]
    assert(e.length>=(k?750:475)&&e.every(Number.isFinite))
    assert(median<(k?.052:.045)&&p95<(k?.174:.116))
    console.log(tier,k,e.length,e.filter(Number.isFinite).length,median,p95,e.filter(q=>q>.3).length)
  }
}
console.log({walkway:walkway.length,interior:interior.length,apron:apron.length,planted,totals})
