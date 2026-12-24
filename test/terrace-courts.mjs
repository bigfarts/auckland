// Walk from the public pavement to all 18 terrace thresholds, including
// the dogleg around the rails and the projecting room, then reverse each route.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {marginQuads} from '../src/auckland/access-surface.js'
import {accessPaths,frontagePlan} from '../src/auckland/streetscape-access.js'
import {frontageFixtures,boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {vergeLanes} from '../src/auckland/streetscape-verge.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {homes} from '../src/auckland/homes.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {stoopHeight} from '../src/auckland/architecture-steps.js'
import {nearSegment} from '../src/auckland/world-math.js'
import {Stream} from '../src/auckland/stream.js'

const {world,area}=district()
const eye={}
const app=Object.assign(Object.create(Stream.prototype),{
  world,view:{camera:{position:eye}},marina:{},traffic:{used:false},trains:{},
  groups:new Map(),gardenSteps:new GardenSteps()
})
function inspect(block,x,z,ids,pathId){
  const plans=[...world.houses(x,z,95)].filter(m=>ids.includes(m.id))
  const fences=boundaryRuns(block),fixtures=frontageFixtures(block)
  homes(block)
  streetscape(block)
  const data=[block.finish()]
  app.gardenSteps.rebuild(data)
  const solids=data.flatMap(b=>b.solids).map(([x,z,w,d,a])=>({x,z,w,d,c:Math.cos(a),s:Math.sin(a)}))
  app.obstacles={get:()=>solids}
  const concrete=[]
  marginQuads(block,2,(...coords)=>concrete.push(coords))
  const stats={screens:0,links:0,recesses:0,courts:0,turns:0,beds:0,steps:0,probes:0,maxRise:0}
  for(const m of plans){
    const plan=frontagePlan(block,m)
    for(const q of [plan,...plan.terraces]){
      const {door,steps:s}=q.unit,{e,court}=s
      assert(court&&q.foot&&!q.drive)
      const xy=(u,v)=>[door.x+e.nz*u+e.nx*v,door.z-e.nx*u+e.nz*v]
      const at=(u,v)=>xy(u-s.x,v)
      const {wall,bed,runout}=court
      const [x,z]=at(wall.x,wall.z-wall.depth*.5)
      assert(fences.some(q=>q.kind==='brick'&&nearSegment(x,z,q.ax,q.az,q.bx,q.bz)<.001))
      assert(!fixtures.some(f=>Math.hypot(f.x-x,f.z-z)<1.644))
      assert(solids.some(p=>Math.hypot(p.x-x,p.z-z)<.004))
      const path=world.roadAt(q.foot.bx,q.foot.bz,.44,r=>r.id===pathId,true)
      assert(path&&path.d<(court.gate?.056:.038))
      if(court.gate){
        const {left}=court.gate
        const d=Math.hypot(11.3,27.2)
        const u=left-.052
        const x=-8708.7+(11.3*u-27.2*2.35)/d,z=-6757.4+(27.2*u+11.3*2.35)/d
        assert(concrete.some(([a,c])=>Math.hypot(x-a,z-c)<.0001))
        for(const {x,z,u,v} of court.gate.panels){
          const [a,c]=at((x+u)*.5,(z+v)*.5)
          const lines=fences.filter(r=>nearSegment(a,c,r.ax,r.az,r.bx,r.bz)<.04)
          assert.equal(lines.length,1)
          assert.equal(lines[0].kind,'timber')
          assert(solids.some(p=>Math.hypot(p.x-a,p.z-c)<.004))
          stats.screens++
        }
        if(court.gate.last)stats.links++
      }
      if(court.recess){
        const edge=court.recess
        assert(concrete.some(([x,z,u,v])=>x===edge.x&&z===edge.z&&u===edge.u&&v===edge.v))
        stats.recesses++
      }
      stats.courts++
      stats.turns+=s.turn||0
      stats.beds+=Number(!!bed)
      stats.steps+=s.count
      for(const side of [-.163,0,.163]){
        const route=[[q.foot.bx+side*e.nz,q.foot.bz-side*e.nx]]
        if(s.turn){
          route.push(at(runout+side,s.originZ-side))
          route.push(xy(0,s.originZ-side))
        }else{
          if(court.gate?.last){
            const {ax,az,bx,bz}=q.paths[1]
            route.push([ax+(e.nz-e.nx)*side,az-(e.nx+e.nz)*side])
            route.push([bx+(e.nz-e.nx)*side,bz-(e.nx+e.nz)*side])
          }
          route.push(xy(side,.321))
        }
        for(const points of [route,route.slice().reverse()]){
          let prior=null
          for(let i=1;i<points.length;i++){
            const [ax,az]=points[i-1],[bx,bz]=points[i]
            const n=Math.ceil(Math.hypot(ax-bx,az-bz)/.039)
            for(let k=0;k<=n;k++){
              const x=ax+(bx-ax)*k/n,z=az+(bz-az)*k/n
              const [u,v]=toVilla(x,z)
              const h=app.floor(u,v,prior),level=stoopHeight(world,m,x,z)
              if(level!=null)assert(Math.abs(level-h-home.alt)<.018)
              if(prior!=null){
                const rise=Math.abs(h-prior)
                assert(rise<.21,['rise',x,z,side,rise].join(' '))
                assert(!app.blocked(u,v,prior),['blocked',x,z,side,s.x].join(' '))
                stats.maxRise=Math.max(stats.maxRise,rise)
              }
              stats.probes++
              prior=h
              eye.x=u
              eye.z=v
            }
          }
        }
      }
    }
  }
  return stats
}

area(-7624,-7278,262)
const block=new District(world,-7680,-7320,120,0,1)
const stats=inspect(block,-7624,-7278,[-827789818,-827789815],1509418321)
assert.equal(stats.courts,13)
assert.equal(stats.recesses,8)
assert.equal(stats.turns,5)
assert.equal(stats.beds,4)
console.log('Onekiritea courts',stats)
area(-8705,-6743,225)
const street=[...world.segments(-8705,-6743,40)].filter(q=>q.id===627010693)
assert(street.length>=3)
for(const edge of street){
  const lanes=vergeLanes(edge)
  assert.equal(lanes.length,1)
  assert((lanes[0].ax-edge.ax)*edge.tz-(lanes[0].az-edge.az)*edge.tx<0)
}
const P=[-8708.7,-6757.4],d=Math.hypot(11.3,27.2)
for(let i=0;i<29;i++){
  const x=P[0]+(i*11.3-4.83*27.2)/d,z=P[1]+(i*27.2+4.83*11.3)/d
  const walk=world.roadAt(x,z,.5,r=>r.id===1227475506,true)
  assert(walk&&walk.d<.058)
}
console.log('Te Rito separated walk',street.length,'road segments')

{
  const b=new District(world,-8760,-6840,120,0,1)
  const ids=[-827802897,-1123767390,-1123767389,-1123767388,-1123767387]
  const te=inspect(b,-8705,-6743,ids,1227475506)
  assert.equal(te.courts,5)
  assert.equal(te.screens,11)
  assert.equal(te.links,1)
  console.log('Te Rito courts',te)
  const drives=accessPaths(b,6).filter(q=>q.drive)
  for(const [x,z] of [[-8713.61,-6748.77],[-8710.71,-6742.1],[-8707.77,-6735.23]]){
    for(const p of drives){
      const distance=nearSegment(x,z,p.ax,p.az,p.bx,p.bz)
      assert(distance>(p.half+.219)**2,['Te Rito drive',x,z,Math.sqrt(distance)-p.half].join(' '))
    }
  }
  console.log('Te Rito driveway clearance around three surveyed stems')

  // The side strip joins the Te Rito path at the front and a shared
  // lane at the rear. Walk the centre and both shoulders of the strip.
  const side=r=>r.id===1227475526
  for(const [x,z] of [[-8700.85,-6727.7],[-8676.95,-6730]]){
    assert(world.roadAt(x,z,.1,side,true)?.d<.002,'Lost footway junction')
  }
  for(const offset of [-.38,0,.38]){
    let prior=null
    for(let i=0;i<=384;i++){
      const x=-8699.1+i*.05,z=-6726.74-i*.00515+offset
      const walk=world.roadAt(x,z,.5,side,true)
      assert(walk&&Math.abs(walk.d-Math.abs(offset))<.035,'Misaligned side walk')
      const [u,v]=toVilla(x,z),h=app.floor(u,v,prior)
      if(prior!=null)assert(Math.abs(h-prior)<.21&&!app.blocked(u,v,prior),'Blocked path at '+[x,z])
      prior=h
      eye.x=u
      eye.z=v
    }
  }
}
