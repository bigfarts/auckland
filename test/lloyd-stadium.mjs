// node test/lloyd-stadium.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {lloydID,lloydAxis,lloydPoint as pt,localLloyd as uv,isLloyd,registerLloyd,
  oldLloydRamp,lloydGrade,landingLevel,fixtures,eastLevel,westLevel} from '../src/auckland/architecture-lloyd-plan.js'
import {homes} from '../src/auckland/homes.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {treesIn} from '../src/auckland/forest.js'
import {streetParking} from '../src/auckland/parking.js'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla,home,unpackSheet} from '../src/auckland/archive.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {archived,indices,owner} from '../scripts/auckland/roof-halls-mesh.mjs'
import {blocks,outlook} from '../src/auckland/outlook-build.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'

const key='11_4',load=part=>gunzipSync(Buffer.from(readFileSync('Auckland-data/'+part+'.js','utf8')
  .split('"')[3],'base64'))
const {area,get,world}=district()
const s=get(key),read=page=>page.b.find(r=>r[0]===lloydID),r=read(s),m=owner(s,r)
const source=load('sheets/'+key),roofs=load('roofs/'+key)
area(m.x,m.z,220)
assert(isLloyd(r))
assert.deepEqual(read(unpackSheet(source)),r)
assert.deepEqual(read(unpackSheet(source,true,null,s.mesh)),r)

// Change a single path in memory so the archived source is available
// before the final registration. Restore that path for positive checks.
const copy=Buffer.from(source),at=copy.indexOf('1182155691,12,156')
assert(at>0)
copy[at+9]=55
const before=unpackSheet(copy,false,roofs)
const way=(s,id)=>s.r.find(q=>q[0]===id)
way(before,1182155697)[0]=1182155691
assert.equal(read(before)[13][0],-138)
const snapshot=()=>structuredClone({r:before.r,b:before.b,d:before.d})
const fresh=snapshot()
assert(registerLloyd(fresh,true))
assert.deepEqual(fresh.b,s.b)
assert.deepEqual(fresh.r,s.r)
assert(!registerLloyd(fresh,true))
for(const change of [q=>read(q)[13][3]++,q=>read(q)[12][0]++,q=>read(q)[1][0]++,
  q=>read(q)[9]='new',q=>q.b.push([1,read(q)[1],108,59,70,0,1,2,0]),
  ...Array.from({length:7},(_,k)=>q=>way(q,1182155689+k)[7][0]++)]){
  const trial=snapshot()
  change(trial)
  const keep=JSON.stringify(trial)
  assert(!registerLloyd(trial,true))
  assert.equal(JSON.stringify(trial),keep)
}
const bridge=JSON.parse(load('bridges')).find(r=>r[0]===1182155691)
assert(oldLloydRamp(bridge))
bridge[7][0]++
assert(!oldLloydRamp(bridge))
const sample=pt(30,0)
assert.equal(lloydGrade({i:11,j:4,b:before.b},...sample,10),10)
assert(lloydGrade(s,...sample,10)>12.4)
for(const xz of [[20.66,0],[30,8],[54,0]])assert.equal(lloydGrade(s,...pt(...xz),10),10)

function model(level,record=r){
  const target=owner(s,record)
  const region=record===r?world:Object.assign(Object.create(world),{*houses(){yield target}})
  const b=new District(region,target.x-.08,target.z-.08,.16,level,1)
  homes(b)
  const {parts,solids}=b.finish()
  assert(parts.length&&parts.every(q=>q.p.every(Number.isFinite)&&q.n.every(Number.isFinite)))
  if(record===r){
    assert(parts.some(q=>q.id==='urbanGlass'))
    assert(!parts.some(q=>q.id==='archScreen'),'Glazed gables must stay clear of the perforated screen')
    assert(parts.some(q=>q.id==='roof'))
    assert.equal(solids.length,23)
    assert.equal(b.labels.length,level===2?0:1)
  }
  return parts.flatMap(q=>Array.from(q.i,i=>[b.ox+q.p[i*3],q.p[i*3+1],b.oz+q.p[i*3+2]]))
}
const levels=[0,1,2].map(l=>model(l))
const {n,size,p,raw}=archived(key)
const found=()=>registeredBuildings(11,4,p,n,size)?.find(q=>isLloyd(q.r))
const {first,end}=found()
assert.deepEqual([first,end],[4560,4749])
p[first]^=1
try{assert(!found())}finally{p[first]^=1}
const city=outlook(raw).city
assert.equal(indices(city,first,end).length,0)
const far=blocks([[11,4,[r]]])
const own=Array.from(city.index).filter(j=>j>=n&&city.owner[j*2]===Math.floor(m.x/60)&&
  city.owner[j*2+1]===Math.floor(m.z/60))
const point=i=>[13800+city.position[3*i]/32,city.position[3*i+1]/32,5400+city.position[3*i+2]/32]
const k=own.findIndex(i=>point(i).every((t,j)=>Math.abs(t-far.position[j])<.017))
assert(k>=0)
const packed=own.slice(k,k+far.index.length).map(point)
assert.equal(packed.length,far.index.length)
for(const [j,i] of far.index.entries())for(let a=0;a<3;a++)
  assert(Math.abs(packed[j][a]-far.position[3*i+a])<.017)
const samples=[]
for(let u=-17.9;u<=17.9;u+=.24)for(let v=-7.53;v<=7.53;v+=.22){
  const [x,z]=pt(u,v),w=Math.abs(v)
  const expected=Math.max(w<5.442?22-w:0,22-.979*Math.abs(Math.abs(u)-7.8),16.108+.163*(8.2-Math.max(w,Math.abs(u)-10.88)))
  samples.push([x,z,expected])
}
// Independent probes on both upper walks, clear of the railings,
// plus the three circular projections. Include the packed mesh.
const exposed=[]
for(let u=-36.96;u< -19.41;u+=.109)for(const w of [-.54,-.11,.31]){
  if(fixtures.some(([a,c])=>Math.hypot(u-a,w-c)<.57))continue
  exposed.push([...pt(u,w),u< -28.76?landingLevel(u):westLevel(u)])
}
for(let u=19.4;u<51.92;u+=.103)for(const w of [-1.16,0,1.16])
  exposed.push([...pt(u,w),eastLevel(u)])
for(const [u,v,h] of fixtures)exposed.push([...pt(u,v),landingLevel(u)+h])
// The cross section just behind the eastern blue columns is visible
// only below the soffit. Keep the two steps on both sides in both meshes.
const threshold=[]
for(const side of [-1,1])for(const [w,y] of [[2.46,13.555],[2.58,13.4],[2.73,13.4],[2.87,13.245]]){
  for(let u=16.75;u<18.1;u+=.073)threshold.push([...pt(u,w*side),y])
}
const costs=[]
for(const [j,vertices] of [...levels,packed].entries()){
  const size=vertices.length/3
  costs.push(size)
  // Include both ramp landings, the end walls and three new solids.
  assert(size<[6950,5990,2040,995][j])
  const below=[]
  for(let i=0;i<vertices.length;i+=3){
    const tri=vertices.slice(i,i+3)
    if(tri.every(p=>p[1]<13.58))below.push(...tri)
  }
  const cross=rays(threshold,true)
  cross.mesh(below.flat(),below.map((_,i)=>i),0,0)
  cross.error().forEach((d,k)=>assert(d<.023,[j,k,d].join()))
  const exposedRays=rays(exposed,true)
  exposedRays.mesh(vertices.flat(),vertices.map((_,i)=>i),0,0)
  const distances=exposedRays.error()
  distances.forEach((d,k)=>assert(d<.028,[j,k,d].join()))
  const q=rays(samples,'levels')
  q.mesh(vertices.flat(),vertices.map((_,i)=>i),0,0)
  const hits=q.error()
  for(const [i,h] of hits.entries()){
    const [x,z,y]=samples[i],[u,v]=uv(x,z)
    assert(h>y-.096&&h<22.13,[j,u,v,y,h].join())
    if(Math.abs(u)>3.9||v<2.68||v>4.72)assert(h<y+.29,[j,u,v,y,h].join())
  }
}

const eye={x:0,z:0}
const viewer=Object.assign(Object.create(Stream.prototype),{world,marina:{},obstacles:new Map(),
  traffic:{used:false},trains:{},view:{camera:{position:eye}},gardenSteps:new GardenSteps(),
  stats:{compile:0},ready:[],reindex:true,groups:new Map()})
for(let x=13260;x<=13380;x+=60)for(let z=5760;z<=5820;z+=60){
  const b=new District(world,x,z,60,0,1)
  homes(b)
  streetscape(b)
  streetParking(b)
  treesIn(b,true)
  viewer.groups.set([x,z].join(),b.finish())
}
viewer.apply(1)
let walked=0
const path=(u,v,a,c,n=224)=>Array.from({length:n+1},(_,k)=>[u+(a-u)*k/n,v+(c-v)*k/n])
function follow(points,initial=null,maximum=.46){
  let prior=initial==null?null:initial-home.alt
  for(const [u,v] of points){
    const [a,c]=toVilla(...pt(u,v)),h=viewer.floor(a,c,prior)
    if(prior===null){eye.x=a;eye.z=c}
    assert(!viewer.blocked(a,c,prior),[u,v,prior,h].join())
    assert(prior===null||Math.abs(prior-h)<maximum,[u,v,prior,h].join())
    eye.x=a;eye.z=c
    prior=h
    walked++
  }
  return prior+home.alt
}
// Test the mapped public walks along both edges and underneath the
// two ramps. Sample the centre and both full-width margins.
for(const lane of s.r.filter(q=>q[0]>=1182155689&&q[0]<=1182155695)){
  const p=lane[7]
  for(const side of [-1,0,1])for(let k=2;k<p.length;k+=2){
    const x=s.x+p[k-2]*.05,z=s.z+p[k-1]*.05
    const dx=(p[k]-p[k-2])*.05,dz=(p[k+1]-p[k-1])*.05
    const len=Math.hypot(dx,dz),n=Math.ceil(len/.13),off=side*lane[2]*.005/len
    const points=[]
    for(let j=0;j<=n;j++){
      const [u,v]=uv(x+dx*j/n-dz*off,z+dz*j/n+dx*off)
      if(u>=-30&&u<=(lane[0]===1182155690?54:38)&&Math.abs(v)<15.48)points.push([u,v])
    }
    if(points.length){
      const h=lane[0]===1182155691?13.55:lane[0]===1182155690?12.93:10.53
      follow(points,h)
    }
  }
}
for(const w of [-.36,0,.36]){
  assert(Math.abs(follow(path(53.7,w,16.46,w),null,.1)-13.555)<.01)
  // Skirt the round obstruction in the middle of the rear pad.
  const rear=[...path(-38,w-.84,-33.02,w-.84),...path(-33.02,w-.84,-31,w),...path(-31,w,-16.6,w)]
  assert(Math.abs(follow(rear,null,.1)-13.245)<.01)
}
for(const sign of [-1,1]){
  for(const end of [-1,1]){
    for(const u of [2.17,10.04,15.1])
      assert(Math.abs(follow(path(u*end,12.54*sign,u*end,6.27*sign))-13.245)<.001)
    follow(path(17.1*end,-6.5*sign,17.1*end,6.5*sign),13.245)
  }
  follow(path(-17.6,6.44*sign,17.7,6.44*sign),13.245)
  assert(follow(path(0,12.4*sign,0,5.83*sign),10.45)<10.79)
}
for(const [u,v,prior] of [[16,0,13.55],[0,5,10.47],[21,1.68,13.31],[-21,.7,13.05],[0,7.85,13.23]]){
  const [a,c]=toVilla(...pt(u,v))
  assert(viewer.blocked(a,c,prior-home.alt),[u,v].join())
}

// Walk all the way over both bridges, round the lounge and down
// the planted spine. Test both sides of the deck in both directions.
// The two equal entrance rises are each 15.5 cm.
let routeSteps=0
for(const side of [-1,1])for(const offset of [-.28,0,.28]){
  const w=(6.59+offset)*side
  const turns=[[-37.72,-.89+offset],[-32.73,-.89+offset],[-31.03,offset],[-17.32,offset],
    [-17.32,w],[17.32,w],[17.32,offset],[53.65,offset]]
  const route=[]
  for(let k=1;k<turns.length;k++){
    const [x,z]=turns[k-1],[a,c]=turns[k]
    route.push(...path(x,z,a,c,Math.ceil(Math.hypot(x-a,z-c)/.034)))
  }
  routeSteps+=route.length*2
  assert(follow(route,null,.168)<11.01)
  assert(follow(route.reverse(),null,.168)>12.14)
}
for(const [u,v] of fixtures){
  const [x,z]=toVilla(...pt(u,v))
  const [a,c]=toVilla(...pt(u-.97,v))
  eye.x=a;eye.z=c
  assert(viewer.blocked(x,z,landingLevel(u)-home.alt))
}
for(const side of [-1,1]){
  for(let u=25.24;u<=28.42;u+=.15){
    const [x,z]=toVilla(...pt(u,(u-23.45)*side))
    for(const y of [10.51,13.09])assert(viewer.blocked(x,z,y-home.alt))
  }
}
const obsolete={i:11,j:4,b:before.b}
assert.equal(lloydGrade(obsolete,...pt(-35,0),12.7),12.7)
assert(lloydGrade(s,...pt(-35,0),12.7)<12.3)

if(process.argv.includes('--surfaces')){
  let i=0
  const packedBefore=[]
  for(const k of new Int8Array(p.buffer,p.byteOffset+16*n,size)){
    i+=k
    if(i>=first&&i<end)packedBefore.push(point(i))
  }
  assert(packedBefore.length&&packedBefore.length%3===0)
  console.log(JSON.stringify({axis:lloydAxis,walk:levels[0],packed,walkBefore:model(0,read(before)),packedBefore}))
}else console.log({key,costs,walked,routeSteps,rays:samples.length,exposed:exposed.length})
