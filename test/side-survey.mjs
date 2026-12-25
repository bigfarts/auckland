// node test/side-survey.mjs
// The photographed sides overlook the lane. The entrances and pulsed
// ledges are on the independent downhill elevation at each corner.
import assert from 'node:assert/strict'
import * as T from 'three'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {bandPages} from '../src/auckland/architecture-covered-row-data.js'
import {frontagePlan,accessPaths} from '../src/auckland/streetscape-access.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {recordedWalls} from '../src/survey/evidence.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {tracedEntries} from '../src/auckland/architecture-band-entries.js'
import {measuredSides} from '../src/auckland/architecture-street-cladding.js'

const {world,area}=district()
const camera={position:new T.Vector3()}
const app=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),groups:new Map(),
  gardenSteps:new GardenSteps(),view:{camera}
})
const plans=bandPages['-7_-2'].plans.filter(p=>p.id===3743973||p.id===3744333)
assert.equal(plans.length,2)
const [X,Z]=[-8358,-1572]
area(X,Z,320)
const yard=new District(world,X-33,Z-33,66,0,1)
const paths=accessPaths(yard)
homes(yard)
streetscape(yard)
const data=yard.finish()
app.gardenSteps.rebuild([data])
const obstacles=data.solids.map(([x,z,w,d,a])=>({x,z,w,d,s:Math.sin(a),c:Math.cos(a)}))
const stats={routes:0,samples:0,rise:0,clearance:Infinity}
for(const p of plans){
  const m=[...world.houses(X,Z,50)].find(q=>q.id===p.id)
  const [x,z,c,s]=p.sections.base
  const local=(a,b)=>[(a-x)*c+(b-z)*s,(a-x)*s-(b-z)*c]
  const walls=recordedWalls({id:p.id,stamp:p.stamp,evidence:{stamp:p.stamp}})
  const left=p.id===3743973
  assert.equal(walls.lines.length,left?1:2)
  assert.equal(walls.glass.length,left?2:4)
  assert.deepEqual(walls.photo,{sequence:3590517,date:'2020-08-22',frames:[left?285:284,283]})
  const finish=measuredSides(m)
  assert.deepEqual(finish.map(o=>o.centre.material),left?['batten']:['batten','batten'])
  assert.deepEqual(finish.map(o=>Math.round(1000*o.centre.wallCourse)),left?[110]:[110,115])
  const line=edges(corners(m.r[1],m.s))
  // Check actual emitted vertices. A dark upper slot, seal and lower
  // lid must stay on the measured directed wall and clear the nearest
  // window when the rounded plan changes.
  const service=p.sections.elevation.faces[0].service
  const [station,width,base,head,depth]=service.box
  const paint=data.parts.find(q=>q.id==='paint').p
  const vertex=(along,y,out)=>{
    const e=line[0]
    const x=e.x+e.nz*along+e.nx*out-yard.ox,z=e.z-e.nx*along+e.nz*out-yard.oz
    const h=p.r[2]*.1+y
    for(let i=0;i<paint.length;i+=3)
      if(Math.abs(paint[i]-x)<.002&&Math.abs(paint[i+1]-h)<.002&&Math.abs(paint[i+2]-z)<.002)return true
    return false
  }
  assert(vertex(station-width*.5+.021,head-.083,depth+.005))
  assert(vertex(station-width*.5+.015,head-.552,depth+.017))
  assert(vertex(station-width*.5+.006,base+.011,depth))
  const q=frontagePlan(yard,m),f=q.f
  assert(f.door&&!f.garage&&!f.wing&&!f.units)
  const stairs=stepPlan(world,m,f)
  const main=line.findIndex(e=>e.x===f.front.x&&e.z===f.front.z)
  const [shelf,upper]=p.sections.ledges[main]
  assert(upper-shelf>2.93&&upper-shelf<3.07)
  assert(stairs&&stairs.room>=2.29&&stairs.y+stairs.room<=shelf-.15)
  for(const [index] of p.trace){
    // A future change of address or driveway must not put an inferred
    // landing, shutter or wing through the observed side of the house.
    assert.notEqual(index,main)
    const front=line[index],fake={front,door:{inferred:true},garage:{inferred:true},wing:{front}}
    tracedEntries(world,m,fake,line)
    assert(!fake.door&&!fake.garage&&!fake.wing)
  }
  const {door,front}=f
  const run=q.paths.filter(a=>!a.drive)
  assert(run.length&&run.every(a=>paths.includes(a)))
  const walk=[[door.x+front.nx*.41,door.z+front.nz*.41],...run.map(a=>[a.bx,a.bz])]
  for(const track of [walk,walk.slice().reverse()])for(const shift of [-.18,0,.18]){
    let prior
    for(let i=1;i<track.length;i++){
      const [a,b]=track[i-1],[u,v]=track[i]
      const n=Math.ceil(Math.hypot(u-a,v-b)/.033)
      for(let j=0;j<=n;j++){
        const g=a+shift*front.nz+(u-a)*j/n,h=b-shift*front.nx+(v-b)*j/n
        const [x,z]=toVilla(g,h),y=app.floor(x,z,prior)
        app.obstacles.set(Math.floor(g/12)*65536+Math.floor(h/12),obstacles)
        camera.position.set(x,y+1.67,z)
        const [U,W]=local(g,h)
        for(const [[l,r,t,d],planes] of p.sections.roofs)if(l<=U&&U<=r&&t<=W&&W<=d)
          for(const [height,du,dw] of planes)
            stats.clearance=Math.min(stats.clearance,height+du*U+dw*W+m.r[2]*.1-home.alt-y-.128)
        if(prior!=null){
          stats.rise=Math.max(stats.rise,Math.abs(y-prior))
          assert(!app.blocked(x,z,prior),'Obstruction at '+[p.id,U,W])
        }
        prior=y
        stats.samples++
      }
    }
    stats.routes++
  }
}
console.log('Surveyed side walls',stats)
assert.equal(stats.routes,12)
assert(stats.rise<.19&&stats.clearance>2.26&&Number.isFinite(stats.clearance))

// A later canopy shades a private split-level deck. The wall lies
// behind it. The upper openings are estimates from a single angle.
const deck=plans.find(p=>p.sections.patio)
assert.equal(deck.id,3744333)
const [x,z,c,s]=deck.sections.base,datum=deck.r[2]*.1
const point=(u,w)=>[x+c*u+s*w,z+s*u-c*w]
const at=(u,w)=>toVilla(...point(u,w))
const marked=data.gardenSteps.filter(q=>q.elevated)
assert.equal(marked.length,2)
const metrics={routes:0,samples:0,rise:0}
for(const [a,b] of [[[9.1,4.13],[13.81,4.13]],[[9.1,4.81],[13.81,4.81]],
                    [[11.97,4.16],[11.97,7.68]],[[13.37,4.16],[13.37,7.68]]]){
  for(const [start,end] of [[a,b],[b,a]]){
    let prior,last
    for(let i=0;i<=180;i++){
      const [U,W]=start.map((q,j)=>q+(end[j]-q)*i/180)
      const [g,h]=point(U,W),[u,w]=toVilla(g,h)
      const level=app.floor(u,w,prior)
      const floor=app.gardenSteps.elevatedAt(g,h)
      assert(Math.abs(level+home.alt-floor)<.003)
      if(U<10.09)assert(Math.abs(floor-datum-1.662)<.003)
      if(U>11.42)assert(Math.abs(floor-datum-2.554)<.003)
      app.obstacles.set(Math.floor(g/12)*65536+Math.floor(h/12),obstacles)
      if(last){
        camera.position.set(last[0],prior+1.67,last[1])
        assert(!app.blocked(u,w,prior),'Blocked on fitted deck '+[U,W])
        metrics.rise=Math.max(metrics.rise,Math.abs(level-prior))
      }
      metrics.samples++
      prior=level
      last=[u,w]
    }
    metrics.routes++
  }
}
assert(metrics.rise>.175&&metrics.rise<.18)
const h=datum+2.554-home.alt
const [u,w]=at(13.76,4.12)
camera.position.set(u,h+1.67,w)
assert(app.blocked(...at(14.297,4.12),h),'Privacy screen')
assert(app.blocked(...at(10.1,6.14),h),'Wall behind patio')
assert(app.blocked(...at(13.76,2.81),h),'Missing drop to grade')
assert(app.blocked(u,w,world.terrain(...point(13.76,4.12))-home.alt),'Climb onto raised deck')
// Unrelated garden steps, even if just as tall, do not relax the
// ordinary ground rule or persist after the registered group unloads.
const unrelated=marked.map(q=>({...q,elevated:false}))
app.gardenSteps.rebuild([{gardenSteps:unrelated}])
assert(app.blocked(u,w,h))
assert(!Number.isFinite(app.gardenSteps.elevatedAt(...point(13.76,4.12))))
app.gardenSteps.rebuild([{gardenSteps:unrelated.concat(marked)}])
assert(!app.blocked(u,w,h))
assert(app.blocked(...at(14.297,4.12),h))
console.log('Surveyed private deck',metrics)
