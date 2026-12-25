// node test/hockey-centre.mjs
import {lettering} from '../src/auckland/lettering.js'
import {hockeyRoof} from '../src/auckland/architecture-hockey-canopy.js'
import {hockeyMasts} from '../src/auckland/streetscape-hockey-masts.js'
import {beforeHockeyCentre} from './hockey-source.mjs'
import assert from 'node:assert/strict'
import {oldEnvelopes} from '../src/auckland/architecture-recovery-far.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {blocks,outlook} from '../src/auckland/outlook-build.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {hockeyPoint as pos,hockeyAxis,isHockeyCentre,registerHockeyCentre,hockeyEdge}
  from '../src/auckland/architecture-hockey-centre-plan.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {toVilla,unpackSheet,home} from '../src/auckland/archive.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {Stream} from '../src/auckland/stream.js'
import {archived,indices,owner} from '../scripts/auckland/roof-halls-mesh.mjs'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'

const {world,area,get}=district()
const key='-4_-11',s=get(key),{raw,n,size,p}=archived(key)
const [X,Z,theta]=hockeyAxis,c=Math.cos(theta),sin=Math.sin(theta)
const uv=(x,z)=>[c*(x-X)+sin*(z-Z),c*(z-Z)-sin*(x-X)]
const row=page=>page.b.find(r=>r[0]===-999818140)
const lost=page=>page.b.find(r=>r[0]===3788158)
const load=part=>gunzipSync(Buffer.from(readFileSync('Auckland-data/'+part+'/'+key+'.js','utf8')
  .split('"')[3],'base64'))
const bytes=load('sheets')
const coarse=unpackSheet(bytes)
assert(isHockeyCentre(row(s)))
assert.deepEqual(row(s),row(coarse))
assert(!lost(s)&&!lost(coarse))

const before=beforeHockeyCentre(bytes,load('roofs'))
const trial=()=>({b:structuredClone(before.b),r:structuredClone(before.r),d:before.d})
for(const change of [
  a=>row(a)[4]++,a=>lost(a)[1][1]++,a=>row(a)[13][3]++,a=>lost(a)[9]='new',
  a=>a.r.find(r=>r[0]===1228324234)[7][0]++,a=>a.r.find(r=>r[0]===1228324236)[2]++
]){
  const a=trial()
  change(a)
  const old=JSON.stringify(a)
  assert(!registerHockeyCentre(a,true))
  assert.equal(JSON.stringify(a),old)
}
const restored=trial()
assert(registerHockeyCentre(restored,true))
assert.deepEqual(row(restored),row(s))
assert(!lost(restored))
assert(!registerHockeyCentre(restored,true))
const changed=structuredClone(row(s))
changed[2]++
assert(!isHockeyCentre(changed))
const m=owner(s,row(s))
area(m.x,m.z,200)
const viewer=Object.assign(Object.create(Stream.prototype),{world,marina:{},obstacles:new Map(),
  traffic:{used:false},trains:{},view:{camera:{position:{x:0,y:0,z:0}}},gardenSteps:new GardenSteps(),
  stats:{compile:0},ready:[],reindex:true,groups:new Map()})

function greeting(b){
  assert.equal(b.labels.length,b.level===2?0:1)
  if(b.level)return
  const label=b.labels[0]
  assert.equal(label[9],'vinyl')
  assert(label[0].includes('National Hockey Centre'))
  // Exercise the generated atlas corners, including a level label
  // with the existing compact record. Raster output needs a browser.
  b.label('level',b.ox,0,b.oz,1,.5,0,0,'vinyl')
  assert.equal(b.labels[1].length,10)
  let value
  const context={save(){},restore(){},translate(){},fillText(){}}
  const previous=globalThis.document
  try{
    globalThis.document={createElement:()=>({getContext:()=>context})}
    lettering({add:q=>value=q.geometry.attributes.position.array},{},b.labels,0)
  }finally{
    if(previous===undefined)delete globalThis.document
    else globalThis.document=previous
  }
  assert.equal(value.length,24)
  const side=value[1]>5?0:12
  for(let i=0;i<4;i++){
    const [x,y,z]=value.slice(side+3*i,side+3*i+3)
    const [a,t]=uv(x+b.ox,z+b.oz)
    assert(t>-53.51&&t<-34.53)
    const edge=-25.28-(t+53.55)*3.35/19.05
    const dy=y-hockeyRoof(a,t)
    assert(a<edge-.032&&a>edge-.041&&dy>-.81&&dy<.02,[a,t,edge,dy].join())
    assert.equal(value[3*i+13-side],i<2?-.25:.25)
  }
}

const mastSites=[[-1.07,-52.01,57.84],[37.65,-52.01,57.74],[-17.22,-31.39,52.03],[17.34,-31.47,51.76]]
const mastCost=[]
for(const level of [0,1,2]){
  const b=new District(world,m.x-60,m.z-60,120,level,1)
  hockeyMasts(b)
  const {parts,solids}=b.finish()
  assert.equal(solids.length,2) // two through the existing columns
  const points=parts.flatMap(q=>Array.from(q.i,i=>[q.p[i*3]+b.ox,q.p[i*3+1],q.p[i*3+2]+b.oz]))
  for(const [u,v,top] of mastSites){
    const [x,z]=pos(u,v)
    const h=points.filter(p=>Math.hypot(p[0]-x,p[2]-z)<2.4).map(p=>p[1])
    assert(Math.abs(Math.max(...h)-top)<.044)
    assert(Math.min(...h)<(v<-40?41.35:world.terrain(x,z)))
  }
  mastCost.push(points.length/3)
  assert(points.length/3<(level===2?850:1600))
}
const unsigned=new District({at:()=>({b:[changed]})},m.x-60,m.z-60,120,0,1)
hockeyMasts(unsigned)
assert.equal(unsigned.finish().parts.length,0)

function model(level,old){
  const site=old?owner(s,old):m
  const build=old?Object.assign(Object.create(world),{*houses(){yield site}}):world
  const b=new District(build,site.x-.08,site.z-.08,.16,level,1)
  homes(b)
  const {parts,solids,gardenSteps}=b.finish()
  assert(parts.length&&parts.every(q=>q.p.every(Number.isFinite)&&q.n.every(Number.isFinite)))
  if(!old){
    assert(parts.some(q=>q.id==='edenSeats'))
    assert(parts.some(q=>q.id==='urbanGlass'))
    assert(solids.length>=28)
    greeting(b)
    if(!level){
      assert.equal(gardenSteps.length,1)
      viewer.groups.set('centre',{solids,gardenSteps})
    }
  }
  return parts.flatMap(q=>Array.from(q.i,i=>[q.p[3*i]+b.ox,q.p[3*i+1],q.p[3*i+2]+b.oz]))
}
const levels=[0,1,2].map(level=>model(level))
const city=outlook(raw).city
const xyz=i=>[s.x+600+city.position[i*3]/32,city.position[i*3+1]/32,s.z+600+city.position[i*3+2]/32]
const registrations=()=>registeredBuildings(s.i,s.j,p,n,size)
const found=registrations()
assert(found.some(q=>q.first===8428&&q.end===8501&&q.r===null))
assert(found.some(q=>q.first===117425&&q.end===117467&&isHockeyCentre(q.r)))
for(const [a,j] of [[8428,73],[117425,42]]){
  assert.equal(indices(city,a,a+j).length,0)
  p[a]^=1
  try{
    const stale=registrations()
    assert(!stale?.some(q=>isHockeyCentre(q.r)||q.first===8428&&q.r===null))
  }finally{p[a]^=1}
}
const far=blocks([[s.i,s.j,[m.r]]])
const own=Array.from(city.index).filter(j=>j>=n&&city.owner[2*j]===Math.floor(m.x/60)&&
  city.owner[2*j+1]===Math.floor(m.z/60))
const start=own.findIndex(k=>xyz(k).every((v,j)=>Math.abs(v-far.position[j])<.017))
assert(start>=0)
const packed=own.slice(start,start+far.index.length).map(xyz)
assert.equal(packed.length,far.index.length)
for(const [j,i] of far.index.entries())for(let a=0;a<3;a++)
  assert(Math.abs(packed[j][a]-far.position[3*i+a])<.017)
const faces=[...levels,packed].map(q=>q.length/3)
for(const [j,points] of [...levels,packed].entries()){
  assert(Math.abs(Math.max(...points.map(q=>q[1]))-44.18)<.052)
  assert(faces[j]<[8500,7500,1700,820][j])
}

// Recreate the neighbouring ground furniture as well as the building.
// Overlay the archived routes on the current ones, retaining every
// original node, both junctions and the full 1.56 m walking width.
const ground=new District(world,m.x-72,m.z-72,144,0,1)
streetscape(ground)
viewer.groups.set('street',ground.finish())
viewer.apply(1)
let samples=0,turns=0
const blocked=(x,z,prior=null)=>viewer.blocked(...toVilla(x,z).slice(0,2),prior)
const route=[1228324234,1228324235,1228324236]
const lanes=(page,id)=>page.r.find(r=>r[0]===id)
for(const id of route){
  const lane=lanes(s,id),source=lanes(before,id)
  assert.deepEqual(lane,lanes(coarse,id))
  assert.deepEqual(lane.slice(0,7),source.slice(0,7))
  let next=0
  for(let j=0;j<lane[7].length;j+=2){
    const x=lane[7][j],z=lane[7][j+1]
    if(x===source[7][next]&&z===source[7][next+1])next+=2
    else assert(id!==1228324235)
  }
  assert.equal(next,source[7].length)
}
const seen=new Set()
for(const r of world.segments(m.x,m.z,76)){
  if(!route.includes(r.id))continue
  const part=[r.id,r.ax,r.az,r.bx,r.bz].join()
  if(seen.has(part))continue
  seen.add(part)
  assert.equal(r.half,.78)
  for(const [x,z] of [[r.ax,r.az],[r.bx,r.bz]]){
    const [a,t]=uv(x,z)
    if(a<-37||a>60||t<-58||t>-29)continue
    for(let k=0;k<48;k++){
      const angle=k*Math.PI/24
      assert(!blocked(x+r.half*Math.cos(angle),z+r.half*Math.sin(angle)),[r.id,a,t,k].join())
      turns++
    }
  }
  let prior=null
  for(let w=0;w<r.len;w+=.085){
    for(const d of [-r.half,-.6,-.4,-.2,0,.2,.4,.6,r.half]){
      const x=r.ax+r.tx*w-r.tz*d,z=r.az+r.tz*w+r.tx*d
      const [a,t]=uv(x,z)
      if(a<-37||a>60||t<-58||t>-29)continue
      assert(!blocked(x,z,d===0?prior:null),[r.id,a,t,d].join())
      if(d===0)prior=viewer.floor(...toVilla(x,z).slice(0,2),prior)
      samples++
    }
  }
}
assert(samples>13000&&turns>1000)
for(const v of [-39.41,-38.595,-37.78]){
  let prior=null
  for(let i=0;i<=93;i++){
    const [x,z]=pos(-29.45+i*.1,v)
    const y=viewer.floor(...toVilla(x,z).slice(0,2),prior)
    assert(!blocked(x,z,prior),[v,i,prior,y].join())
    assert(prior===null||Math.abs(prior-y)<.38,[v,i,prior,y].join())
    prior=y
  }
  assert(Math.abs(prior+home.alt-36.72)<.03)
}
for(const q of [[-22,-39.8],[-25,-37.39],[-20,-38.595],[5,-43],[-21.1,-52.65],
  [40,-51.08],[-24.25,-54.2],[56,-54.07],[24,-32.65],[43.1,-33.8]]){
  assert(blocked(...pos(...q)),q.join())
}
for(const q of [[-24,-42],[-21.4,-41.13],[0,-54.15],[13,-52.89],[40,-52.12],[51.87,-38.2]]){
  assert(!blocked(...pos(...q)),q.join())
}

if(process.argv.includes('--surfaces')){
  const walkBefore=[...model(0,row(before)),...model(0,lost(before))]
  const farBefore=blocks([[s.i,s.j,[oldEnvelopes(s.i,s.j,p,n).find(q=>q.first===8428).r]]])
  const packedBefore=Array.from(farBefore.index,i=>Array.from(farBefore.position.slice(i*3,i*3+3)))
  let i=0
  for(const k of new Int8Array(p.buffer,p.byteOffset+16*n,size)){
    i+=k
    if(i>=117425&&i<117467)packedBefore.push(xyz(i))
  }
  assert(packedBefore.length>farBefore.index.length&&packedBefore.length%3===0)
  console.log(JSON.stringify({axis:hockeyAxis,edge:hockeyEdge,mastSites,walk:levels[0],packed,walkBefore,packedBefore}))
}else console.log({key,faces,mastCost,samples,turns})
