// node test/architecture-rebuilt.mjs
// Check the stepped gables, glass, boundary and route at both
// walkable detail levels. The images themselves stay with KartaView.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {treesIn} from '../src/auckland/forest.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {bandPages,bandSpans} from '../src/auckland/architecture-veranda-data.js'
import {recordedWalls} from '../src/survey/evidence.js'
import {accessPaths,frontagePlan} from '../src/auckland/streetscape-access.js'
import {surveyedYard} from '../src/auckland/streetscape-yard-survey.js'
import {boundaries,boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {kerbOutline} from '../src/auckland/streetscape-curbs.js'
import {roadLayers} from '../src/auckland/paving.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla} from '../src/auckland/archive.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'

import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {raw,skyline,height} from './terrace-rays.mjs'
import {blocks,outlook} from '../src/auckland/outlook-build.js'

const {world,area}=district()
const key='0_3',page=bandPages[key],ranges=bandSpans[key].slice(2)
const house=page.plans.find(p=>p.id===3946889)
const {id,stamp,sections:{base:[x,z,c,s]}}=house
const location=(u,w)=>[x+c*u+s*w,z+s*u-c*w]
const local=(a,b)=>[(a-x)*c+(b-z)*s,(a-x)*s-(b-z)*c]
area(x,z,196)
const m=[...world.houses(x,z,40)].find(p=>p.id===id)
const observed=recordedWalls({id,stamp,evidence:{stamp}})
assert.equal(observed.walls,3)
assert.equal(observed.glass.length,3)
assert.deepEqual(observed.photo.frames,[213,211])
assert.equal(observed.photo.sequence,3315569)
assert.equal(observed.photo.date,'2020-12-04')

// A later byte edit or an earlier registered volume in either range
// must leave both prior sources alone in the skyline.
const packet=raw('outlook',key)
const start=16+14*packet.readUInt32LE(8)
const n=packet.readUInt32LE(start),size=packet.readUInt32LE(start+4)
const bytes=packet.subarray(start+8,start+8+n*16+size)
const former=ranges.find(q=>!q[3]),replacement=ranges.find(q=>q[3]?.[0]===id)
const pair=[former,replacement],firsts=pair.map(row=>row[0])
const matched=(data,prior=[])=>registeredBuildings(0,3,data,n,size,prior)?.filter(q=>firsts.includes(q.first))??[]
const active=matched(bytes)
assert.equal(active.find(q=>q.first===former[0]).r,null)
assert.equal(active.find(q=>q.first===replacement[0]).r[0],id)
for(const [first,count] of pair){
  const updated=Buffer.from(bytes)
  updated[first]^=1
  assert.equal(matched(updated).length,0)
  const changed={first,end:first+count,r:[id,[],528]}
  assert.deepEqual(matched(bytes,[changed]),[changed])
}
const direct=blocks([[0,3,ranges.map(row=>row[3]).filter(Boolean)]])
const packed=outlook(packet).city
for(const city of [direct,packed]){
  const roof=skyline(city,m.s,house.owner)
  for(const u of [9.98,10.78,11.51]){
    const occupied=location(u,16.15),clear=location(u,18.69)
    assert(height(roof,...occupied)>58.1)
    assert(!Number.isFinite(height(roof,...clear)))
    assert(world.blocked(...occupied,.153))
    assert(!world.blocked(...clear,.153))
  }
}

const yard=new District(world,x-26,z-26,52,0,1)
const q=frontagePlan(yard,m),paths=accessPaths(yard)
const changed=structuredClone(m.r)
changed[1][1]++
assert(!surveyedYard(world,{...m,r:changed},q.f))
assert.equal(q.yard.walls.length,4)
for(const w of q.yard.walls)assert(boundaryRuns(yard).some(p=>
  Math.hypot(p.ax-w.ax,p.az-w.az,p.bx-w.bx,p.bz-w.bz)<.01))
const edge=q.drive
assert(q.road.id===7634080&&edge&&sealDistance(world,edge.bx,edge.bz,2)<-.12)
assert(edge.kerbHalf>edge.half+.8)
const {kerbs}=roadLayers(yard,3)
assert(kerbs.some(({x,z,rings})=>rings.some((path,j)=>
  kerbOutline(yard,x,z,path,!!j,[edge],[]).events.some(v=>v.w>edge.half))))
for(const p of q.paths)assert(p.observed&&paths.includes(p))
for(const p of boundaryRuns(yard)){
  const [u,w]=local(p.ax,p.az),[a,d]=local(p.bx,p.bz)
  if(Math.min(w,d)>-5.94&&Math.max(w,d)<-4.8&&Math.max(u,a)>3.37&&Math.min(u,a)<12.77)
    assert.equal(p.kind,'trellis','An opaque divider survived inside the open rails')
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
// Decode the actual walk and block buffers. Require a closed blind on
// the three directly checked openings only, including both gables.
function checkSlats(data){
  const {u}=data.parts.find(p=>p.id==='housePane')
  const pitch=[]
  for(let k=0;k<u.length;k+=8){
    const code=Math.floor((u[k]/2-1)/32768)
    if(!code)continue
    assert.equal(u[k+2],u[k]+1)
    pitch.push(code-10)
  }
  assert.deepEqual(pitch.sort((a,b)=>a-b),[46,46,47])
}
for(const level of [0,1,2]){
  const b=new District(world,m.x-.01,m.z-.01,.02,level,1)
  const {panels,cover,data}=measure(b,local,52.8)
  checkSlats(data)
  if(level===2)continue
  const block=new District(world,x-28,z-28,56,level,1)
  treesIn(block)
  const site=new PlantingSite(block)
  const plants=[]
  for(const t of block.crowns){
    const x=t.x+block.ox,z=t.z+block.oz
    const [u,w]=local(x,z)
    if(u< -.88||u>13.15||w< -5.47||w>4.47)continue
    assert(u>3.58&&w< -4.39,'Stem in the paved approach')
    assert(!site.paved(x,z)&&Math.abs(t.y-site.elevation(x,z))<.001)
    plants.push(t.form)
  }
  assert.equal(plants.length,7)
  for(const part of data.parts)assert(part.p.every(Number.isFinite))
  assert(cover.length>8)
  const glass=panels.filter(p=>p.kind==='housePane')
  // Check the final projected panes in metres, including both joints
  // and the returns behind the low pitched roof. Reject extras.
  const target=[
    [7.94,10.401,1.559,1.559,4.51,5.276],
    [6.25,6.25,1.977,3.932,4.066,5.317],
    [8.006,10.542,-.834,-.807,1.304,2.557]
  ]
  const close=glass.filter(p=>p.near<4.3)
  assert.equal(close.length,3)
  for(const expected of target)assert(close.some(p=>[p.l,p.r,p.near,p.far,p.a,p.h].every(
    (n,i)=>Math.abs(n-expected[i])<.013)))
  const shutter=panels.filter(p=>p.kind==='paint'&&p.col===0x454649&&p.h-p.a>1.96)
  assert.equal(shutter.length,1)
  const panel=shutter[0]
  assert(panel.l>6.18&&panel.r<6.31&&panel.near<-.33&&panel.far>4.12)
  assert(Math.abs(panel.h-2.61)<.01)
  assert.equal(glass.filter(p=>p.near>8.5&&p.a>=3.5).length,4)
  const paths=[-.149,0,.149].flatMap(t=>[
    [[1.482+t,-9.638],[1.47+t,-5.58],[1.201+t,2.28+t],[5.131+t,2.28+t],[5.131+t,3.975]],
    [[1.482+t,-9.638],[1.47+t,-5.58],[1.201+t,1.071+t],[5.621,1.767+t]],
    [[1.482+t,-9.638],[1.47+t,-5.58],[1.201+t,2.87],[.66+t,13.45]]
  ])
  const yard=new District(world,x-26,z-26,52,level,1)
  walk(yard,data,location,paths)
}
assert(stats.rise<.19)
console.log('Rebuilt frontage and side shutter',stats)
