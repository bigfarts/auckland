// node test/hockey-shed.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {blocks,outlook} from '../src/auckland/outlook-build.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {compactTerraces,previousTerrace} from '../src/auckland/architecture-compact-terraces.js'
import {hockeyShedPages,isHockeyShed,shedAxis,shedCourt} from '../src/auckland/architecture-hockey-shed-plan.js'
import {hockeyAxis,hockeyPoint as pos} from '../src/auckland/architecture-hockey-centre-plan.js'
import {hockeyApron} from '../src/auckland/architecture-hockey-apron.js'
import {serviceMast} from '../src/auckland/streetscape-hockey-masts.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla,unpackSheet} from '../src/auckland/archive.js'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {archived,indices,owner} from '../scripts/auckland/roof-halls-mesh.mjs'

const {world,area,get}=district()
const key='-4_-11',s=get(key),{raw,n,size,p}=archived(key)
const {source,span:[first,count]}=hockeyShedPages[key].sites[0]
const bytes=gunzipSync(Buffer.from(readFileSync('Auckland-data/sheets/'+key+'.js','utf8').split('"')[3],'base64'))
const coarse=unpackSheet(bytes)
const r=s.b.find(q=>q[0]===source[0]),m=owner(s,r)
area(m.x,m.z,164)
assert.deepEqual(previousTerrace(key,r),source)
assert.deepEqual(r,coarse.b.find(q=>q[0]===source[0]))
assert(isHockeyShed(r)&&shedCourt(s)&&shedCourt(coarse))
for(const change of [q=>q[1][1]++,q=>q[2]++,q=>q[4]++,q=>q[5]++,q=>q[6]=4]){
  const old=structuredClone(source),current=structuredClone(r)
  change(old)
  change(current)
  const rows=[old]
  compactTerraces(s.i,s.j,rows)
  assert(rows[0]===old&&!isHockeyShed(current))
}

function walk(level,old=false){
  const a=old?owner(s,source):m
  const build=old?Object.assign(Object.create(world),{*houses(){yield a}}):world
  const b=new District(build,a.x-.1,a.z-.1,.2,level,1)
  homes(b)
  const {parts}=b.finish()
  assert(parts.length&&parts.every(q=>q.p.every(Number.isFinite)&&q.n.every(Number.isFinite)))
  return parts.flatMap(q=>Array.from(q.i,i=>[q.p[i*3]+b.ox,q.p[i*3+1],q.p[i*3+2]+b.oz]))
}
const levels=[walk(0),walk(1),walk(2)]
const city=outlook(raw).city
const find=()=>registeredBuildings(s.i,s.j,p,n,size)?.find(q=>q.first<first+count&&q.end>first)
const row=find()
assert(row&&row.first===first&&row.end===first+count&&isHockeyShed(row.r))
p[first]^=1
try{assert(!find())}
finally{p[first]^=1}
assert.equal(indices(city,first,first+count).length,0)
const xyz=i=>[s.x+600+city.position[i*3]/32,city.position[i*3+1]/32,s.z+600+city.position[i*3+2]/32]
const far=blocks([[s.i,s.j,[row.r]]])
const own=Array.from(city.index).filter(j=>j>=n&&city.owner[2*j]===Math.floor(m.x/60)&&
  city.owner[2*j+1]===Math.floor(m.z/60))
const start=own.findIndex(i=>xyz(i).every((v,j)=>Math.abs(v-far.position[j])<.017))
assert(start>=0)
const packed=own.slice(start,start+far.index.length).map(xyz)
for(const [j,i] of far.index.entries())for(let a=0;a<3;a++)
  assert(Math.abs(packed[j][a]-far.position[3*i+a])<.017)
for(const points of [...levels,packed]){
  assert(Math.abs(Math.max(...points.map(p=>p[1]))-36.63)<.04)
  assert(points.length/3<190)
}
const [X,Z,t]=hockeyAxis,c=Math.cos(t),d=Math.sin(t)
function lamp(level,page=s){
  const worldAt=Object.assign(Object.create(world),{at:()=>page})
  const b=new District(worldAt,m.x-17,m.z-17,34,level,1)
  serviceMast(b)
  const {parts,solids}=b.finish()
  if(page!==s)return parts.length
  const vertices=parts.flatMap(q=>Array.from(q.i,i=>[q.p[i*3]+b.ox,q.p[i*3+1],q.p[i*3+2]+b.oz]))
  assert.equal(solids.length,1)
  assert(Math.abs(Math.max(...vertices.map(q=>q[1]))-57.68)<.04)
  return vertices.length/3
}
const mast=[lamp(0),lamp(1),lamp(2)]
function paving(page){
  const path=[]
  const g={save(){},restore(){},transform(){},beginPath(){},moveTo(x,z){path.push([x,z])},
    lineTo(x,z){path.push([x,z])},closePath(){},fill(){}}
  hockeyApron(g,'concrete',null,0,page)
  return path
}
const polygon=paving(s)
assert.deepEqual(paving(coarse),polygon)
assert(polygon.some(([u])=>u>77))
const changed={...s,r:structuredClone(s.r)}
changed.r.find(q=>q[0]===999818145)[7][0]++
assert(!shedCourt(changed)&&!lamp(0,changed))
assert(paving(changed).every(([u])=>u<61))

const viewer=Object.assign(Object.create(Stream.prototype),{world,marina:{},obstacles:new Map(),
  traffic:{used:false},trains:{},view:{camera:{position:{x:0,y:0,z:0}}},gardenSteps:{rebuild(){}},
  stats:{compile:0},ready:[],reindex:true,groups:new Map()})
const ground=new District(world,m.x-28,m.z-28,56,0,1)
streetscape(ground)
viewer.groups.set('shed',ground.finish())
viewer.apply(1)
const blocked=(x,z)=>viewer.blocked(...toVilla(x,z).slice(0,2))
for(const q of [[70.61,-55.06],[67,-50],[76.5,-45],[72,-47.8]])assert(blocked(...pos(...q)),q.join())
for(const q of [[64.52,-47],[72,-52.74],[78.18,-47.97],[75.3,-42.92]])assert(!blocked(...pos(...q)),q.join())
let samples=0
for(const lane of world.segments(m.x,m.z,29)){
  if(![1228324234,1228324236,999818143,999818145].includes(lane.id))continue
  const {ax,az,tx,tz,half,len}=lane
  for(let a=0;a<len;a+=.15)for(const b of [-half,-half*.55,0,half*.55,half]){
    const x=ax+tx*a-tz*b,z=az+tz*a+tx*b
    const u=(x-X)*c+(z-Z)*d,v=(z-Z)*c-(x-X)*d
    if(u<56||u>82||v< -61||v> -34)continue
    assert(!blocked(x,z),[lane.id,u,v].join())
    samples++
  }
}
assert(samples>1500)
if(process.argv.includes('--surfaces')){
  const prior=[]
  let i=0
  for(const k of new Int8Array(p.buffer,p.byteOffset+16*n,size)){
    i+=k
    if(i>=first&&i<first+count)prior.push(xyz(i))
  }
  assert(prior.length&&prior.length%3===0)
  console.log(JSON.stringify({axis:hockeyAxis,shedAxis,walk:levels[0],walkBefore:walk(0,true),packed,
    packedBefore:prior,polygon}))
}else console.log({samples,mast,faces:levels.map(q=>q.length/3),packed:packed.length/3})
