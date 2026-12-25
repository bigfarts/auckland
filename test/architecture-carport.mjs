// node test/architecture-carport.mjs
// Check the open gables, glass, boundary and route at both
// walkable detail levels. The images themselves stay with KartaView.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {treesIn} from '../src/auckland/forest.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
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
const {id,stamp,sections:{base:[x,z,c,s]}}=bandPages['0_3'].plans.find(p=>p.id===3946887)
// W zero at the reference used to fit the photos.
const location=(u,w)=>[x+c*(u-21.5)+s*(w-5.6),z+s*(u-21.5)-c*(w-5.6)]
const local=(a,b)=>[(a-x)*c+(b-z)*s+21.5,(a-x)*s-(b-z)*c+5.6]
area(x,z,196)
const m=[...world.houses(x,z,40)].find(p=>p.id===id)
const observed=recordedWalls({id,stamp,evidence:{stamp}})
assert.equal(observed.walls,3)
assert.equal(observed.glass.length,1)
assert.deepEqual(observed.photo.frames,[207,209,210,208])
assert.equal(observed.photo.sequence,3315569)
assert.equal(observed.photo.date,'2020-12-04')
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
assert(!trunkInPath(edge.ax,edge.az,edge.bx,edge.bz,edge.half,world))
const {kerbs}=roadLayers(yard,3)
assert(kerbs.some(({x,z,rings})=>rings.some((path,j)=>
  kerbOutline(yard,x,z,path,!!j,[edge],[]).events.some(v=>v.w>edge.half))))
for(const p of q.paths)assert(p.observed&&paths.includes(p))
for(const u of [20.568,22.937])for(const w of [-.29,.81]){
  const [x,z]=location(u,w)
  assert(q.paths.some(p=>{
    if(p.drive||p.driveTone!==1||p.maskOnly)return false
    const sx=p.bx-p.ax,sz=p.bz-p.az,len=Math.hypot(sx,sz)
    const along=((x-p.ax)*sx+(z-p.az)*sz)/len
    return along>0&&along<len&&Math.abs((x-p.ax)*sz-(z-p.az)*sx)<len*p.half
  }),'Unpaved corner inside the porch')
}
assert(!q.f.garage)
assert.equal(q.f.units[0].steps.count,0)
for(const p of boundaryRuns(yard)){
  const [u,w]=local(p.ax,p.az),[a,d]=local(p.bx,p.bz)
  if(Math.min(w,d)>-9&&Math.max(w,d)<-5.6&&Math.max(u,a)>13.4&&Math.min(u,a)<19.5){
    assert(p.kind!=='timber','Overlapping divider')
    assert(Math.min(u,a)>19.2||Math.max(u,a)<13.9,'Obstructed drive')
  }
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
  const block=new District(world,x-28,z-28,56,level,1)
  treesIn(block)
  const site=new PlantingSite(block)
  const plants=[]
  for(const t of block.crowns){
    const x=t.x+block.ox,z=t.z+block.oz
    const [u,w]=local(x,z)
    if(u<13.91||u>28.3||w< -14.1||w>1.18)continue
    assert(u>19.33||w>1.046,'Stem in the open carport')
    if(!t.hue)continue
    assert(w< -2&&!site.paved(x,z)&&Math.abs(t.y-site.elevation(x,z))<.001)
    plants.push(t.form)
  }
  assert.deepEqual(plants.sort(),['camellia','camellia','nikauYoung','nikauYoung','shrub','shrub'])
  const b=new District(world,m.x-.01,m.z-.01,.02,level,1)
  const {panels,cover,data}=measure(b,local,52.1)
  for(const part of data.parts)assert(part.p.every(Number.isFinite))
  assert(cover.length>8)
  const join=panels.filter(p=>p.kind==='paint'&&p.a<.68&&p.h>3.722&&p.l<16.05&&p.r>16&&p.near<1.2)
  assert(join.some(p=>p.r-p.l>.15&&p.near<1.149))
  assert(join.some(p=>p.far-p.near>.15&&p.l<16.006))
  const cheeks=panels.filter(p=>p.kind==='siding'&&p.near< -.407&&p.far>-.478)
  for(const u of [20.67,22.87]){
    const slab=cheeks.filter(p=>p.l<u&&u<p.r&&p.a<2.122)
    assert(slab.length&&Math.abs(Math.max(...slab.map(p=>p.h))-2.123)<.004)
  }
  const lintel=cheeks.filter(p=>p.l<21.638&&21.638<p.r)
  assert(Math.abs(Math.min(...lintel.map(p=>p.a))-3.229)<.001)
  assert(lintel.every(p=>p.a>=3.228))
  for(const u of [20.44,23.064])
    assert(panels.some(p=>p.l<=u&&p.r>=u&&p.near<-.923&&p.far>1.117&&p.a>3.212&&p.h<3.75))
  const glass=panels.filter(p=>p.kind==='housePane'&&p.a>5.55&&p.l<19)
  assert.equal(glass.length,8)
  for(const [u,w]of [[18.47,3.39],[18.423,8.515]]){
    const group=glass.filter(p=>Math.abs(p.near-w)<1.108)
    assert.equal(group.length,4)
    assert.equal(group.filter(p=>p.l<u-.5&&p.r>u-.062).length,1)
    assert.equal(group.filter(p=>p.h>6.503&&p.h<6.509).length,2)
    assert(group.every(p=>Math.abs(p.a-5.62)<.001))
  }
  const siding=panels.filter(p=>p.kind==='siding'&&p.near< -5.65)
  assert(siding.length&&siding.every(p=>p.col===8616294))
  assert(Math.abs(Math.max(...siding.map(p=>p.h))-5.155)<.007)
  for(const u of [14.45,16.26,17.19,18.86]){
    const cover=siding.filter(p=>p.l<u&&p.r>u)
    assert(Math.abs(Math.min(...cover.map(p=>p.a))-3.294)<.001)
  }
  // Both directions around the post and through the low porch walls.
  const paths=[-.132,0,.132].flatMap(t=>[
    [[16.16+t,-14.05],[16.29+t,-8.53],[17.229+t,-1.32+t],
     [21.668+t,-1.225+t],[21.682+t,-.014],[22.028+t,.555]],
    [[14.64+t,-13.72],[14.707+t,-8.11],[14.659+t,-.291]],
    [[17.725+t,-13.72],[17.838+t,-8.11],[18.52+t,.36]],
    [[21.89+t,-9.5],[21.89+t,-7.9],[21.686+t,-1.89],[21.682+t,-.014],[22.04+t,.55]]
  ])
  const yard=new District(world,x-26,z-26,52,level,1)
  walk(yard,data,location,paths)
}
assert(stats.rise<.19)
console.log('Open carport and twin dormers',stats)
