// node test/architecture-kensington.mjs
// Check the physical veranda, glass, boundary and route at both
// walkable detail levels. The images themselves stay with KartaView.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {bandPages} from '../src/auckland/architecture-veranda-data.js'
import {recordedWalls} from '../src/survey/evidence.js'
import {accessPaths,frontagePlan} from '../src/auckland/streetscape-access.js'
import {surveyedYard} from '../src/auckland/streetscape-yard-survey.js'
import {boundaries,boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {kerbOutline} from '../src/auckland/streetscape-curbs.js'
import {roadLayers} from '../src/auckland/paving.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla} from '../src/auckland/archive.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'

const {world,area}=district()
const {id,stamp,sections:{base:[x,z,c,s]}}=bandPages['0_3'].plans.find(p=>p.id===3946886)
// W zero at the reference used to fit the photos.
const location=(u,w)=>[x+c*u+s*(w-7.14),z+s*u-c*(w-7.14)]
const local=(a,b)=>[(a-x)*c+(b-z)*s,(a-x)*s-(b-z)*c+7.14]
area(x,z,196)
const m=[...world.houses(x,z,40)].find(p=>p.id===id)
const observed=recordedWalls({id,stamp,evidence:{stamp}})
assert.equal(observed.walls,3)
assert.equal(observed.glass.length,4)
assert.deepEqual(observed.photo.frames,[208,205])
const yard=new District(world,x-26,z-26,52,0,1)
const q=frontagePlan(yard,m),paths=accessPaths(yard)
const changed=structuredClone(m.r)
changed[1][1]++
assert(!surveyedYard(world,{...m,r:changed},q.f))
assert.equal(q.yard.walls.length,2)
for(const w of q.yard.walls)assert(boundaryRuns(yard).some(p=>
  Math.hypot(p.ax-w.ax,p.az-w.az,p.bx-w.bx,p.bz-w.bz)<.01))
const edge=q.drive
assert(q.road.id===7634080&&edge&&sealDistance(world,edge.bx,edge.bz,2)<-.12)
assert(!trunkInPath(edge.ax,edge.az,edge.bx,edge.bz,edge.half,world))
const {kerbs}=roadLayers(yard,3)
assert(kerbs.some(({x,z,rings})=>rings.some((path,j)=>
  kerbOutline(yard,x,z,path,!!j,[edge],[]).events.some(v=>v.w>edge.half))))
for(const p of q.paths)assert(p.observed&&paths.includes(p))
const steps=q.f.units[0].steps
assert.equal(steps.count,3)
assert.equal(steps.turn,1)
assert.equal(steps.width,1.392)
assert.equal(steps.originZ,3.804)
for(const p of boundaryRuns(yard)){
  const [u,w]=local(p.ax,p.az),[a,d]=local(p.bx,p.bz)
  if(p.kind==='timber'&&Math.min(u,a)>-1.12&&Math.max(u,a)<12.56)
    assert(Math.min(w,d)>5.36||Math.max(w,d)<-8.75,'Old fence beside measured pickets')
}
const stats={walked:0,rise:0}
const camera={position:{}}
const app=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),groups:new Map(),
  gardenSteps:new GardenSteps(),view:{camera}
})
function measure(b,local,base){
  const panels=[],cover=[]
  const face=b.face.bind(b)
  b.face=(kind,col,...args)=>{
    const points=args.slice(0,4).filter(Boolean).map(([a,y,h])=>{
      const v=b.worldPoint(a,y,h)
      return [...local(v.x,v.z),v.y-base]
    })
    if(kind==='archIron')cover.push(points)
    const [us,ws,ys]=[0,1,2].map(i=>points.map(p=>p[i]))
    panels.push({kind,col,l:Math.min(...us),r:Math.max(...us),a:Math.min(...ys),h:Math.max(...ys),
      near:Math.min(...ws),far:Math.max(...ws)})
    return face(kind,col,...args)
  }
  homes(b)
  const data=b.finish()
  return {panels,cover,data}
}
function walk(yard,data,location,routes){
  boundaries(yard,survey(yard,32))
  const boundary=yard.finish()
  app.gardenSteps.rebuild([data,boundary])
  const objects=[...data.solids,...boundary.solids].map(([x,z,w,d,a])=>({x,z,w,d,s:Math.sin(a),c:Math.cos(a)}))
  for(const route of routes)for(const path of [route,route.slice().reverse()]){
    let prior=null
    for(let k=1;k<path.length;k++){
      const [a,b]=path[k-1],[d,h]=path[k]
      const count=Math.ceil(Math.hypot(a-d,b-h)/.047)
      for(let i=0;i<=count;i++){
        const u=a+(d-a)*i/count,w=b+(h-b)*i/count
        const [x,z]=location(u,w),[X,Z]=toVilla(x,z),y=app.floor(X,Z,prior)
        app.obstacles.set(Math.floor(x/12)*65536+Math.floor(z/12),objects)
        if(prior!=null){
          stats.rise=Math.max(stats.rise,Math.abs(y-prior))
          assert(!app.blocked(X,Z,prior),'Obstructed approach '+[u,w])
        }
        camera.position.x=X
        camera.position.z=Z
        prior=y
        stats.walked++
      }
    }
  }
  return objects
}
for(const level of [0,1]){
  const b=new District(world,m.x-.01,m.z-.01,.02,level,1)
  const {panels,cover,data}=measure(b,local,52)
  for(const u of [1.7,2.64,3.79,4.18,5.514]){
    const boards=panels.filter(p=>p.kind==='siding'&&p.l<u&&p.r>u&&p.near>.89&&p.far<1.35)
    assert(boards.length&&Math.abs(Math.min(...boards.map(p=>p.a))-3.532)<.001)
    assert(Math.max(...boards.map(p=>p.h))>4.315,'Lintel terminates below the roof')
  }
  assert(panels.some(p=>p.col===0x69503a&&p.l<1.38&&p.r>1.505&&p.far>1.128&&p.a>1.42))
  const lights=panels.filter(p=>p.kind==='housePane')
  for(const part of data.parts)assert(part.p.every(Number.isFinite))
  assert(cover.length>8)
  // Roof accessory checks catch an empty upper-wall list suppressing
  // the measured fittings, including the mast above the main pitch.
  assert(panels.some(p=>p.h>7.72&&p.h<7.8&&Math.abs(p.l-9.724)<.221))
  assert.equal(panels.filter(p=>p.kind==='glass'&&p.a>6.55&&p.h>7.125&&p.h<7.24&&
    Math.hypot((p.l+p.r)*.5-6.959,(p.near+p.far)*.5-5.122,p.r-p.l-.525,p.far-p.near-.835)<.026).length,1)
  for(const [u,w] of [[1.34,1.17],[1.38,2.71],[6,1.16],[12.72,1.1]])
    assert(panels.some(p=>p.kind==='paint'&&p.a<.23&&p.h>3.51&&p.h<4.35&&
      Math.hypot((p.l+p.r)*.5-u,(p.near+p.far)*.5-w)<.093))
  for(const [u,w,y,width,h]of [
    [3.91,2.8,2.555,1.757,1.344],[7.37,1.24,2.566,1.467,.743],
    [1.454,6.095,5.505,2.847,.922],[1.457,4.984,3.04,1.887,.594]
  ])assert.equal(lights.filter(p=>Math.hypot((p.l+p.r)*.5-u,(p.near+p.far)*.5-w,(p.a+p.h)*.5-y,
      Math.max(p.r-p.l,p.far-p.near)-width,p.h-p.a-h)<.047).length,1)
  // Both directions, including the 90 degree turn off the stair.
  const paths=[-.16,0,.16].flatMap(t=>[
    // Detour along the footpath to the letterbox before entering.
    [[1.42+t,-14.62],[1.34+t,-9.61],[3.856,-9.43+t],[2.56+t,-9.43+t],
     [2.32+t,-8.28],[2.205+t,-.51],[2.205+t,1.85+t],[5.49,1.85+t]],
    [[5.49,1.85+t],[2.21+t,1.85+t],[2.21+t,-.51],[1.44+t,-8.63],[1.43+t,-14.16]],
    [[.25+t,4.27],[.25+t,-1.9],[.12+t,-13.92]],
    [[2.93+t,-.91],[2.91+t,-13.92]]
  ])
  const yard=new District(world,x-26,z-26,52,level,1)
  walk(yard,data,location,paths)
}
assert(stats.rise<.205)
console.log('Gabled veranda and crossing',stats)
