import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {institutionUse} from '../src/auckland/architecture-institution-use.js'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {lobbyFlights,lobbyStairs} from '../src/auckland/architecture-approach.js'
import {lobbyCandidate,lobbyLinks} from '../src/auckland/streetscape-attached.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {attachedCandidate,attachedPlan} from '../src/auckland/architecture-attached.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {groundAt} from '../src/auckland/streetscape-height.js'

const {world,area,get,keys}=district()
const all=process.argv.includes('--all')
const app=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
  gardenSteps:new GardenSteps()
})
const samples=[
  [3972833,1495,-386],[3920396,2325,-334],[3947421,3166,-664],[3922685,210,193],
  [-160262420886,-4583,4410],[-815799467,-66,-6264],[4008090,5399,-379],
  [3919933,971,39],[3919892,1494,29],[-1190155448,-8809,-6699],
  [3788591,1376,-7387],[3961268,2331,826],[3920442,2662,-736],[-911419754,3560,-5592]
]
const laneEntries=new Map([[3822670,499569766],[3822666,499569766],[3925027,786382501]])
const seen=new Set()
const stats={doors:0,sites:0,flights:0,steps:0,tris:0,walked:0,largestRise:0,buried:0,blocked:0,heightError:0}
function check(m){
  if(!m||seen.has(m.id)||!lobbyCandidate(m.r))return
  seen.add(m.id)
  if(attachedCandidate(m.r)&&attachedPlan(world,m))return
  const [p]=lobbyLinks(world,m)
  if(!p)return
  if(laneEntries.has(m.id))assert.equal(p.way,laneEntries.get(m.id))
  stats.doors++
  const b=new District(world,Math.floor(p.ax/60)*60,Math.floor(p.az/60)*60,60,0,1)
  if(!lobbyFlights(b,p,[p]))return
  const paths=accessPaths(b,15)
  const fit=lobbyFlights(b,p,paths)
  if(!fit)return
  lobbyStairs(b,p,paths)
  const data=b.finish()
  const fail=[]
  for(const {p,i,u} of data.parts){
    assert(p.every(Number.isFinite)&&u.every(Number.isFinite))
    assert(i.every(k=>k<p.length/3))
    stats.tris+=i.length/3
  }
  stats.sites++
  app.gardenSteps.rebuild([data])
  for(const g of data.gardenSteps){
    stats.flights++
    let t=0,last
    for(let i=0;i<g.steps.length;i+=2){
      const d=g.steps[i],y=g.steps[i+1]
      assert(d-t>.2365)
      assert(!i||y>last&&y-last<=.1991)
      for(const s of [.061,.53,.945])for(const u of [-.311,0,.311]){
        const a=t+s*(d-t)
        const x=g.x+g.tx*a+g.tz*u,z=g.z+g.tz*a-g.tx*u
        const at=groundAt(b,x,z)+.132-y
        stats.buried=Math.max(stats.buried,at)
        if(at>.029)fail.push(['buried',i,s,u,at])
        assert(Math.abs(app.gardenSteps.at(x,z)-y)<1e-5)
      }
      last=y
      t=d
      stats.steps++
    }
    for(const backwards of [false,true]){
      let prior=null
      const n=Math.ceil((t+.062)/.058)
      for(let k=0;k<=n;k++){
        const a=(backwards?n-k:k)*(t+.062)/n-.031
        const x=g.x+g.tx*a,z=g.z+g.tz*a
        const [u,v]=toVilla(x,z)
        const y=app.floor(u,v,prior)
        const blocked=app.blocked(u,v,prior)
        if(blocked)stats.blocked++
        if(prior!=null)stats.largestRise=Math.max(stats.largestRise,Math.abs(y-prior))
        if(a>=0&&a<=t){
          const err=Math.abs(y+home.alt-app.gardenSteps.at(x,z))
          if(err>.027)fail.push(['height',a,err])
          stats.heightError=Math.max(stats.heightError,err)
        }
        if(blocked||prior!=null&&Math.abs(y-prior)>.213)fail.push(['walk',a,blocked,y-prior])
        stats.walked++
        prior=y
      }
    }
  }
  if(fail.length)console.log(m.id,p.ax,p.az,JSON.stringify(fail.slice(0,3)))
}
// This campus wing previously received an invented apartment stair.
// Retain it as a negative control alongside nearby live residential flights.
{
  area(1869,-458,307)
  const wing=[...world.houses(1869,-458,110)].find(m=>m.id===3972902)
  assert(wing)
  assert.equal(institutionUse(wing.r),'university')
  assert.equal(wing.r[6],7)
  assert(!lobbyCandidate(wing.r))
  assert.equal(lobbyLinks(world,wing).length,0)
}
for(const [id,x,z] of [...samples,[3822670,-4921,-14866],[3822666,-4894,-14797],[3925027,6381,1488]]){
  area(x,z,307)
  const m=[...world.houses(x,z,110)].find(m=>m.id===id)
  assert(m,'Missing building '+id)
  const before=stats.sites
  check(m)
  if(!laneEntries.has(id))assert.equal(stats.sites,before+1,'Missing stair at '+id)
}
if(all)for(const key of keys){
  const s=get(key)
  if(!s.b.some(lobbyCandidate))continue
  area(s.x+600,s.z+600,828)
  for(const m of world.houses(s.x+600,s.z+600,600))check(m)
}
assert(stats.sites===samples.length||all&&stats.sites>100)
assert(stats.walked>1500&&stats.largestRise<.22)
assert.equal(stats.blocked,0)
assert(stats.buried<.03&&stats.heightError<.028)
console.log(stats)
