// Offline replay of signed centreline, walk, seal and guide corrections.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {unpackSheet,toVilla} from '../src/auckland/archive.js'
import {District} from '../src/auckland/batch.js'
import {vergeLanes} from '../src/auckland/streetscape-verge.js'
import {cartography,nearestStreet} from '../src/auckland/cartography.js'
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
{
  const key='15_18',s=get(key),te=460139113,twin=460139116,paka=460139110,papa=629450344
  const x=19015,z=22077,r=174,ids=[te,twin,paka,papa]
  area(x,z,r+65)
  shared(s,te,[paka,twin])
  shared(s,twin,[paka,papa,460139109,460139117,634041279])
  assert.deepEqual(row(s,paka),row(originals.get(key),paka))
  // Keep the eastern clip and the neighbouring sheet coincident.
  assert.deepEqual(row(s,twin)[7].slice(-8),row(originals.get(key),twin)[7].slice(-8))
  const mapped=cartography(guide)
  for(const [x,z,a,b] of [[19089,22026,20881,20884],[19016,22018,29866,20884]]){
    for(const slot of [a,b]){
      const p=guide.roads[slot][1]
      assert(p.some((v,i)=>!(i&1)&&v===x&&p[i+1]===z))
    }
  }
  // Opposed gutter controls on the narrower arm, both wider approaches
  // and the curve. Check the axis, each seal edge and the map label.
  for(const [id,x,z,span] of [
    [twin,18888.13,22063.20,6],[twin,18903.35,22058.22,6.10],
    [twin,18965.32,22032.13,8.05],[twin,18980.54,22027.18,7.95],
    [twin,19049.94,22020.62,8],[twin,19103.35,22028.53,8],
    [te,19025,22133.33,8],[te,19058.80,22121.01,8.05],
    [te,19072.76,22104.80,7.95],[te,19083.67,22062.82,7.90]
  ]){
    const hit=world.roadAt(x,z,.25,q=>q.id===id,true)
    assert(hit,'missed measured centre '+[id,x,z])
    const {tx,tz,name}=hit.road
    for(const d of [span/2,-span/2]){
      const edge=sealDistance(world,x+tz*d,z-tx*d)
      assert(Math.abs(edge)<.25,'misaligned kerb '+[x,z,d,edge])
    }
    assert.equal(nearestStreet(mapped,x,z,2)?.name,name)
  }
  const prior=district().world
  prior.tiles.set(key,originals.get(key))
  // Bound the comparison by the measured reach on each arm.
  const inside=(x,z)=>x>=18866&&x<=19136&&z>=21990&&z<=22180
  let overlaps=0,walks=0
  for(const q of prior.segments(x,z,200)){
    if(!ids.includes(q.id))continue
    for(const {ax,az,bx,bz} of vergeLanes(q)){
      const n=Math.ceil(Math.hypot(bx-ax,bz-az)/.2)
      for(let i=0;i<=n;i++){
        const u=ax+(bx-ax)*i/n,v=az+(bz-az)*i/n
        if(inside(u,v)&&sealDistance(prior,u,v)<0)overlaps++
      }
    }
  }
  for(const q of world.segments(x,z,200)){
    if(!ids.includes(q.id))continue
    traverse(q.ax,q.az,q.bx,q.bz,(u,v)=>{
      if(!inside(u,v))return false
      assert(sealDistance(world,u,v)<-1.9)
      return true
    })
    for(const {ax,az,bx,bz,half} of vergeLanes(q)){
      traverse(ax,az,bx,bz,(u,v)=>{
        if(!inside(u,v))return false
        assert(sealDistance(world,u,v)>half+.38,'walk overlaps seal '+[u,v])
        assert(!trunkInPath(u,v,u,v,.42,world))
        walks++
        return true
      })
    }
  }
  assert(overlaps>=400&&walks>6500)
  total.overlap+=overlaps
  const b=new District(world,x-r,z-r,2*r,0,1)
  const homes=[...world.houses(x,z,r)].filter(m=>frontagePlan(b,m)?.paths?.length)
  assert(homes.length>=57)
  const drives=accessPaths(b,6).filter(p=>p.drive&&!p.joined&&Math.hypot(p.bx-x,p.bz-z)<r&&
    world.roadAt(p.bx,p.bz,12,q=>[te,twin].includes(q.id),true))
  assert(drives.length>=10)
  for(const p of drives)assert(sealDistance(world,p.bx,p.bz)<.2)
  const west=drives.filter(p=>p.bx<18926&&p.bz<22070)
  assert(west.length>=3)
  for(const p of west)assert(sealDistance(world,p.bx,p.bz)<-.10)
  const home=[...world.houses(18967,21886,15)].find(m=>m.id===-179293466166)
  const garage=frontagePlan(b,home).drive
  assert(garage?.fullPaving&&garage.half===1.56)
  assert(Math.hypot(garage.bx-18990.75,garage.bz-21884.22)<.02)
}
{
  // The guide is assembled before either terrain sheet is required.
  // Verify all branches, including the unnamed service drive.
  const mapped=cartography(guide)
  for(const [x,z,slots] of [
    [19272,21993,[20884,30092]],[19295,21970,[20884,30091]],
    [19213,22026,[20884,30091]],[19358,21898,[20884,29867,42922]],
    [19378,21875,[20884,29870]],[19388,21861,[29870,29872]],
    [19390,21720,[29870,29872]]
  ]){
    for(const slot of slots)assert(guide.roads[slot][1].some((u,i,p)=>!(i%2)&&u===x&&p[i+1]===z))
  }
  for(const [x,z,name]of [
    [19345.9,21911.1,'Twin Parks Rise'],[19393.1,21830,'Twin Parks Rise'],
    [19319,21871,'Melgran Avenue'],[19250,21967,'Captain Rings Drive'],
    [19309,21982,'Arawai Terrace'],[19411,21869,'Huahua Crescent']
  ])assert.equal(nearestStreet(mapped,x,z,2)?.name,name)
}
assert(total.step<.137)
console.log('Street axes',total)
