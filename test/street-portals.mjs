// Paired recess jambs, estimated inner top lights and approaches to the seal.
import assert from 'node:assert/strict'
import {entryPositions} from '../src/auckland/architecture-threshold.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {hash} from '../src/auckland/world.js'
import {withSeed} from '../src/mesh.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {roofColour} from '../src/auckland/homes.js'
import {residence} from '../src/auckland/architecture-residence.js'
import {stepPlan,stoopHeight} from '../src/auckland/architecture-steps.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {measuredEntry,measuredSides} from '../src/auckland/architecture-street-cladding.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {boundaries} from '../src/auckland/streetscape-fronts.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla} from '../src/auckland/archive.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
const {world,area}=district()
const near=(a,b)=>Math.abs(a-b)<.001
// Inspect the emitted triangles in metres along and out from the
// registered facade, independent of the worker's district origin.
function* triangles(b,e,y){
  for(const [name,{p,i}] of b.batches)for(let k=0;k<i.length;k+=3){
    let l=Infinity,r=-Infinity,a=Infinity,c=-Infinity,d=Infinity,h=-Infinity
    for(let j=k;j<k+3;j++){
      const n=i[j]*3
      const u=p[n]+b.ox-e.x,w=p[n+2]+b.oz-e.z,level=p[n+1]-y
      const x=u*e.nz-w*e.nx,z=u*e.nx+w*e.nz
      l=Math.min(l,x);r=Math.max(r,x);a=Math.min(a,level);c=Math.max(c,level)
      d=Math.min(d,z);h=Math.max(h,z)
    }
    if(h<-.82||d>4||l<-.05||r>e.w+.05)continue
    yield {name,l,r,a,c,d,h}
  }
}
const camera={position:{}}
const app=Object.assign(Object.create(Stream.prototype),{
 world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),groups:new Map(),
 gardenSteps:new GardenSteps(),view:{camera}
})
area(14355,13231,170)
const block=new District(world,14315,13203,80,0,1),routes=[],solid=[]
const stats={portals:0,walk:0,rise:0}
const homes=new Map([...world.houses(14355,13231,80)].map(m=>[m.id,m]))
const shades=new Map([
 [4102694,[.14,2.50,.52,2.34,2.62]],
 [4102688,[.11,2.59,.49,2.35,2.62]]
])
const checks=[
 [4100081,3.56,.32,.94,2.75,.51,2.33,2.48,undefined,[2.91,1.84]],
 [4100085,.91,.24],
 [4102685,3.66,.24,1.07,2.75,.48,2.27,2.44],
 [4102686,1.28,.09,1.05,2.49,.49,2.06,2.20],
 [4102694,3.81,.05,1.04,2.55,.60,2.04,2.20],
 [4102688,3.44,.08,1.07,2.49,.50,2.09,2.23],
 [4102687,1.60,.08,1.05,2.30,.12,2.05,2.21,.51,[1.91,1.14]]
]
for(const [id,u,y,w,head,back,low,high,glass=w-.2,bend] of checks){
 const m=homes.get(id)
 const base=m.r[2]*.1,outline=corners(m.r[1],m.s),lines=edges(outline)
 const f=frontage(block,m,lines)
 const {door,garage,front:e}=f
 const reading=measuredEntry(measuredSides(m),e)
 assert(reading&&door.observed===reading)
 assert(near(door.t+e.w*.5,u)&&near(door.y,y))
 assert(!garage)
 assert.equal(measuredEntry(measuredSides(m),{...e,z:e.z+.1}),undefined)
 const candidate={...door,observed:undefined,inferred:true}
 const solve=(region,home,bay)=>entryPositions(region,home,lines,e,candidate,bay,f.period,f.neighbours)
 const other={...m,r:structuredClone(m.r)}
 other.r[1][0]++
 assert(!solve(world,other).door?.observed)
 const bank=Object.create(world)
 bank.terrain=()=>base+1.27
 assert(!solve(bank,m).door?.observed)
 const bay={...candidate,w:2.65}
 assert(!solve(world,m,{...bay,inferred:false}).door?.observed)
 const drive=Object.create(world)
 drive.roadAt=(x,z,d,filter)=>filter?.({k:21})?{road:{k:21},x,z,d:.1}:null
 assert(!solve(drive,m,bay).door?.observed)
 const s=stepPlan(world,m,f)
 const at=(t,z)=>[e.x+e.nz*t+e.nx*z,e.z-e.nx*t+e.nz*z]
 assert(near(s.y,y)&&near(s.x+e.w*.5,u)&&!s.canopy)
 assert(near(stoopHeight(world,m,...at(u,s.depth*.5)),base+y))
 const q=frontagePlan(block,m)
 assert(q.foot&&!q.drive)
 const way=[[q.foot.bx,q.foot.bz]]
 if(bend){
  const turn=at(...bend)
  const [x,z]=turn
  assert(Math.hypot(q.foot.ax-x,q.foot.az-z)<.002)
  way.push(turn)
 }else assert(Math.hypot(door.x-q.foot.ax,door.z-q.foot.az)<.002)
 if(reading.screened){
  // The narrower bay actually owns the entrance. A drive or mapped
  // entrance on the wider wall still prevents switching wings.
  assert(e.w<2.4&&lines[1].w>3.9)
  const wide=lines[1]
  const attempt=(preferred,bay)=>entryPositions(world,m,lines,wide,preferred,bay,f.period,f.neighbours)
  assert.equal(attempt(candidate,null).door?.observed,reading)
  assert(!attempt({...candidate,inferred:false},null).door?.observed)
  assert(!attempt(candidate,bay).door?.observed)
 }
 // The path starts at the wall. Stop a walking radius in front of it.
 routes.push([id,[...way,at(u,.365)]])
 for(const level of [0,1]){
  const b=new District(world,m.x-30,m.z-30,60,level,1)
  withSeed(hash(m.x,m.z,m.id),()=>residence(b,m,outline,lines,base,null,roofColour(m.r[5])))
  const tr=[...triangles(b,e,base)]
  if(reading.pitched){
   // The canopy is measured. Neither the shaded door face nor a top
   // light is visible below it, so no extra pane should appear there.
   assert(!w&&!reading.fanlight&&!reading.head)
   const hood=tr.filter(t=>near(t.l,.08)&&near(t.r,1.74)&&near(t.h,.88))
   assert(hood.some(t=>t.name==='metal'&&near(t.a,2.68)&&near(t.c,3)&&near(t.d,0)))
   assert(hood.some(t=>near(t.a,2.47)&&near(t.c,2.79)&&near(t.d,0)))
   assert(hood.some(t=>near(t.a,2.47)&&near(t.c,2.68)&&near(t.d,.88)))
   assert(tr.some(t=>t.name==='joinery'&&near((t.l+t.r)*.5,u)&&t.c<2.47&&t.c>2.1&&t.h<0))
   assert(!tr.some(t=>t.name==='housePane'&&t.c<2.68&&t.r>u-.45&&t.l<u+.45))
  }else{
   const half=w*.5
   assert(tr.some(t=>t.name==='paint'&&near(t.c,head)&&near(t.a,head)&&
     near(t.l,u-half)&&near(t.r,u+half)&&t.d< -back&&t.h>=0),'Reveal '+id)
   assert(tr.some(t=>t.name==='housePane'&&near(t.c,high)&&near(t.a,low)&&
     near(t.l,u-glass*.5)&&near(t.r,u+glass*.5)&&near(t.h,-back+.004)),'Transom '+id)
   const leaf=Math.min(.471,half-.046)
   assert(tr.some(t=>t.name==='joinery'&&near(t.h,-back)&&near(t.c,low-.064)&&
     near(t.r,u+leaf)&&near(t.l,u-leaf)),'Recessed leaf '+id)
  }
  if(reading.screened)assert(tr.some(t=>near(t.h,.56)&&near(t.a,2.59)&&near(t.c,2.74)&&
    near(t.l,.32)&&near(t.r,2.35)),'Measured hood '+id)
  if(shades.has(id)){
   const [left,right,depth,low,high]=shades.get(id)
   const box=tr.filter(t=>near(t.l,left)&&near(t.r,right)&&near(t.h,depth))
   assert(box.some(t=>t.name==='metal'&&near(t.d,0)&&near(t.a,high)&&near(t.c,high+.018)))
   assert(box.some(t=>t.name==='paint'&&near(t.d,depth)&&near(t.a,low)&&near(t.c,high)))
   assert(box.some(t=>t.name==='paint'&&near(t.d,0)&&near(t.a,low)&&near(t.c,low)))
   assert(tr.some(t=>t.name==='housePane'&&t.l>left&&t.r<right&&t.c>low-.19&&t.c<low-.078))
  }
  if(!level)solid.push(...b.finish().solids)
  stats.portals++
 }
}
boundaries(block,survey(block,31))
const data=block.finish()
app.gardenSteps.rebuild([data])
solid.push(...data.solids)
const solids=solid.map(([x,z,w,d,a])=>({x,z,w,d,s:Math.sin(a),c:Math.cos(a)}))
for(const [id,way] of routes)for(const path of [way,way.slice().reverse()]){
 let prior=null
 for(let k=1;k<path.length;k++){
  const [ax,az]=path[k-1],[bx,bz]=path[k]
  const n=Math.ceil(Math.hypot(ax-bx,az-bz)/.05)
  for(let i=0;i<=n;i++){
   const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n
   const [a,c]=toVilla(x,z),y=app.floor(a,c,prior)
   app.obstacles.set(Math.floor(x/12)*65536+Math.floor(z/12),solids)
   if(prior!=null){
    stats.rise=Math.max(stats.rise,Math.abs(y-prior))
    assert(!app.blocked(a,c,prior),'Blocked '+[id,x,z])
   }
   camera.position.x=a
   camera.position.z=c
   prior=y
   stats.walk++
  }
 }
}
assert(stats.walk>1950&&stats.rise<.21)
console.log('Observed door recesses',stats)
