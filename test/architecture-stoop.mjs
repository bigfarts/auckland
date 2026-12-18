// Ground checks use real 1 m survey tiles, the rendered stair mesh
// and the same foot-height query and collision volumes as the viewer.
import assert from 'node:assert/strict'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {stepPlan,stoopHeight} from '../src/auckland/architecture-steps.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {gardenPath} from '../src/auckland/streetscape-garden.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {Stream} from '../src/auckland/stream.js'
import {district} from './district.mjs'

const {world,area}=district()
const eye={}
const app=Object.assign(Object.create(Stream.prototype),{
  world,view:{camera:{position:eye}},marina:{},traffic:{used:false},trains:{},gardenSteps:new GardenSteps()
})
const sites=[
  // Broad veranda ends on ground rising back towards the house.
  [3978832,-309.55,11.3],    // Richmond Road
  [3942524,3346.55,1131.55], // Seaview Road
  [3996232,2607.75,5666.2],  // Raurenga Avenue
  // A crossfall through the toe of an otherwise straight flight.
  [3863857,-1211.1,-6910.55], [3864277,-1715.15,-6831],
  [3736002,-8749.6,8477.65], [3986965,7536.25,159.4],
  // Grade alongside the threshold reaches a level return.
  [3686100,-7860.9,-8686.55,-1], // Ferry Parade
  [3890947,-1793.8,-10330.6,1],  // Kupari Place, joins a garden walk
  [3939487,4438.35,2472.65,1], [4013066,-4328.3,3091.3,1]
]
const A=new Vector3(),B=new Vector3(),C=new Vector3(),hit=new Vector3()
const stats={sites:sites.length,linked:0,contacts:0,samples:0,maxStep:0}
for(const [id,x,z,turn=0] of sites){
  area(x,z,250)
  const b=new District(world,x-.01,z-.01,.02,0,1)
  const m=[...world.houses(x,z,.6)].find(m=>m.id===id)
  assert(m,'missing house '+id)
  const s=stepPlan(world,m,frontage(b,m))
  assert.equal(s.turn||0,turn,id)
  const {e,l,r,depth,width,base,y,run,count,rise}=s
  const point=(u,v)=>[e.cx+e.nz*u+e.nx*v,e.cz-e.nx*u+e.nz*v]
  const path=(d,a)=>turn?point(s.originX+d*turn,s.originZ-a*turn):point(s.x+a,depth+d)
  const grade=(a,c)=>groundAt(b,a,c)+.132-base
  for(let j=0;j<=8;j++){
    for(let k=0;k<=4;k++){
      const excess=grade(...point(l+(r-l)*j/8,depth*k/4))-y
      assert(excess<.18,id+' veranda buried '+excess)
    }
    for(let i=1;i<=count;i++)for(const t of [.04,.49,.99]){
      const excess=grade(...path((i-1+t)*run,width*(j/8-.5)))-y+i*rise
      assert(excess<.039,id+' tread buried '+excess)
    }
  }

  homes(b)
  const yard=frontagePlan(b,m)
  if(yard?.entry){
    stats.linked++
    gardenPath(b,yard)
  }
  const data=b.finish()
  app.gardenSteps.rebuild([data])
  const solids=data.solids.map(([x,z,w,d,a])=>({x,z,w,d,c:Math.cos(a),s:Math.sin(a)}))
  app.obstacles={get:()=>solids}
  // A physical top face must agree with the walkable height at each
  // tread centre and on the last stretch of the landing.
  const rays=[]
  for(let i=0;i<=count;i++){
    const [a,c]=path(i?(i-.5)*run:-.147,0)
    const surface=base+y-i*rise
    rays.push(new Ray(new Vector3(a-b.ox,surface+.01,c-b.oz),new Vector3(0,-1,0)))
    stats.contacts++
  }
  for(const {p,i} of data.parts){
    assert(p.every(Number.isFinite))
    for(let j=0;j<i.length&&rays.length;j+=3){
      A.fromArray(p,i[j]*3)
      B.fromArray(p,i[j+1]*3)
      C.fromArray(p,i[j+2]*3)
      for(let k=rays.length-1;k>=0;k--){
        const ray=rays[k]
        if(ray.intersectTriangle(A,B,C,true,hit)&&ray.origin.y-hit.y<.02)rays.splice(k,1)
      }
    }
  }
  assert(!rays.length,id+' missed '+rays.length+' top faces')

  const span=count*run+.302,n=Math.ceil(span/.045)
  for(const sign of [-1,1])for(const side of [0,-.183,.183]){
    let prior=null
    for(let j=0;j<=n;j++){
      const [a,c]=path((sign>0?j:n-j)*span/n-.177,side)
      const [u,v]=toVilla(a,c)
      const h=app.floor(u,v,prior),walk=stoopHeight(world,m,a,c)
      if(walk!=null)assert(Math.abs(h+home.alt-walk)<.018,id+' wrong floor')
      if(prior!=null){
        assert(!app.blocked(u,v,prior),id+' obstructed')
        const jump=Math.abs(h-prior)
        assert(jump<.205,id+' abrupt step '+jump)
        stats.maxStep=Math.max(stats.maxStep,jump)
      }
      eye.x=u
      eye.z=v
      prior=h
      stats.samples++
    }
  }
}
assert(stats.linked>=4)
console.log('Sloping approaches',stats)
