// The same worker geometry, obstacle index and streamed walker as the viewer.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {streetParking} from '../src/auckland/parking.js'
import {treesIn} from '../src/auckland/forest.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {Stream} from '../src/auckland/stream.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {publicSteps} from '../src/auckland/streetscape-public-steps.js'
import {courtFlight,flight} from '../src/auckland/architecture-court-flight.js'
import {retailWalk,insideArcade} from '../src/auckland/architecture-walk.js'
import {laneStamp} from '../src/auckland/architecture-plan-stamp.js'
import profiles from '../src/auckland/streetscape-public-step-data.js'

const {world,area,get}=district(),eye={x:0,z:0}
const app=Object.assign(Object.create(Stream.prototype),{
  world,groups:new Map(),marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
  gardenSteps:new GardenSteps(),view:{camera:{position:eye}},ready:[],stats:{compile:0}
})
let probes=0,worst=0,count=0,risers=0,rails=0
const issues=new Set()
function block(x,z,size=60){
  return new District(world,Math.floor(x/size)*size,Math.floor(z/size)*size,size,size===60?0:1,1)
}

function load(courses){
  app.groups.clear()
  for(const course of courses)for(const [x,z] of course){
    const key=Math.floor(x/60)+'_'+Math.floor(z/60)
    if(app.groups.has(key))continue
    const b=block(x,z)
    for(const build of [homes,streetscape,streetParking])build(b)
    treesIn(b,true)
    app.groups.set(key,{solids:b.obstacles,gardenSteps:b.gardenSteps})
  }
  app.reindex=true
  app.apply(1)
}

function walk(id,courses){
  load(courses)
  for(const line of courses)for(const points of [line,[...line].reverse()]){
    let prior
    for(const [x,z,expected] of points){
      const [u,v]=toVilla(x,z)
      const foot=app.floor(u,v,prior)
      if(prior!=null){
        if(app.blocked(u,v,prior))issues.add(id+' obstruction')
        const d=Math.abs(foot-prior)
        if(d>.2)issues.add(id+' abrupt transition')
        worst=Math.max(worst,d)
      }
      if(expected!=null&&Math.abs(foot+home.alt-expected)>.002)issues.add(id+' height')
      probes++
      prior=foot
      eye.x=u
      eye.z=v
    }
  }
}

const sheet=get('-1_-16')
assert(courtFlight(sheet))
assert(!courtFlight({...sheet,r:sheet.r.filter(r=>r[0]!==775440809)}))
assert(!courtFlight({...sheet,b:sheet.b.filter(r=>r[0]!==-775440808)}))
const {x,z,tx,tz}=flight
const pt=(t,v)=>[x+t*tx+v*tz,z+t*tz-v*tx]
area(x,z,270)
const shop=[...world.houses(x,z,36)].find(m=>m.id===-775440808)
assert.equal(retailWalk(shop,world).arcade,flight)
assert(insideArcade(shop,...pt(3,-3.83),.22,world))
assert(!insideArcade(shop,...pt(3,-5.45),.22,world))
const routes=[-4.49,-3.841,-3.134,-2.55,-1.98,-1.371,-.629,0].map(v=>{
  const line=[]
  for(let j=-55;j<=248;j++){
    const t=j*.05
    const h=t>=1.24&&t<=5.4?14.206+.145*Math.min(14,Math.floor((t-.013)/.302)):null
    line.push([...pt(t,v),h])
  }
  return line
})
walk(775440809,routes)
for(const [t,v,from]of [[2,-2.272,-1.8],[2,-4.993,-4.49],[2,.432,-.03]]){
  const [u,w]=toVilla(...pt(t,from))
  eye.x=u;eye.z=w
  assert(app.blocked(...toVilla(...pt(t,v)).slice(0,2)))
}
for(const size of [60,120]){
  const b=block(x,z,size)
  publicSteps(b)
  assert.equal(b.gardenSteps[0].steps.length,30)
  assert.equal(b.obstacles.length,3)
  assert.equal(b.crowns.length,size===60?16:0)
  for(const plant of b.crowns){
    const dx=plant.x+b.ox-x,dz=plant.z+b.oz-z
    assert(Math.abs(dx*tz-dz*tx-3.208)<.05)
    assert(Math.abs(groundAt(b,plant.x+b.ox,plant.z+b.oz)+.132-plant.y)<.002)
  }
  assert(b.batches.get('kerb').p.every(Number.isFinite))
}

for(const [key,rows] of Object.entries(profiles))for(const [id,stamp,start,run,num,h,r,hand] of rows){
  const s=get(key),way=s.r.find(q=>q[0]===id)
  assert.equal(laneStamp(way),stamp,id)
  assert.equal(way[1],14)
  assert(!(way[4]&14))
  const [a,b,c,d]=way[7],length=Math.hypot(c-a,d-b)
  const tx=(c-a)*Math.sign(num)/length,tz=(d-b)*Math.sign(num)/length
  const x=s.x+(num>0?a:c)*.05+tx*start*.001
  const z=s.z+(num>0?b:d)*.05+tz*start*.001
  const n=Math.abs(num),l=run*.001,pitch=l/n
  const pt=(t,v)=>[x+t*tx+v*tz,z+t*tz-v*tx]
  const y=j=>(h+j*r)*.001+.132
  area(x,z,275)
  if(id===861215273)assert.equal(n,6)
  // A changed path or a duplicate way must release the measured profile.
  const moved=[...way]
  moved[2]++
  for(const r of [[moved],[way,way]]){
    const b=block(x,z)
    b.region={at:()=>({...s,r})}
    publicSteps(b)
    assert(!b.gardenSteps?.length)
  }
  for(const size of [60,120]){
    const b=block(x,z,size)
    publicSteps(b)
    const stair=b.gardenSteps?.find(q=>Math.hypot(q.x-x,q.z-z)<.001)
    assert(stair,id)
    assert.equal(stair.steps.length,n*2)
    for(let j=0;j<n;j++){
      assert(Math.abs(stair.steps[2*j+1]-y(j))<1e-6)
      for(let v=-3;v<=3;v++)for(const f of [0,.5,.998]){
        const q=groundAt(b,...pt((j+f)*pitch,v*stair.half/3))+.132
        if(q>y(j)-.002)issues.add(id+' clipping')
      }
    }
  }
  const courses=[-.31,0,.31].map(v=>{
    const p=[]
    for(let t=-.57;t<l+.57;t+=.05){
      const h=t>.024&&t<l-.024?y(Math.max(0,Math.floor((t-.013)/pitch))):null
      p.push([...pt(t,v),h])
    }
    return p
  })
  walk(id,courses)
  count++
  risers+=n
  if(hand){
    rails++
    for(const side of [-1,1])if(hand&(side<0?1:2)){
      const [u,w]=toVilla(...pt(l*.5,0))
      eye.x=u;eye.z=w
      assert(app.blocked(...toVilla(...pt(l*.5,side*(way[2]*.005-.087))).slice(0,2)),id)
    }
  }
}
console.log({count,risers,rails,probes,worst,issues:[...issues]})
assert.equal(issues.size,0)
assert.deepEqual([count,risers,rails,probes],[31,158,6,18046])
