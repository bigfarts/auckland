// The measured kerb opening leads round the tree to the forecourt.
// Replay the actual garden geometry and worker-generated stair profile.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontagePlan,accessPaths} from '../src/auckland/streetscape-access.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {frontageFences,boundaries} from '../src/auckland/streetscape-fronts.js'
import {nearSegment} from '../src/auckland/world.js'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {groundAt} from '../src/auckland/streetscape-height.js'

const {area,world}=district()
const camera={position:{}}
const app=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),groups:new Map(),
  gardenSteps:new GardenSteps(),view:{camera}
})
area(-2264,-5986,171)
const b=new District(world,-2280,-6000,60,0,1)
const m=[...world.houses(-2264,-5986,62)].find(a=>a.id===3886931)
const q=frontagePlan(b,m),legs=[q.drive,...q.paths.filter(p=>p.drive&&p.joined),q.foot]
assert.equal(legs.length,5)
assert.equal(q.paths.filter(p=>!p.joined).length,1)
assert.equal(q.drive.joined,false)
assert(legs.every(p=>accessPaths(b,6).includes(p)))
assert(sealDistance(world,q.drive.bx,q.drive.bz,2)<-.28)
assert(Math.hypot(q.entry.x-q.foot.ax,q.entry.z-q.foot.az)<.002)
const fence=frontageFences(b,6)
const route=[]
for(const p of legs){
  const {ax,az,bx,bz,half}=p
  if(route.length)assert(Math.hypot(route.at(-1)[0]-bx,route.at(-1)[1]-bz)<.001)
  assert(!trunkInPath(ax,az,bx,bz,half,world))
  const n=Math.ceil(Math.hypot(ax-bx,az-bz)/.063)
  for(let j=0;j<=n;j++){
    const x=bx+(ax-bx)*j/n,z=bz+(az-bz)*j/n
    route.push([x,z])
    assert(!world.blocked(x,z,half,a=>a.id!==m.id))
    assert(!fence.some(e=>nearSegment(x,z,e.ax,e.az,e.bx,e.bz)<(p.drive?.819:.365)**2),'Fence '+[x,z])
  }
}
boundaries(b,survey(b,31))
const data=b.finish()
app.gardenSteps.rebuild([data])
const flight=data.gardenSteps.find(g=>Math.hypot(g.x-q.foot.bx,g.z-q.foot.bz)<2.05)
assert(flight)
const stats={steps:flight.steps.length/2,walked:0,blocked:0,largestRise:0,buried:0}
let last=0
for(let i=0;i<flight.steps.length;i+=2){
  const t=flight.steps[i],h=flight.steps[i+1]
  assert(t-last>.228)
  assert(!i||h>flight.steps[i-1]&&h-flight.steps[i-1]<.182)
  for(const f of [.066,.5,.935])for(const s of [-.524,0,.524]){
    const d=last+f*(t-last)
    const x=flight.x+flight.tx*d+flight.tz*s,z=flight.z+flight.tz*d-flight.tx*s
    stats.buried=Math.max(stats.buried,groundAt(b,x,z)+.132-h)
    assert(Math.abs(app.gardenSteps.at(x,z)-h)<1e-5)
  }
  last=t
}
const solids=data.solids.map(([x,z,w,d,a])=>({x,z,w,d,s:Math.sin(a),c:Math.cos(a)}))
for(const path of [route,route.slice().reverse()]){
  let prior=null
  for(const [x,z] of path){
    const [a,c]=toVilla(x,z)
    const y=app.floor(a,c,prior)
    app.obstacles.set(Math.floor(x/12)*65536+Math.floor(z/12),solids)
    if(prior!=null){
      stats.largestRise=Math.max(stats.largestRise,Math.abs(y-prior))
      if(app.blocked(a,c,prior)){
        if(stats.blocked<4)console.log('blocked',x,z)
        stats.blocked++
      }
    }
    const h=app.gardenSteps.at(x,z)
    if(Number.isFinite(h))assert(Math.abs(y+home.alt-h)<.01)
    camera.position.x=a
    camera.position.z=c
    prior=y
    stats.walked++
  }
}
console.log('Measured court approach',stats)
assert(stats.steps>=11&&stats.largestRise<.21&&stats.buried<.01&&!stats.blocked)
