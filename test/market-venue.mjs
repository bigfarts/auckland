// The restaurant and its awning own adjacent, independent skyline spans.
// Near walls must enclose the interior without sealing off the square.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {pavilionRanges} from '../src/auckland/architecture-pavilion-plan.js'
import {marketHost} from '../src/auckland/architecture-pavilion-data.js'
import {marketVenue} from '../src/auckland/architecture-market-venue.js'
import {homes} from '../src/auckland/homes.js'

const {world,area,get}=district(),s=get('0_-2')
area(1128.3,-1480.8,235)
const m=[...world.houses(1128.3,-1480.8,42)].find(m=>m.id===4034183)
const r=m.r
assert.deepEqual(r,marketHost.r)
const ring=corners(r[1],s),lines=edges(ring),e=lines[2]
assert(Math.abs(e.w-18.7275)<.001)
const front=(u,d)=>[e.x+u*e.nz-d*e.nx,e.z-u*e.nx-d*e.nz]
const [qx,qz]=front(9.25,0)
const rack=()=>new District(world,1080,-1500,60,0,1)
for(const k of [0,1,2,3,4,5,6,7,8,9,12]){
  const changed=structuredClone(r)
  if(k===1)changed[k][0]++
  else changed[k]=k===9?'New tenant':k===12?[1]:changed[k]+1
  assert(!marketVenue(rack(),{...m,r:changed},ring,lines,3.4))
}

const raw=gunzipSync(Buffer.from(readFileSync('Auckland-data/outlook/0_-2.js','utf8').split('"')[3],'base64'))
const start=16+14*raw.readUInt32LE(8),p=raw.subarray(start+8)
const n=raw.readUInt32LE(start),size=raw.readUInt32LE(start+4)
const [first,count]=marketHost.span,end=first+count
const lookup=()=>registeredBuildings(0,-2,p,n,size).find(q=>q.first===first)
assert.deepEqual(lookup(),{first,end,r})
const city=outlook(raw,false).city
assert(!city.index.some(k=>k>=first&&k<end))
assert(city.index.some(k=>Math.hypot(city.position[k*3]/32+600-qx,
  city.position[k*3+1]/32-9.22,city.position[k*3+2]/32-1800-qz)<.035))
p[first]^=1
assert(!lookup())
p[first]^=1
assert(!pavilionRanges(0,-2,[{first:first-1,end:first+1}]).slice(2).some(q=>q[0]===first))

const costs=[]
const angle=19.35*Math.PI/180,c=Math.cos(angle),d=Math.sin(angle)
function lettering(mesh){
  const a=mesh.parts.find(q=>q.id==='metal')?.p??[]
  let points=0
  for(let i=0;i<a.length;i+=3){
    const x=a[i]+mesh.x-1128.3,z=a[i+2]+mesh.z+1480.8
    const u=x*c+z*d,v=z*c-x*d
    if(v>7.32||v<6.5||u<0||u>4.4||a[i+1]<4.43)continue
    assert(u>1&&u<3.6&&v>6.8&&v<7.1&&a[i+1]>4.43&&a[i+1]<5.6)
    points++
  }
  return points
}

for(const level of [0,1,2]){
  const b=rack()
  b.level=level
  assert(marketVenue(b,m,ring,lines,3.4))
  const mesh=b.finish()
  assert.equal(mesh.solids.length,level<2?27:0)
  const triangles=mesh.parts.reduce((n,p)=>n+p.i.length/3,0)
  costs.push(triangles)
  assert(triangles<[11500,4200,245][level])
  for(const q of mesh.parts){
    assert(q.p.every(Number.isFinite)&&q.u.every(Number.isFinite))
    assert(q.i.every(k=>k*3<q.p.length))
    assert(!['archAisle','urbanGlass','archPrint'].includes(q.id))
  }
  const iron=mesh.parts.find(q=>q.id==='archIron').p
  const heights=iron.filter((_,i)=>i%3===1)
  assert(Math.abs(Math.min(...heights)-8.21)<.001)
  assert(Math.abs(Math.max(...heights)-9.22)<.001)
  assert(iron.some((x,i)=>i%3===0&&Math.hypot(x+mesh.x-qx,iron[i+1]-9.22,iron[i+2]+mesh.z-qz)<.001))
  assert.equal(lettering(mesh)>0,level<2)
  // Exercise commercial construction as well as the isolated builder.
  const tile=rack()
  tile.level=level
  homes(tile)
  const built=tile.finish().parts.find(q=>q.id==='archIron')
  assert(built.p.some((x,i)=>i%3===0&&Math.hypot(x+tile.ox-qx,built.p[i+1]-9.22,built.p[i+2]+tile.oz-qz)<.001))
}

const noCover=rack()
assert(marketVenue(noCover,{...m,s:{...s,b:[r]}},ring,lines,3.4))
assert(!lettering(noCover.finish()))
for(let v=3;v<=13.6;v+=.12){
  const x=1128.3-1.75*c-v*d,z=-1480.8-1.75*d+v*c
  assert(!world.blocked(x,z,.23))
}
assert(world.blocked(...front(9,1),.23))
console.log('Market Square host, active skyline, lettering, central approach, triangles',costs)
