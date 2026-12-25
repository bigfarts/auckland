// node test/slope-front.mjs
import assert from 'node:assert/strict'
import * as T from 'three'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {bandPages} from '../src/auckland/architecture-covered-row-data.js'
import {frontagePlan,accessPaths} from '../src/auckland/streetscape-access.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla} from '../src/auckland/archive.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {recordedWalls} from '../src/survey/evidence.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {surveyedYard} from '../src/auckland/streetscape-yard-survey.js'

const {world,area}=district()
const camera={position:new T.Vector3()}
const app=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),groups:new Map(),
  gardenSteps:new GardenSteps(),view:{camera}
})

function frame({sections:{base:[x,z,c,s]}}){
  return {
    xy:(u,w)=>[x+c*u+s*w,z+s*u-c*w],
    local:(a,b)=>[(a-x)*c+(b-z)*s,(a-x)*s-(b-z)*c]
  }
}
const plan=bandPages['-8_-2'].plans.find(p=>p.id===3744280)
const {xy,local}=frame(plan)
const [X,Z]=xy(0,2)
area(X,Z,320)
const districtAt=level=>new District(world,X-17,Z-17,34,level,1)
const yard=districtAt(0)
const paths=accessPaths(yard)
homes(yard)
streetscape(yard)
const data=yard.finish()
app.gardenSteps.rebuild([data])
const obstacles=data.solids.map(([x,z,w,d,a])=>({x,z,w,d,s:Math.sin(a),c:Math.cos(a)}))
const stats={routes:0,samples:0,rise:0}
const m=[...world.houses(X,Z,40)].find(q=>q.id===plan.id)
const q=frontagePlan(yard,m)
assert.equal(q.f.units.length,1)
assert(q.drive&&q.yard.garden&&q.yard.walls.length===6)
assert(q.paths.every(a=>paths.includes(a)&&a.observed&&a.driveTone===3))
const r=structuredClone(m.r)
r[1][0]++
assert(!surveyedYard(world,{...m,r},q.f))
const {door,steps}=q.f.units[0]
assert.equal(steps.count,7)
const [cross,slab,side]=q.paths
const end=q.paths.at(-1)
assert(cross.drive&&slab.drive&&!side.drive&&!q.foot.drive&&!end.drive)
const [u,w]=local(door.x,door.z),[a,h]=local(slab.ax,slab.az)
const road=world.roadAt(cross.bx,cross.bz,9,t=>t.id===44084488,true)
assert(road&&sealDistance(world,cross.bx,cross.bz,1)<-.125)
const walls=recordedWalls({id:plan.id,stamp:plan.stamp,evidence:{stamp:plan.stamp}})
assert.equal(walls.lines.length,3)
assert.equal(walls.glass.length,3)
assert.deepEqual(walls.photo,{sequence:3590517,date:'2020-08-22',frames:[442,439]})
const leg=[local(cross.ax,cross.az),local(cross.bx,cross.bz)]
const walk=[[u,w-.42],local(q.foot.bx,q.foot.bz),local(end.bx,end.bz),...leg]
const drive=[[a,h-.58],local(slab.bx,slab.bz),...leg]
for(const path of [walk,drive]){
  for(const track of [path,path.slice().reverse()])for(const dx of path===walk?[-.18,0,.18]:[-1.47,-.18,0,.18,1.47]){
    let prior
    for(let i=1;i<track.length;i++){
      const [b,f]=track[i-1],[d,k]=track[i]
      const n=Math.ceil(Math.hypot(b-d,f-k)/.033)
      for(let j=0;j<=n;j++){
        const [x,z]=xy(b+dx+(d-b)*j/n,f+(k-f)*j/n)
        const [X,Z]=toVilla(x,z),y=app.floor(X,Z,prior)
        app.obstacles.set(Math.floor(x/12)*65536+Math.floor(z/12),obstacles)
        camera.position.set(X,y+1.67,Z)
        if(prior!=null){
          stats.rise=Math.max(stats.rise,Math.abs(y-prior))
          assert(!app.blocked(X,Z,prior),'Obstruction at '+local(x,z))
        }
        prior=y
        stats.samples++
      }
    }
    stats.routes++
  }
}
assert.equal(stats.routes,16)
assert(stats.rise<.19)

// Test real triangles against the wall stations in the survey frame.
// The sloped upper garage light is still inferred and uncounted.
const datum=m.r[2]*.1
for(const level of [0,1,2]){
  const b=new District(world,m.x-.05,m.z-.05,.1,level,1)
  homes(b)
  const data=b.finish()
  function vertices(id){
    const p=data.parts.find(q=>q.id===id).p
    const points=[]
    for(let i=0;i<p.length;i+=3)
      points.push([...local(p[i]+b.ox,p[i+2]+b.oz),p[i+1]-datum])
    return points
  }
  const glass=vertices('housePane')
  function near(points,u,w,y){
    return points.some(([a,d,h])=>Math.hypot(u-a,w-d,y-h)<.008)
  }
  const edge=level===2?5.03:5.184
  assert(near(glass,-2.185,edge,3.57)&&near(glass,-1.675,edge,3.92))
  assert.equal(glass.filter(([u,w,y])=>u< -1.65&&w<5.21&&y>2&&y<2.86).length,4)
  for(const y of [1.605,4.28]){
    const light=glass.filter(([u,w,h])=>Math.abs(u-.34)<.05&&w>4&&w<4.6&&Math.abs(h-y)<.46)
    assert.equal(light.length,4)
    const span=k=>Math.max(...light.map(a=>a[k]))-Math.min(...light.map(a=>a[k]))
    assert(Math.abs(span(1)-(level===2?.4:.328))<.004&&span(2)>.817)
  }
  if(level<2){
    const panes=vertices('glass')
    for(const [,,u,w] of plan.sections.roofLights)
      assert.equal(panes.filter(([a,d])=>Math.hypot(a-u,d-w)<.56).length,4)
  }
  const plaster=vertices('plaster')
  const [l,r,toe,head,low,high]=plan.sections.balconies[1].skirt
  for(const u of [l,r])assert(near(plaster,u,toe,low)&&near(plaster,u,head,high))
  const cover=vertices('archIron')
  for(const u of [.317,5.173]){
    assert(near(cover,u,19.224,2.562))
    assert(near(cover,u,16.432,2.562))
  }
}
console.log('Raked roof entrance',stats)
