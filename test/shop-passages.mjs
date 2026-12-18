// node test/shop-passages.mjs
// Walk from each measured public crossing, including the ends of the
// slabs. Do not rely on the dimension of a rendered shop unit or sign.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {forecourts} from '../src/auckland/streetscape-access.js'
import {lotLines} from '../src/auckland/streetscape-lot-lines.js'
import {onPad} from '../scripts/auckland/shop_sites.mjs'
import {passages} from '../src/auckland/streetscape-passages.js'
import {nearSegment} from '../src/auckland/world.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
import {treesIn} from '../src/auckland/forest.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'

const {world,area}=district()
const project=(p,u,v)=>[p.cx+p.nz*u+p.nx*v,p.cz-p.nx*u+p.nz*v]
const stats={lanes:0,polygons:0,samples:0,joins:0,turns:0}
const lanes=[
  // Two walls, crossing, clear width at front and rear, rear distance.
  [3961466,3961465,1214695530,4.16,4.56,8.86],
  [3977372,3977223,1214700495,5.07,5.00,21.39],
  [3909481,3871878,1231257108,5.04,4.01,9.11],
  [4067539,4067538,602240308,4.44,4.44,23.23],
  [4014999,4015211,1033651952,3.85,4.52,15.00],
  [3983734,3983736,1526659051,4.41,4.45,13.87],
  [4678826,3769718,1213500854,3.15,3.37,15.04]
]
for(const [id,other,way,w0,w1,length] of lanes){
  const [x,z]=passages.get(id)
  area(x,z,370)
  const pads=[...forecourts(world,x,z,88)].filter(p=>p.passage)
  const owners=new Map([...world.houses(x,z,88,true)].map(b=>[b.id,b]))
  const axis=pads.find(p=>p.entrance===id)
  assert(axis&&owners.has(other))
  const local=(u,d)=>project(axis,u,d)
  const paved=(x,z)=>pads.some(p=>onPad(p,x,z))
  const {cx,cz,nx,nz}=axis
  const b=new District(world,Math.floor(cx/60)*60,Math.floor(cz/60)*60,60,0,1)
  const site=new PlantingSite(b)
  const fences=[...lotLines(world,cx,cz,79,1)].filter(f=>f.k!==2||f.height)
  const cross=world.roadAt(cx,cz,6,r=>r.id===way,true)
  const centre=(cross.x-cx)*nx+(cross.z-cz)*nz
  assert(Math.abs(axis.back-centre)<cross.road.half-.1)
  for(const p of pads){
    assert(!p.court&&p.points.length>=4&&p.points.flat().every(Number.isFinite))
    const m=owners.get(p.entrance)
    assert(m&&[id,other].includes(m.id))
    // All corners must fit in the worker's existing 25 m halo.
    for(const [x,z] of p.points)assert(Math.max(m.a-x,m.b-z,x-m.c,z-m.d)<25)
    for(let u=p.left+.1;u<p.left+p.width;u+=.31)
    for(let v=p.back+.12;v<p.back+p.depth;v+=.31){
      const [x,z]=project(p,u,v)
      if(!onPad(p,x,z))continue
      assert(!trunkInPath(x,z,x,z,.12))
      assert(!fences.some(f=>nearSegment(x,z,f.ax,f.az,f.bx,f.bz)<.018))
      stats.samples++
    }
    stats.polygons++
  }
  // Probe almost to the opposing walls, through the first metre of
  // the wider rear connection. The join needs both paint and the
  // plant exclusion used by the street worker across the entire gap.
  for(let d=centre;d<=length+1;d+=.092){
    const w=w0+(w1-w0)*Math.max(0,Math.min(1,d/length))
    for(let j=-10;j<=10;j++){
      const [x,z]=local((w*.5-.062)*j*.1,d)
      assert(paved(x,z)||world.roadAt(x,z,.001,r=>r.id===way),[id,x,z,'gap'].join())
      if(d>axis.back+.04){
        assert(site.paved(x,z),[id,x,z,'planting'].join())
        if(Math.abs(j)<9)assert(!world.blocked(x,z,.03),[id,x,z,'wall'].join())
      }
      stats.joins++
    }
  }
  stats.lanes++
  if(id===3977372){
    // The two tall returns are visible only in the height survey.
    assert(!paved(...local(3,28))&&!paved(...local(20,37)))
    assert(paved(...local(7,29))&&paved(...local(18,31)))
  }
  if(id===4014999){
    // Sweep across the oblique transition to the Parnell Road shop.
    // Nominally parallel edges in two local frames drift apart here.
    const forecourt=[...forecourts(world,x,z,88)].filter(p=>!p.passage&&p.entrance===id)
    assert(forecourt.length)
    for(let v=17.21;v<24.02;v+=.099){
      let shared=0
      for(let u=1.38;u<=2.04;u+=.01){
        const [a,c]=local(u,v)
        const rear=paved(a,c),front=forecourt.some(p=>onPad(p,a,c))
        assert(rear||front,[id,u,v,'unpaved seam'].join())
        if(rear&&front)shared+=.01
      }
      assert(shared>.16,'allow for antialiasing at the shared edge')
    }
  }
  if(id===4067539){
    // The long cross-aisle separates these two owners. Both halves of
    // the parking row need to meet it along their visible edge.
    for(let u=-25;u<25;u+=.18){
      const [x,z]=local(u,31.94-.0636*u-.36)
      assert(paved(x,z)&&world.roadAt(x,z,.01,r=>r.id===602240311))
    }
  }
  if(id!==4678826)continue
  // Follow the actual dogleg south of the Green Bay shed. The asphalt
  // sidewalk crosses only the entrance. It does not extend to this turn.
  const trail=[[0,1.3],[0,15],[.7,25],[.85,33.8],[1.6,36.1],[4,38],
    [7.2,38.52],[10.5,38.24],[13.2,38],[15,37.28],[16.85,36.51],
    [18.45,34.58],[20.8,30.51],[26.3,28.45],[33.4,28.1],[40.42,25.65]]
  for(let j=1;j<trail.length;j++){
    const [a,c]=trail[j-1],[b,d]=trail[j],dx=b-a,dz=d-c,n=Math.hypot(dx,dz)
    for(const u of [-1,0,1]){
      let height
      for(let t=0;t<=n;t+=.08){
        const [x,z]=local(a+(dx*t+dz*u)/n,c+(dz*t-dx*u)/n)
        assert(paved(x,z)&&!world.blocked(x,z,.09),[id,j,t,u,x,z].join())
        const y=world.terrain(x,z)
        if(height!=null)assert(Math.abs(y-height)<.046)
        height=y
        stats.turns++
      }
    }
  }
  for(const v of [33.61,34.59,35.28])for(let u=7.2;u<15;u+=.29)assert(!paved(...local(u,v)))
  // A synthetic shrub used to stand on the flat bend. Preserve the
  // actual planted edge a couple of metres farther along the lane.
  assert(paved(...local(17.78,36.22)))
  const elbow=new District(world,-6420,8100,60,0,1)
  treesIn(elbow)
  assert(elbow.crowns.some(t=>t.key===2259756916))
  assert(!elbow.crowns.some(t=>paved(t.x+elbow.ox,t.z+elbow.oz)))
  for(const p of [[22.16,37.29],[23,18],[32,21],[37.5,32.18],
    [43.12,29.31],[11.18,22.4],[-5,21.1],[0,43.5]])assert(!paved(...local(...p)))
}
// Continuous roofs, a hedge interruption and an obstructed industrial
// gateway fail the independent aerial and ground checks.
for(const id of [3696229,3696993,3760861,3961431,3957193])assert(!passages.has(id))
assert.equal(stats.lanes,7)
assert.equal(stats.polygons,15)
console.log(stats)
