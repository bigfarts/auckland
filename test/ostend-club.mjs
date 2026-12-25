// node test/ostend-club.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {pathBounds} from '../src/auckland/world.js'
import {homes} from '../src/auckland/homes.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {compactTerraces,previousTerrace} from '../src/auckland/architecture-compact-terraces.js'
import {openFields} from '../src/auckland/architecture-paving.js'
import {domainCourt} from '../src/auckland/streetscape-domain-apron.js'
import {clubAxis,clubPages,isClub,clubOpening,clubFloor} from '../src/auckland/architecture-ostend-plan.js'
import {insideArcade} from '../src/auckland/architecture-walk.js'
import {publicFloor} from '../src/auckland/architecture-public-walk.js'

const read=name=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const {area,get,world}=district()
const key='21_-6',s=get(key),id=4265028,court=4264928
const {source,span:[first,count]}=clubPages[key].sites[0]
const raw=read('sheets/'+key),coarse=unpackSheet(raw)
const original=JSON.parse(raw.subarray(-raw.readUInt32LE(16)))
const [x0,z0,angle]=clubAxis,c=Math.cos(angle),d=Math.sin(angle)
const point=(u,v)=>[x0+c*u-d*v,z0+d*u+c*v]
area(x0,z0,162)
const m=[...world.houses(x0,z0,54)].find(m=>m.id===id)
assert.equal(m.r[6],7)
assert(isClub(m.r))
assert.deepEqual(previousTerrace(key,m.r),source)
for(const page of [s,coarse]){
  assert.deepEqual(page.b.find(r=>r[0]===id),m.r)
  assert(!page.b.some(r=>r[0]===court))
  assert(domainCourt(page))
}
for(const alter of [r=>r[1][2]++,r=>r[2]++,r=>r[5]++,r=>r[6]++,r=>r[9]='new',r=>r[12][1]++,r=>r[13]=[1]]){
  const update=structuredClone(source),changed=structuredClone(m.r)
  alter(update)
  alter(changed)
  const keep=[update]
  compactTerraces(s.i,s.j,keep)
  assert.equal(keep[0],update)
  assert(!isClub(changed))
  assert(!clubOpening(changed,...point(15,1),.22))
  assert.equal(clubFloor(...point(15,1),{at:()=>({b:[changed]})}),undefined)
  // The neighbouring pitch uses this plan as the survey witness.
  // A changed club must not stand in for the old ring.
  const objects={...original,b:original.b.map(q=>q[0]===id?changed:q)}
  openFields(s.i,s.j,objects)
  assert(objects.b.some(r=>r[0]===court))
}
const cityRaw=read('outlook/'+key),k=16+14*cityRaw.readUInt32LE(8)
const n=cityRaw.readUInt32LE(k),size=cityRaw.readUInt32LE(k+4),p=cityRaw.subarray(k+8)
const registered=()=>registeredBuildings(s.i,s.j,p,n,size)?.filter(q=>q.first<first+count&&q.end>first)
const [row,...other]=registered()
assert(!other.length&&isClub(row.r)&&row.first===first&&row.end===first+count)
p[first]^=1
try{assert(!registered()?.length)}
finally{p[first]^=1}

const city=outlook(cityRaw).city,packed=blocks([[s.i,s.j,[row.r]]])
assert(packed.position.every(Number.isFinite))
const far=[],fresh=[],surfaces={}
for(const j of city.index){
  assert(j<first||j>=first+count)
  if(j<n||city.colour[j*4+3]!==19)continue
  if(city.owner[j*2]!==Math.floor(m.x/60)||city.owner[j*2+1]!==Math.floor(m.z/60))continue
  far.push([s.x+600+city.position[3*j]/32,city.position[3*j+1]/32,s.z+600+city.position[3*j+2]/32])
}
for(const j of packed.index)if(packed.colour[4*j+3]===19)
  fresh.push(Array.from(packed.position.slice(3*j,3*j+3)))
assert.equal(far.length,36)
assert.equal(fresh.length,far.length)
for(let j=0;j<far.length;j++)for(let k=0;k<3;k++)assert(Math.abs(far[j][k]-fresh[j][k])<.017)

function mesh(b,ids){
  homes(b)
  const rows=b.finish().parts
  assert(rows.length&&rows.every(q=>q.p.every(Number.isFinite)))
  return rows.filter(q=>ids.includes(q.id)).flatMap(q=>
    Array.from(q.i,j=>[q.p[3*j]+b.ox,q.p[3*j+1],q.p[3*j+2]+b.oz]))
}

let walk=0
for(const level of [0,1,2]){
  const b=new District(world,m.x-.1,m.z-.1,.2,level,1)
  const roof=mesh(b,['roof'])
  assert.equal(roof.length,36)
  for(let j=0;j<roof.length;j++)for(let k=0;k<3;k++)assert(Math.abs(roof[j][k]-fresh[j][k])<.002)
  assert(b.parts.find(q=>q.id==='urbanGlass')?.p.length===17*12)
  assert(!b.parts.some(q=>q.id==='housePane'))
  assert.equal(b.obstacles.length,15)
  const fixture=(x,z)=>b.obstacles.some(([a,t,w,h,theta])=>{
    const C=Math.cos(theta),S=Math.sin(theta)
    const u=Math.abs((x-a)*C-(z-t)*S)-w,v=Math.abs((x-a)*S+(z-t)*C)-h
    return Math.hypot(Math.max(0,u),Math.max(0,v))<.22
  })
  const walls=(x,z)=>world.blocked(x,z,.22,q=>!insideArcade(q,x,z,.22,world))
  const check=(u,v,y)=>{
    const [x,z]=point(u,v)
    assert(!walls(x,z)&&!fixture(x,z),[u,v].join(','))
    assert(Math.abs(publicFloor(x,z,world)-y)<.001)
    walk++
  }
  for(const [u,v] of [[13.5,-.21],[18,-1.71],[22.94,-6.11],[13.22,-3.87]])
    assert(fixture(...point(u,v)))
  for(const [u,v] of [[15,1.66],[15,6],[3,13],[-5,9]])assert(walls(...point(u,v)))
  for(let u=14;u<=16;u+=.25){
    for(let k=1;k<=3;k++)check(u,-3.2-(k-.5)*.309,2.682-k*.151)
    for(let v=-3.1;v<1.31;v+=.08)check(u,v,2.682)
  }
  for(let v=-.12;v<=13.25;v+=.09)check(.22,v,2.647)
  for(let u=1;u<=29;u+=.08)check(u,.6,2.682)
  if(!level){
    surfaces.walk=roof
    const glass=b.parts.find(q=>q.id==='urbanGlass')
    surfaces.glass=[]
    for(let i=0;i<glass.p.length;i+=3)
      surfaces.glass.push([glass.p[i]+b.ox,glass.p[i+1],glass.p[i+2]+b.oz])
  }
}
if(process.argv.includes('--surfaces')){
  // Also recover the earlier walking surface and the actual packed
  // triangles whose old vertices are now unused.
  const prior={s,id,r:source,...pathBounds(source[1],.1,s.x,s.z)}
  const old=Object.assign(Object.create(world),{*houses(){yield prior}})
  const b=new District(old,prior.x-.1,prior.z-.1,.2,0,1)
  const walkBefore=mesh(b,['panTiles','archIron','roof'])
  const packedBefore=[]
  let i=0
  for(const delta of new Int8Array(p.buffer,p.byteOffset+n*16,size)){
    i+=delta
    if(i<first||i>=first+count)continue
    packedBefore.push([s.x+600+city.position[3*i]/32,city.position[3*i+1]/32,s.z+600+city.position[3*i+2]/32])
  }
  assert(walkBefore.length&&packedBefore.length)
  console.log(JSON.stringify({axis:clubAxis,walkBefore,packedBefore,...surfaces,packed:far}))
}else console.log('Ostend clubhouse. Matched all six roof surfaces and',walk,'clear walking samples.')
