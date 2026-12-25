// node test/turf-lights.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {raw} from './terrace-rays.mjs'
import {fitMeasuredPaths} from '../src/auckland/streetscape-measured-paths.js'
import {toVilla,unpackSheet} from '../src/auckland/archive.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {turfLights,turfMasts} from '../src/auckland/streetscape-turf-lights.js'

const {world,area,get}=district(),totals=[0,0,0],byBlock=new Map(),replay=[]
const path=Object.assign(Object.create(Stream.prototype),{world,marina:{},obstacles:new Map(),
  traffic:{used:false},trains:{},view:{camera:{position:{x:0,y:0,z:0}}},gardenSteps:{at:()=>-Infinity,rebuild(){}},
  stats:{compile:0},ready:[],reindex:true,groups:new Map()})
const blocked=(x,z)=>path.blocked(...toVilla(x,z).slice(0,2))

// The two inner lanes share all four mapped junctions with the
// outer loop. Bind them as one change in both worker and near data.
const bytes=raw('sheets','11_4')
const original=JSON.parse(bytes.subarray(-bytes.readUInt32LE(16)))
const ids=[1182155692,1182155694,1182155695]
const hosts={r:original.r.filter(q=>ids.includes(q[0]))}
assert.equal(hosts.r.length,3)
const fitted=structuredClone(hosts)
assert(fitMeasuredPaths(fitted.r,11,4,fitted))
assert(!fitMeasuredPaths(fitted.r,11,4,fitted))
for(const id of ids){
  const changed=structuredClone(hosts)
  changed.r.find(r=>r[0]===id)[7][0]++
  const prior=structuredClone(changed)
  assert(!fitMeasuredPaths(changed.r,11,4,changed))
  assert.deepEqual(changed,prior)
}
const sheet=get('11_4')
const worker=unpackSheet(raw('sheets','11_4'),true,null,sheet.mesh)
for(const r of fitted.r){
  const old=hosts.r.find(q=>q[0]===r[0])
  assert.equal(old[2],r[2])
  assert.deepEqual(old[7].slice(0,2),r[7].slice(0,2))
  assert.deepEqual(old[7].slice(-2),r[7].slice(-2))
  for(const s of [sheet,worker]){
    assert.deepEqual(s.r.find(q=>q[0]===r[0]),r)
  }
}

function walkLanes(){
  const visits=[]
  const keys=new Set()
  for(const r of fitted.r){
    if(r[0]===ids[0])continue
    const p=r[7],half=r[2]*.005
    for(let k=2;k<p.length;k+=2){
      const x=sheet.x+p[k-2]*.05,z=sheet.z+p[k-1]*.05
      const dx=(p[k]-p[k-2])*.05,dz=(p[k+1]-p[k-1])*.05
      const len=Math.hypot(dx,dz),n=Math.ceil(len/.25)
      for(let j=0;j<=n;j++)for(const t of [-.8,0,.8]){
        const a=x+dx*j/n-dz*half*t/len,b=z+dz*j/n+dx*half*t/len
        visits.push([a,b])
        for(let u=Math.floor((a-3)/60);u<=Math.floor((a+3)/60);u++)
        for(let v=Math.floor((b-3)/60);v<=Math.floor((b+3)/60);v++)keys.add(u+','+v)
      }
    }
  }
  area(13340,5800,250)
  path.groups.clear()
  for(const key of keys){
    const [i,j]=key.split(',').map(Number)
    const b=new District(world,i*60,j*60,60,0,1)
    streetscape(b)
    const {solids}=b.finish()
    path.groups.set(i*8192+j,{solids})
  }
  path.reindex=true
  path.apply(1)
  for(const [x,z] of visits)assert(!blocked(x,z),[x,z])
  return visits.length
}

let clear=0,clearance=Infinity,checked=0
for(const site of turfLights){
  const {x,z,banks,grade,check}=site
  area(x,z,182)
  const sheet=world.at(x,z)
  assert(check(sheet))
  const stale={...sheet,a:sheet.a.filter(([k])=>k!==4)}
  assert(!check(stale))
  const section=level=>new District(world,x-.125,z-.125,.25,level,1)
  for(const level of [0,1,2]){
    const b=section(level)
    assert(Math.abs(groundAt(b,x,z)-grade)<.13)
    turfMasts(b)
    const {solids,parts}=b.finish()
    assert.equal(solids.length,1)
    assert(Math.hypot(solids[0][0]-x,solids[0][1]-z)<.001)
    assert(parts.every(p=>p.p.every(Number.isFinite)&&p.n.every(Number.isFinite)))
    const ys=parts.flatMap(p=>Array.from(p.i,i=>p.p[i*3+1]))
    const top=Math.max(...ys)
    assert(Math.abs(top-banks[0][0])<.02)
    assert(Math.min(...ys)<groundAt(b,x,z)-.16)
    totals[level]+=ys.length/3
    if(!level){
      const tile=Math.floor(x/60)+'_'+Math.floor(z/60)
      byBlock.set(tile,(byBlock.get(tile)??0)+ys.length/3)
      replay.push({...site,top})
    }
  }
  for(const fields of [{at:()=>stale},{roadAt:()=>true},{blocked:()=>true}]){
    const b=section(0)
    b.region=Object.assign(Object.create(world),fields)
    turfMasts(b)
    assert(!b.obstacles.length&&!b.canopyLights?.length&&!b.finish().parts.length)
  }
  const raised=section(0)
  raised.ground=()=>grade+4
  turfMasts(raised)
  assert(!raised.finish().parts.length)
  if(process.argv.includes('--model'))continue
  for(const t of correctedTrees(new District(world,x-5,z-5,10,0,1))){
    assert(Math.hypot(t.x-x,t.z-z)>1.5,'tree against shaft '+[x,z])
  }
  // Recreate the actual street tiles on both sides of an ownership
  // seam. One blocking foot, no duplicate poles or top fixtures.
  let feet=0,shafts=0
  path.groups.clear()
  for(let i=Math.floor((x-4)/60);i<=Math.floor((x+4)/60);i++)
  for(let j=Math.floor((z-4)/60);j<=Math.floor((z+4)/60);j++){
    const b=new District(world,i*60,j*60,60,0,1)
    streetscape(b)
    const {solids,parts}=b.finish()
    path.groups.set(i*8192+j,{solids})
    for(const [u,v] of solids)if(Math.hypot(u-x,v-z)<.31)feet++
    let high=false
    for(const {p} of parts)for(let k=0;k<p.length;k+=3){
      if(p[k+1]>banks[0][0]-.57&&Math.hypot(p[k]+b.ox-x,p[k+2]+b.oz-z)<3.8)high=true
    }
    if(high)shafts++
  }
  assert.equal(feet,1)
  assert.equal(shafts,1)
  path.reindex=true
  path.apply(1)
  assert(blocked(x,z))
  for(const q of world.segments(x,z,9)){
    const t=Math.max(0,Math.min(q.len,(x-q.ax)*q.tx+(z-q.az)*q.tz))
    const a=q.ax+t*q.tx,c=q.az+t*q.tz,d=Math.hypot(x-a,z-c)
    if(d>q.half+4)continue
    clearance=Math.min(clearance,d-q.half)
    assert(d-q.half>.27)
    for(const side of [-.8,0,.8]){
      const u=a-side*q.tz*q.half,v=c+side*q.tx*q.half
      if(!blocked(u,v))clear++
      checked++
    }
  }
}
assert.equal(replay.length,35)
assert(new Set(turfLights.map(r=>r.way)).size===8)
assert(totals.every(n=>n<6100)&&Math.max(...byBlock.values())<1280)
if(process.argv.includes('--model'))console.log(JSON.stringify(replay))
else {
  assert(checked>50&&clear===checked)
  console.log({walks:walkLanes(),sites:replay.length,totals,maxPerBlock:Math.max(...byBlock.values()),clear,checked,clearance})
}
