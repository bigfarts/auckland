// node test/dugouts.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {footprint} from '../src/survey/geometry.js'
import {blocks,outlook} from '../src/auckland/outlook-build.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {compactTerraces,previousTerrace} from '../src/auckland/architecture-compact-terraces.js'
import {dugoutPages,dugoutPlan} from '../src/auckland/architecture-dugout-plan.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {toVilla,unpackSheet} from '../src/auckland/archive.js'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {Stream} from '../src/auckland/stream.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {archived,indices,owner} from '../scripts/auckland/roof-halls-mesh.mjs'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'

const {world,area,get}=district()
const key='11_4',s=get(key),{raw,n,size,p}=archived(key)
area(13350,5800,218)
const city=outlook(raw).city
const registration=()=>registeredBuildings(s.i,s.j,p,n,size)
const prior=[]
let i=0
for(const k of new Int8Array(p.buffer,p.byteOffset+16*n,size))prior.push(i+=k)
const xyz=i=>[s.x+600+city.position[i*3]/32,city.position[i*3+1]/32,s.z+600+city.position[i*3+2]/32]
const bytes=gunzipSync(Buffer.from(readFileSync('Auckland-data/sheets/'+key+'.js','utf8').split('"')[3],'base64'))
const coarse=unpackSheet(bytes)
const path=Object.assign(Object.create(Stream.prototype),{world,marina:{},obstacles:new Map(),
  traffic:{used:false},trains:{},view:{camera:{position:{x:0,y:0,z:0}}},gardenSteps:{at:()=>-Infinity,rebuild(){}},
  stats:{compile:0},ready:[],reindex:true,groups:new Map()})
const blocked=(x,z)=>path.blocked(...toVilla(x,z).slice(0,2))
for(let i=110;i<=111;i++)for(let j=48;j<=49;j++){
  const b=new District(world,i*120,j*120,120,0,1)
  homes(b)
  streetscape(b)
  path.groups.set(i*8192+j,{solids:b.finish().solids})
}
path.apply(1)
let free=0
function walk(m,level=0,before=false){
  const rows=before?Object.assign(Object.create(world),{*houses(){yield m}}):world
  const b=new District(rows,m.x-.08,m.z-.08,.16,level,1)
  homes(b)
  const {parts}=b.finish()
  assert(parts.length&&parts.every(q=>q.p.every(Number.isFinite)&&q.n.every(Number.isFinite)))
  if(!before){
    assert.equal(b.obstacles.length,2)
    if(level===0)assert(parts.some(q=>q.id==='roof'))
  }
  return parts.flatMap(q=>Array.from(q.i,i=>[q.p[i*3]+b.ox,q.p[i*3+1],q.p[i*3+2]+b.oz]))
}

const report={}
for(const site of dugoutPages[key].sites){
  const {source,span:[first,count]}=site,id=source[0]
  const m=[...world.houses(13350,5800,154)].find(q=>q.id===id)
  assert.deepEqual(previousTerrace(key,m.r),source)
  assert.equal(dugoutPlan(m.r),site)
  const plan=footprint(m.r,s)
  assert(plan&&plan.stamp!==footprint(source,s).stamp&&plan.kind===11)
  const base=plan.base,peak=base+plan.height
  for(const change of [q=>q[1][2]++,q=>q[2]++,q=>q[4]++,q=>q[5]++,q=>q[6]++,q=>q[9]='new']){
    const a=structuredClone(source),b=structuredClone(m.r)
    change(a)
    change(b)
    const keep=[a]
    compactTerraces(s.i,s.j,keep)
    assert.equal(keep[0],a)
    assert(!dugoutPlan(b))
  }
  const find=()=>registration()?.find(q=>q.first<first+count&&q.end>first)
  const row=find()
  assert(row&&row.first===first&&row.end===first+count&&dugoutPlan(row.r)===site)
  p[first]^=1
  try{assert(!find())}
  finally{p[first]^=1}
  assert(!indices(city,first,first+count).length)
  const far=blocks([[s.i,s.j,[row.r]]])
  const farIdx=Array.from(city.index).filter(j=>j>=n&&city.owner[2*j]===Math.floor(m.x/60)&&
    city.owner[2*j+1]===Math.floor(m.z/60))
  // A second cover shares the same 60 m cell. Match the complete sequence
  // of quantised vertices instead of relying on the cell ID alone.
  const firstVertex=Array.from(far.position.slice(0,3))
  const offset=farIdx.findIndex(k=>xyz(k).every((v,j)=>Math.abs(v-firstVertex[j])<.017))
  assert(offset>=0)
  const packed=farIdx.slice(offset,offset+far.index.length).map(xyz)
  for(const [j,i] of far.index.entries())for(let a=0;a<3;a++)
    assert(Math.abs(packed[j][a]-far.position[3*i+a])<.017)
  const levels=[0,1,2].map(level=>walk(m,level))
  for(const points of [...levels,packed]){
    assert(points.length&&points.length/3<=(points===packed?200:350))
    const top=Math.max(...points.map(p=>p[1]))
    assert(Math.abs(top-peak)<.051)
  }
  const old=owner(s,source)
  const packedBefore=prior.filter(i=>i>=first&&i<first+count).map(xyz)
  assert(packedBefore.length&&packedBefore.length%3===0)
  report[id]={walk:levels[0],packed,walkBefore:walk(old,0,true),packedBefore}
  assert.deepEqual(coarse.b.find(q=>q[0]===id),m.r)
  const {axis:[x,z,a],back,half}=site
  const c=Math.cos(a),d=Math.sin(a)
  const point=(u,v)=>[x+c*u-d*v,z+d*u+c*v]
  for(let h=-10;h<=10;h++){
    const u=h*half*.094
    for(const v of [back,.096])assert(blocked(...point(u,v)),[id,u,v].join())
    for(const v of [.63,1.15,1.73]){
      assert(!blocked(...point(u,v)),[id,u,v].join())
      free++
    }
    const lane=world.roadAt(...point(u,back),2,r=>r.id===1182155692)
    assert(lane&&!blocked(lane.x,lane.z),[id,u,lane?.d].join())
  }
  for(const level of [0,1]){
    const b=new District(world,x-60,z-60,120,level,1)
    for(const t of correctedTrees(b))
      assert(Math.hypot(t.x-m.x,t.z-m.z)>2.3)
    assert(site.crown-groundAt(b,...point(0,1.5))>2.35)
  }
}
assert.equal(Object.keys(report).length,6)
if(process.argv.includes('--surfaces'))console.log(JSON.stringify({report,sites:dugoutPages[key].sites}))
else console.log('Lloyd Elsmore',free,'open positions, all six roof meshes registered.')
