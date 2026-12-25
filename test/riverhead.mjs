// node test/riverhead.mjs [laser.json] [shades.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {riverPlans,riverheadBlock,riverPoint,riverheadSpans,riverLanes,west,hall,
  registerRiverhead,riverShade,riverShelters,playgroundSpans}
  from '../src/auckland/architecture-riverhead-plan.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {riverGround,schoolOpening} from '../src/auckland/architecture-riverhead-ground.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {courts} from '../src/auckland/streetscape-courts.js'
import {within,nearSegment} from '../src/auckland/world.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'
import {packRoofs} from '../scripts/auckland/packed-roofs.mjs'

const {area,get,world}=district(),s=get('-12_-10')
const read=name=>gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/'+name+'/-12_-10.js',import.meta.url),'utf8').split('"')[3],'base64'))
const raw=read('sheets'),page=read('outlook')
const old=JSON.parse(raw.subarray(-raw.readUInt32LE(16))).b
// Restore the seven pre-edit records on top of all earlier corrections
// in this sheet. A pristine page has a different neighbour checksum.
const original=()=>({a:structuredClone(s.a),r:structuredClone(s.r),b:s.b.map(t=>
  riverShade(t)||riverheadBlock(t)?structuredClone(old.find(row=>row[0]===t[0])):t)})
const restored=original()
registerRiverhead(restored)
assert.deepEqual(restored.b,s.b)
for(const sheet of [s,unpackSheet(raw),unpackSheet(raw,true)]){
  assert.equal(sheet.b.length,1019)
  assert.deepEqual(sheet.b.filter(riverheadBlock),riverPlans.map(q=>q.row))
  assert.deepEqual(sheet.b.filter(riverShade),riverShelters.map(q=>q.row))
  for(const r of riverPlans)assert.equal(sheet.b.filter(row=>row[0]===r.id).length,1)
}
for(const unit of riverShelters){
  const q=original()
  q.b.find(row=>row[0]===unit.id)[7]++
  registerRiverhead(q)
  assert.equal(q.b.filter(riverheadBlock).length,2)
  assert.equal(q.b.filter(riverShade).length,0)
}
const staff=q=>q.a.find(r=>r[1]==='Riverhead School')
for(const change of [
  ...riverPlans.map(({id})=>q=>{q.b.find(r=>r[0]===id)[7]++}),
  ...riverLanes.map(([id])=>q=>{q.r.find(r=>r[0]===id)[7][0]++}),
  q=>staff(q)[2][3]++,q=>q.b.find(r=>r[0]===3773507)[1][1]++
]){
  const q=original()
  change(q)
  const count=q.b.length,before=JSON.stringify(q.b)
  registerRiverhead(q)
  assert.equal(q.b.length,count)
  assert.equal(JSON.stringify(q.b),before)
}
const at=16+14*page.readUInt32LE(8),n=page.readUInt32LE(at),size=page.readUInt32LE(at+4)
const p=page.subarray(at+8),{city}=outlook(page)
const amendments=()=>registeredBuildings(-12,-10,p,n,size)||[]
const amended=amendments()
assert.deepEqual(amended.filter(q=>q.r&&riverheadBlock(q.r)).map(q=>q.r),riverPlans.map(q=>q.row))
assert.deepEqual(amended.filter(q=>q.r&&riverShade(q.r)).map(q=>q.r),riverShelters.map(q=>q.row))
const reserved=new Uint8Array(n)
const spans=riverheadSpans.slice(2).concat(playgroundSpans.slice(2))
for(const [i,record] of spans.entries()){
  const [first,len]=record,end=first+len
  assert(amended.some(q=>q.first===first&&q.end===end&&q.r?.[0]===record[3][0]))
  reserved.fill(i+1,first,end)
  for(const k of [first,2*n+first+(len>>1),5*n+end-1]){
    p[k]^=1
    const stale=amendments()
    assert(!stale.some(q=>q.r&&riverShade(q.r)))
    assert.equal(stale.filter(q=>q.r&&riverheadBlock(q.r)).length,i<2?0:2)
    p[k]^=1
  }
}
assert(city.index.every(k=>!reserved[k]))
// No original triangle touches two ranges or belongs to both a removed
// volume and a retained neighbour. Decoding uses signed byte deltas.
let cursor=0
for(let k=0;k<size;k+=3){
  const before=reserved[cursor+=p.readInt8(16*n+k)]
  assert.equal(reserved[cursor+=p.readInt8(16*n+k+1)],before)
  assert.equal(reserved[cursor+=p.readInt8(16*n+k+2)],before)
}
assert(packRoofs(-12,-10,riverPlans.map(q=>q.row)).length>1000)

area(-13695,-11656,208)
const buildings=[...world.houses(-13695,-11656,126)].filter(m=>riverheadBlock(m.r))
assert.equal(buildings.length,2)
const laser=process.argv[2]&&JSON.parse(readFileSync(process.argv[2],'utf8'))
const probes=[
  [-72,-9.58,21.706],[-55,-6.88,21.88],[-68,0,26.76],
  [-53,.33,27.55],[-24,4.74,26.942],
  [14,-32,25.69],[2,-12.39,25.78],[-10,4.52,22.581],
  [5,11.6,28.031],[13,10.75,26.84],[5,-4,26.962],[1,3,27.178]
].map(([u,v,y])=>[...riverPoint(u,v),y])
const open=[],under=[]
function path(out,a,b,f=(x,z)=>[x,z]){
  for(let i=0;i<=100;i++){
    const [x,z]=a.map((k,j)=>k+(b[j]-k)*i/100)
    out.push(riverPoint(...f(x,z)))
  }
}
path(under,[-77.26,-9.16],[-66.71,-9.16],west)
path(under,[-64.67,-6.22],[-35.73,-6.22],west)
path(under,[-12.33,5.32],[-8.45,5.32])
path(under,[9.79,-38.44],[9.79,-16.62],hall)
path(under,[9.79,-16.62],[-5.21,-16.62],hall)
path(open,[-74,-17.77],[-74,-11.34])
path(open,[-62,-18.24],[-17.14,-18.24])
path(open,[-25.28,-35],[-25.28,-11.23])
path(open,[-19.75,-6.66],[-9.54,-6.66])
path(open,[-10.28,-16.85],[-10.28,6.75])
path(open,[1,-21.18],[1,-16.66])
path(open,[-95,-6.96],[-84,-3.22])
const previous=old.filter(row=>riverPlans.some(q=>q.id===row[0]))
const route=under.concat(open)
const improved=route.filter(([x,z])=>previous.some(q=>within(q[1],x-s.x,z-s.z,.1)))
console.log('opened',improved.length,route.length)
for(const [u,v] of [[-73,-4],[-37,7],[13,-30],[1,-9],[13,12],[1,0]])
  assert(world.blocked(...riverPoint(u,v),.14))
for(const level of [0,1,2,3]){
  const check=rays(probes,true),controls=laser&&rays(laser,true),supports=[]
  const span=rays(under,'levels')
  function mesh(...args){
    const [p,index,x,z,k]=args
    const down=Float32Array.from(p,(v,j)=>j%3===1?-v:v)
    span.mesh(down,index,x,z,k)
    check.mesh(...args)
    controls?.mesh(...args)
  }
  if(level===3)mesh(city.position,city.index,-13800,-11400,1/32)
  else for(const host of buildings){
    const b=new District(world,host.x-.5,host.z-.5,1,level,2)
    homes(b)
    const {parts,solids,labels}=b.finish()
    assert(!labels.length)
    assert.equal(solids.length,host.id===2664934?14:10)
    assert(parts.reduce((n,q)=>n+q.i.length/3,0)<(host.id===2664934?7000:4000))
    supports.push(...solids)
    assert(parts.some(q=>q.id==='urbanGlass'&&q.i.length>=18*6))
    for(const q of parts){
      assert(q.p.every(Number.isFinite))
      mesh(q.p,q.i,b.ox,b.oz)
    }
  }
  assert(check.error().every(e=>e<.052),JSON.stringify(check.error()))
  const roof=span.error()
  let min=Infinity
  for(const [k,[x,z]] of route.entries()){
    assert(!world.blocked(x,z,.177),JSON.stringify(['blocked',k,x,z]))
    if(k<under.length){
      const h=-roof[k]-world.terrain(x,z)
      assert(h>1.98&&h<4.95,JSON.stringify(['cover',k,x,z,h]))
      min=Math.min(min,h)
    }
    assert(!supports.some(([a,c,w,d,angle])=>{
      const dx=x-a,dz=z-c,C=Math.cos(angle),S=Math.sin(angle)
      return Math.abs(dx*C-dz*S)<w+.2&&Math.abs(dx*S+dz*C)<d+.2
    }),JSON.stringify(['post',k,x,z]))
  }
  console.log('cover',level,min)
  if(controls){
    const e=controls.error().sort((a,b)=>a-b),med=e[Math.floor(e.length*.5)]
    const mean=e.reduce((a,b)=>a+b,0)/e.length,p95=e[Math.floor(.95*e.length)]
    console.log(level,e.length,med,mean,p95,e.filter(x=>x>.3).length)
    assert(e.length>8200&&med<.025&&mean<.09&&p95<.083)
  }
}
assert.equal(improved.length,949)
assert.deepEqual([...courts(world,-13695,-11656,85)].map(q=>q.id).sort(),[1208215168,1208215169])
const rawGround={...s,b:old},parcel=s.parcels
const records=new DataView(parcel.buffer,parcel.byteOffset,parcel.byteLength)
const gaps=[]
for(let i=0;i<parcel.length;i+=10){
  if(!schoolOpening(s,records,i))continue
  gaps.push(i)
  assert(!schoolOpening(rawGround,records,i))
  for(const k of [0,2,4,6,8,9]){
    const bytes=Uint8Array.from(parcel.subarray(i,i+10))
    bytes[k]^=1
    assert(!schoolOpening(s,new DataView(bytes.buffer),0))
  }
}
assert.deepEqual(gaps,[19500,19510,20110])
const near=new District(world,-13740,-11714,119,0,2)
const edges=boundaryRuns(near)
for(const [x,z] of route)assert(!edges.some(q=>nearSegment(x,z,q.ax,q.az,q.bx,q.bz)<.24**2))
for(const site of [s,null]){
  const grid=[],transforms=[]
  const g=new Proxy({
    transform(...args){transforms.push(args)},
    strokeRect(...args){grid.push(args)}
  },{get:(obj,k)=>obj[k]??(()=>{})})
  riverGround(g,near,0,site)
  assert.equal(transforms.length,1)
  assert.equal(grid.length,site?0:3)
  const [c,d,m,n,x,z]=transforms[0]
  assert(Math.abs(c-n)+Math.abs(d+m)<1e-6)
  assert(Math.abs(x+(site?.x??0)+13660.8)+Math.abs(z+(site?.z??0)+11646.6)<1e-6)
}
riverGround(null,null,0,rawGround)

const shadePoints=process.argv[3]&&new Map(JSON.parse(readFileSync(process.argv[3],'utf8')))
const covers=[...world.houses(-13695,-11656,126)].filter(m=>riverShade(m.r))
assert.equal(covers.length,5)
for(const host of covers){
  const q=riverShade(host.r),observation=shadePoints?.get(host.id)
  if(shadePoints)assert(observation?.length>65)
  const pathSamples=[]
  const [x,z]=q.outline.reduce(([a,c],[u,v])=>[a+u/4,c+v/4],[0,0])
  path(pathSamples,[x-1.35,z],[x+1.35,z])
  path(pathSamples,[x,z-1.67],[x,z+1.67])
  for(const level of [0,1,2,3]){
    const image=rays(pathSamples,'levels'),control=observation&&rays(observation,true)
    const mesh=(...args)=>{image.mesh(...args);control?.mesh(...args)}
    const solids=[]
    if(level===3)mesh(city.position,city.index,-13800,-11400,1/32)
    else{
      const b=new District(world,host.x-.5,host.z-.5,1,level,2)
      homes(b)
      const out=b.finish()
      assert.equal(out.labels.length,0)
      solids.push(...out.solids)
      assert.equal(solids.length,q.cloth?3:4)
      assert(out.parts.every(part=>part.p.every(Number.isFinite)&&part.id!=='urbanGlass'))
      assert(out.parts.reduce((n,p)=>n+p.i.length/3,0)<450)
      if(q.cloth||q.crest>0){
        const part=out.parts.find(p=>p.id==='paint'),slopes=new Set()
        for(let j=0;j<part.n.length;j+=3){
          const x=part.n[j],y=part.n[j+1],z=part.n[j+2]
          assert(Math.abs(Math.hypot(x,y,z)-127)<1)
          if(y>95)slopes.add(x*256+z)
        }
        assert(slopes.size>12)
      }
      for(const part of out.parts)mesh(part.p,part.i,b.ox,b.oz)
    }
    const heights=image.error()
    let min=99
    for(const [j,[u,v]] of pathSamples.entries()){
      const h=heights[j]-world.terrain(u,v)
      assert(!world.blocked(u,v,.17))
      assert(!solids.some(([x,z,w,d])=>Math.abs(x-u)<w+.28&&Math.abs(z-v)<d+.28))
      min=Math.min(min,h)
      assert(h<5&&h>2.00,JSON.stringify([host.id,u,v,h]))
    }
    if(control){
      const e=control.error().sort((a,b)=>a-b)
      const med=e[Math.floor(.5*e.length)],p95=e[Math.floor(.95*e.length)]
      console.log('shade',host.id,level,e.length,min,med,p95)
      assert(med<.045&&p95<.123&&e.at(-1)<.22)
    }
  }
}
