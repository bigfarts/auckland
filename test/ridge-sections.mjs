import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {Stream} from '../src/auckland/stream.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {treesIn} from '../src/auckland/forest.js'
import {home,toVilla,unpackSheet} from '../src/auckland/archive.js'
import {ridgeSite,ridgePoint,verandaLevel,registerRidges} from '../src/auckland/architecture-ridge-plan.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {archived,owner} from '../scripts/auckland/roof-halls-mesh.mjs'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'

const witness=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):null
const {get,area,world}=district(),key='-2_0',sheet=get(key)
area(-1950,1180,170)
const {p,n,size,raw}=archived(key)
const city=outlook(raw).city
const stripped=unpackSheet(gunzipSync(Buffer.from(readFileSync('Auckland-data/sheets/'+key+'.js','utf8').split('"')[3],'base64')))
const sites=sheet.b.filter(ridgeSite)
assert.equal(sites.length,2)
assert.deepEqual(stripped.b.filter(ridgeSite),sites)
function stats(e){
  const sorted=e.filter(Number.isFinite).sort((a,b)=>a-b)
  const mean=sorted.reduce((x,y)=>x+y,0)/sorted.length
  return [e.length-sorted.length,...[mean,sorted[Math.floor(sorted.length/2)],sorted[Math.floor(sorted.length*.95)]].map(v=>Math.round(1000*v))]
}
function setRow(k,r){
  sheet.b[k]=r
  delete sheet.houses
  delete sheet.houseMasks
  delete sheet.lots
}

for(const r of sites){
  const id=r[0],s=ridgeSite(r),k=sheet.b.indexOf(r),first=s.span[0]
  const live=s.prior.concat(s.more||[])
  for(const detailed of [true,false]){
    const original=detailed?live:s.prior
    const rows=[structuredClone(original)]
    registerRidges(rows,detailed)
    assert.deepEqual(rows[0],r)
    for(const field of [1,2,5,6,9,10,11,12,13]){
      const stale=structuredClone(original)
      if(field===1)stale[1][2]++
      else if(Array.isArray(stale[field]))stale[field].push(1)
      else stale[field]=(stale[field]??0)+1
      const trial=[structuredClone(stale)]
      registerRidges(trial,detailed)
      assert.deepEqual(trial[0],stale)
      assert(!ridgeSite(trial[0]))
    }
  }
  const registered=()=>registeredBuildings(-2,0,p,n,size,[])?.find(q=>q.first===first)
  assert.deepEqual(registered().r,r)
  p[first]^=1
  assert(!registered())
  const old=witness&&outlook(raw).city
  if(old)old.position[first*3]^=1
  p[first]^=1
  const data=witness?.[id]||[]
  // Probe both sides of each measured ridge, clear of chimney, finial,
  // metal folds and the inner edge of the veranda.
  const probes=[]
  for(const [j,[a,h]] of s.section.entries()){
    if(!j)continue
    const [b,t]=s.section[j-1]
    for(const f of [.25,.5,.75])for(const u of [3.35,5.963])
      probes.push([...ridgePoint(s,u,b+(a-b)*f),t+(h-t)*f])
  }
  const samples=probes.concat(data)
  const capture=(level,now)=>{
    const audit=rays(samples,true)
    let tris=0
    if(level===3){
      const q=now?city:old
      audit.mesh(q.position,q.index,-1800,600,1/32)
    }else{
      const row=now?r:live
      setRow(k,row)
      const m=owner(sheet,row)
      const b=new District(world,m.x-.01,m.z-.01,.02,level,2)
      homes(b)
      for(const q of b.finish().parts){
        for(const v of [q.p,q.u,q.n])if(v)assert(v.every(Number.isFinite))
        audit.mesh(q.p,q.i,b.ox,b.oz)
        tris+=q.i.length/3
      }
      setRow(k,r)
      if(now)assert(tris>200&&tris<[11000,6400,1260][level])
    }
    const values=audit.error()
    if(now)assert(Math.max(...values.slice(0,probes.length))<.036,[id,level,values.slice(0,probes.length)])
    if(!witness)return
    const errors=values.slice(probes.length)
    return [stats(errors),stats(errors.filter((_,i)=>data[i][3]))]
  }
  for(const level of [0,1,2,3]){
    const before=witness&&capture(level,false)
    const after=capture(level,true)
    if(!witness)continue
    console.log(id,level,JSON.stringify([before,after]))
    for(let i=0;i<2;i++){
      assert.equal(after[i][0],0)
      assert(after[i][1]<before[i][1])
      assert(after[i][2]<40&&after[i][2]<before[i][2])
    }
  }
}

const solids=[]
for(const ox of [-2040,-1980])for(const oz of [1140,1200]){
  const b=new District(world,ox,oz,60,0,2)
  homes(b)
  treesIn(b)
  streetscape(b)
  solids.push(...b.obstacles)
}
const position={}
const walker=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
  groups:new Map([[1,{solids}]]),reindex:true,ready:[],stats:{compile:0},
  view:{camera:{position}},gardenSteps:{rebuild(){},at(){return -Infinity}}
})
walker.apply()
let steps=0,maximum=0
function route(s,a,b){
  for(const [start,end] of [[a,b],[b,a]]){
    let prev=null
    for(let i=0;i<=100;i++){
      const [u,v]=start.map((x,k)=>x+(end[k]-x)*i/100)
      const point=ridgePoint(s,u,v)
      const [x,z]=toVilla(...point)
      const h=walker.floor(x,z,prev)
      if(prev!==null){
        assert(!walker.blocked(x,z,prev),'Blocked '+[s.id,u,v])
        maximum=Math.max(maximum,Math.abs(h-prev))
      }
      const landing=verandaLevel(...point,world)
      if(landing!==undefined)assert(Math.abs(h+home.alt-landing)<.025,'Step '+[s.id,u,v,h+home.alt,landing])
      position.x=x
      position.z=z
      prev=h
      steps++
    }
  }
}
for(const r of sites){
  const s=ridgeSite(r),c=(s.step[0]+s.step[1])*.5
  for(const d of [-.23,0,.23]){
    route(s,[c+d,-2.64],[c+d,s.front-.335])
    if(s.rear)route(s,[9.42,17.294+d],[s.rear[1]+.345,17.294+d])
  }
  assert.equal(verandaLevel(...ridgePoint(s,c,1),{at:()=>({b:[]})}),undefined)
  for(const p of [[c,s.front],[s.left+.39,s.edge],[s.right-.39,s.edge]])
    assert(walker.blocked(...toVilla(...ridgePoint(s,...p)).slice(0,2)))
}
console.log('MOTAT',steps,'walk samples, largest step',maximum)
assert(maximum<.221)
