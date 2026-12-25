// Offline replay of signed centreline, walk, seal and guide corrections.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {unpackSheet,toVilla} from '../src/auckland/archive.js'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {pathSurveys} from '../src/auckland/streetscape-measured-paths.js'
import {fitSurveyRuns,fitGuideRuns} from '../src/auckland/streetscape-path-fit.js'
import {streetAxes} from '../src/auckland/streetscape-axes.js'
import {accessPaths,frontagePlan} from '../src/auckland/streetscape-access.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'

const read=key=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+key+'.js',import.meta.url),'ascii').split('"')[3],'base64'))
const row=(s,id)=>s.r.find(r=>r[0]===id)
const {world,area,get}=district()
const app=Object.assign(Object.create(Stream.prototype),{
  world,groups:new Map(),traffic:{used:false},trains:{},marina:{},
  gardenSteps:{at:()=>-Infinity},obstacles:new Map()
})
const guide=JSON.parse(read('guide'))
const originals=new Map()
for(const [key,plan] of Object.entries(streetAxes)){
  const raw=read('sheets/'+key)
  // Isolate only this revision. Earlier changes may own the same seal.
  assert.equal(pathSurveys[key],plan)
  delete pathSurveys[key]
  let original
  try{original=unpackSheet(raw)}finally{pathSurveys[key]=plan}
  originals.set(key,original)
  const make=()=>structuredClone({r:original.r,c:original.c})
  const [a,b]=plan.rings.at(-1),last=plan.ways.at(-1)[0]
  for(const damage of [
    s=>row(s,last)[7][1]++,
    s=>s.r.push(row(s,last).slice()),
    s=>s.c[a][b][2]++
  ]){
    const stale=make()
    damage(stale)
    const prior=structuredClone(stale)
    assert(!fitSurveyRuns(stale,plan))
    assert.deepEqual(stale,prior)
  }
  const trial=make(),s=get(key),worker=unpackSheet(raw,true)
  assert(fitSurveyRuns(trial,plan))
  assert(!fitSurveyRuns(trial,plan))
  for(const [id] of plan.ways){
    assert.deepEqual(row(s,id),row(trial,id))
    assert.deepEqual(row(worker,id),row(trial,id))
  }
  for(const [i,j] of plan.rings){
    const p=trial.c[i][j]
    assert.deepEqual(s.c[i][j],p)
    assert.deepEqual(worker.c[i][j],p)
    assert.deepEqual(p.slice(0,2),p.slice(-2))
  }
  const [slot]=plan.guide.at(-1)
  const stale={roads:guide.roads.slice(),roadNames:guide.roadNames}
  stale.roads[slot]=structuredClone(stale.roads[slot])
  stale.roads[slot][1][0]++
  const copy=plan.guide.map(([i])=>stale.roads[i][1].slice())
  fitGuideRuns(stale,{[key]:plan})
  assert.deepEqual(plan.guide.map(([i])=>stale.roads[i][1]),copy)
  fitGuideRuns(guide,{[key]:plan})
  for(const [i,,,,next] of plan.guide)assert.deepEqual(guide.roads[i][1],next)
}
const total={walks:0,links:0,overlap:0,step:0}
function check(x,z,prev){
  const [u,v]=toVilla(x,z),h=app.floor(u,v,prev)
  assert(Number.isFinite(h)&&!app.blocked(u,v,h),'blocked '+[x,z])
  if(prev!=null)total.step=Math.max(Math.abs(h-prev),total.step)
  total.walks++
  return h
}
function traverse(ax,az,bx,bz,side){
  const count=Math.ceil(Math.hypot(bx-ax,bz-az)/.2)
  const samples=[]
  for(let i=0;i<=count;i++){
    const x=ax+(bx-ax)*i/count,z=az+(bz-az)*i/count
    if(!side(x,z))continue
    samples.push([x,z])
  }
  for(const path of [samples,samples.slice().reverse()]){
    let prior
    for(const [x,z] of path)prior=check(x,z,prior)
  }
}
function shared(s,id,ids){
  const p=row(s,id)[7],v=new Set()
  for(let i=0;i<p.length;i+=2)v.add(p[i]+','+p[i+1])
  for(const other of ids){
    const q=row(s,other)[7]
    assert(q.some((x,i)=>!(i&1)&&v.has(x+','+q[i+1])),id+' lost '+other)
    total.links++
  }
}

{
  const key='-2_-14',s=get(key),way=61698830,walk=1305366623
  const x=-1468,z=-16165,r=145
  area(x,z,r+65)
  shared(s,way,[1443730382,1443130048,832226925,832226926,1305366622])
  shared(s,walk,[118100113,118003899,1443730382,1443130048])
  const before={at:()=>originals.get(key)}
  let count=0
  for(const q of world.segments(x,z,r+16)){
    if(![way,walk,832226925,832226926].includes(q.id))continue
    traverse(q.ax,q.az,q.bx,q.bz,(u,v)=>{
      if(Math.hypot(x-u,z-v)>r)return false
      const d=sealDistance(world,u,v)
      if(q.id===walk){
        if(sealDistance(before,u,v)<0)total.overlap++
        assert(d>.70,'walk on road '+[u,v,d])
        count++
      }else assert(d< -1.8,'road on verge '+[u,v,d])
      assert(!trunkInPath(u,v,u,v,.42,world))
      return true
    })
  }
  assert(count>2900&&total.overlap>340)
  // Measured median, live road either side, and clear passage around its tip.
  assert(sealDistance(world,-1404,-16104)>.2)
  assert(sealDistance(world,-1400,-16090)>1)
  for(const p of [[-1408.4,-16096],[-1394.6,-16094],[-1400,-16083]])assert(sealDistance(world,...p)<-1.5)
  for(const [u,v] of [[-1501.8,-16219],[-1506.4,-16182],[-1439.9,-16136.5]]){
    const hit=world.roadAt(u,v,1.1,q=>q.id===way,true)
    assert(hit&&hit.d<.65,'misaligned centre '+[u,v,hit?.d])
  }
  const block=new District(world,x-r,z-r,2*r,0,1)
  const drives=accessPaths(block,6).filter(p=>p.drive&&!p.joined&&Math.hypot(p.bx-x,p.bz-z)<r&&
    world.roadAt(p.bx,p.bz,12,q=>[way,832226925,832226926].includes(q.id),true))
  assert(drives.length>=6)
  for(const p of drives)assert(sealDistance(world,p.bx,p.bz)<.2)
  const homes=[...world.houses(x,z,r)].filter(m=>frontagePlan(block,m)?.paths?.length)
  assert(homes.length>=53)
}
assert(total.step<.137)
console.log('Street axes',total)
