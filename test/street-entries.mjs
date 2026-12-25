// node test/street-entries.mjs
import assert from 'node:assert/strict'
import {entryPositions} from '../src/auckland/architecture-threshold.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {hash} from '../src/auckland/world.js'
import {withSeed} from '../src/mesh.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla} from '../src/auckland/archive.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {treesIn} from '../src/auckland/forest.js'
import {streetParking} from '../src/auckland/parking.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {homes,roofColour} from '../src/auckland/homes.js'
import {residence} from '../src/auckland/architecture-residence.js'
import {stepPlan,stoopHeight} from '../src/auckland/architecture-steps.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {measuredEntry,measuredSides} from '../src/auckland/architecture-street-cladding.js'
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
// Walk the new approach from the public path to the door and from
// the road to the shutter. Include the real fence and street trees.
function checkApproaches(m,e,door,garage){
 const plan=frontagePlan({region:world},m)
 assert.equal(plan.paths.length,2)
 const eye={x:0,z:0},app=Object.assign(Object.create(Stream.prototype),{
  world,groups:new Map(),marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
  gardenSteps:new GardenSteps(),view:{camera:{position:eye}},ready:[],stats:{compile:0}
 })
 const routes=[]
 for(const path of plan.paths){
  const target=path.drive?garage:door
  assert(near(path.ax,target.x)&&near(path.az,target.z))
  assert(path.half>=target.w*.5&&Math.hypot(path.bx-path.ax,path.bz-path.az)>5.7)
  for(const offset of [-.12,0,.12]){
   const route=[]
   for(let k=0;k<=114;k++){
    const t=k/114,x=path.ax*(1-t)+path.bx*t+offset*e.nz,z=path.az*(1-t)+path.bz*t-offset*e.nx
    if(Math.hypot(x-path.ax,z-path.az)<=.3)continue
    const i=Math.floor(x/60),j=Math.floor(z/60),key=i+'_'+j
    if(!app.groups.has(key)){
     const b=new District(world,i*60,j*60,60,0,1)
     homes(b)
     streetscape(b)
     streetParking(b)
     treesIn(b,true)
     app.groups.set(key,{solids:b.obstacles,gardenSteps:b.gardenSteps})
    }
    route.push(toVilla(x,z))
   }
   routes.push(route,route.slice().reverse())
  }
 }
 app.reindex=true
 app.apply(1)
 for(const route of routes){
  let prior
  for(const [u,v] of route){
   const y=app.floor(u,v,prior)
   if(prior!=null){
    assert(!app.blocked(u,v,prior))
    assert(Math.abs(y-prior)<.19)
   }
   prior=y
   eye.x=u
   eye.z=v
  }
 }
}
const checks=[[3704262,-8965,-564,4.31,.02],[3728264,-9169,-504,4.6,.76],[4100350,14850,13350,1,.01]]
for(const [id,x,z,u,y]of checks){
 area(x,z,180)
 const m=[...world.houses(x,z,42)].find(q=>q.id===id)
 const base=m.r[2]*.1,outline=corners(m.r[1],m.s),lines=edges(outline)
 const f=frontage({region:world},m,lines)
 const {door,garage,front:e}=f
 const sides=measuredSides(m)
 const reading=measuredEntry(sides,e)
 assert(reading&&door.observed===reading)
 assert(near(door.t+e.w*.5,u)&&near(door.y,y))
 assert.equal(measuredEntry(sides,{...e,z:e.z+.1}),undefined)
 const other={...m,r:m.r.slice()}
 other.r[1]=other.r[1].slice()
 other.r[1][0]++
 const candidate={...door,observed:undefined,inferred:true}
 const solve=(region,home)=>entryPositions(region,home,lines,e,candidate,null,f.period,f.neighbours)
 assert(!solve(world,other).door?.observed)
 const bank=Object.create(world)
 bank.terrain=()=>base+1.27
 assert(!solve(bank,m).door?.observed)
 const s=stepPlan(world,m,f)
 const at=(t,z)=>[e.x+e.nz*t+e.nx*z,e.z-e.nx*t+e.nz*z]
 assert(near(s.y,y)&&near(s.x+e.w*.5,u)&&!s.canopy)
 if(reading.garage){
  const explicit=entryPositions(world,m,lines,e,candidate,garage,f.period,f.neighbours)
  assert(!explicit.door?.observed)
  assert(s.count===0&&s.rise===0)
  assert(Math.abs(base+y-world.terrain(...at(u,s.depth+.18))-.161)<.105)
 }else assert(s.count>0&&s.rise>0&&s.rise<.2)
 for(let n=0;n<=s.count;n++){
  const d=n?s.depth+s.run*(n-.5):s.depth*.5
  assert(near(stoopHeight(world,m,...at(u,d)),base+y-s.rise*n))
 }
 if(reading.platform){
  assert(near(s.depth,2.74))
  for(const t of [.23,6])assert(near(stoopHeight(world,m,...at(t,2.64)),base+y))
 }
 for(const level of [0,1]){
  const b=new District(world,m.x-30,m.z-30,60,level,1)
  // Verify the measured metal actually reaches the window profiles.
  const tint=sides.find(q=>q.entry===reading).trim
  const face=b.face.bind(b)
  let frame=false,leaf=false,jamb=false
  b.face=(kind,colour,...args)=>{
   if(kind==='paint'&&colour===tint&&args.slice(0,4).every(a=>{
      const v=b.worldPoint(...a)
      return (v.x-e.x)*e.nx+(v.z-e.z)*e.nz<-.014
   }))frame=true
   if(reading.reveal&&args.slice(0,4).every(a=>{
     const v=b.worldPoint(...a),tx=v.x-e.x,tz=v.z-e.z
     const cx=tx*e.nz-tz*e.nx-u
     const depth=kind==='joinery'?.47:.52
     return Math.abs(cx)<.56&&near(tx*e.nx+tz*e.nz,-depth)
   })){
     if(kind==='joinery'&&colour===0x393b3b&&args[4][0]<16)leaf=true
     if(kind==='paint'&&colour===tint)jamb=true
   }
   return face(kind,colour,...args)
  }
  withSeed(hash(m.x,m.z,m.id),()=>residence(b,m,outline,lines,base,null,roofColour(m.r[5])))
  const tr=[...triangles(b,e,base)]
  if(id===4100350){
   // A broad shutter on the right replaces the old narrow one on
   // the left. The right jamb is bounded rather than directly seen.
   assert(near(garage.t+e.w*.5,4.385)&&near(garage.w,4.33)&&near(garage.y+garage.height,2.14))
   if(!level)checkApproaches(m,e,door,garage)
   assert(tr.some(t=>t.name==='joinery'&&near(t.l,.529)&&near(t.r,1.471)&&t.a<.03&&near(t.c,1.861)))
   assert(tr.some(t=>near(t.l,2.266)&&near(t.r,6.504)&&t.d>-.205&&t.h<-.19&&t.c>2.11))
   assert(!tr.some(t=>['siding','homeBrick','plaster','housePane'].includes(t.name)&&
     t.r>2.23&&t.l<6.54&&t.a<2.11&&t.c>garage.y+.055&&t.h>-.185&&t.d<.18&&
     !(t.name==='plaster'&&t.h>1&&t.c<garage.y+.07)))
   continue
  }
  assert(tint&&frame)
  const stop=reading.reveal?-.52:-.091
  if(reading.reveal){
   assert.equal(reading.reveal,47)
   assert(leaf&&jamb,'Missing recessed neutral leaf or estimated pale stop')
   assert(!tr.some(t=>t.name==='housePane'&&t.l<u+.42&&t.r>u-.42&&t.a<y+2.1&&t.h>-.5))
  }
  assert(tr.some(t=>t.name==='paint'&&near(t.a,y)&&near(t.l,u-.558)&&near(t.r,u+.558)&&
    near(t.d,stop)&&near(t.h,t.d)&&t.c>y+1.85&&(!reading.head||Math.abs(t.c-2.73)<.01)))
  assert(tr.some(t=>near(t.l,s.l+e.w*.5)&&near(t.r,s.r+e.w*.5)&&near(t.d,0)&&
    near(t.h,s.depth)&&Math.abs(t.c-y)<.01), 'Missing landing '+id)
  // The paired opening is an estimate. Check the mesh at the exposed
  // light without adding that estimate to the measured glass inventory.
  assert(reading.repeat)
  const [l,r,a,c,posts,rails,,side]=reading.repeat
  const pane=t=>t.name==='housePane'&&near(t.l,l*.01-.01)&&near(t.r,r*.01+.01)&&
    near(t.a,a*.01-.01)&&near(t.c,c*.01+.01)&&t.h<0
  assert(tr.some(pane))
  if(side){
   const bar=t=>t.name==='paint'&&t.h<0&&t.r-t.l>.5&&near((t.a+t.c)*.5,side*.01)
   assert(tr.some(t=>bar(t)&&near(t.r,posts[0]*.01)))
   assert(tr.some(t=>bar(t)&&near(t.l,posts[1]*.01)))
   assert(!tr.some(t=>bar(t)&&t.l<posts[0]*.01+.2&&t.r>posts[1]*.01-.2))
  }
  for(const rail of rails)assert(tr.some(t=>t.name==='paint'&&near((t.a+t.c)*.5,rail*.01)&&
    near(t.l,l*.01-.046)&&near(t.r,r*.01+.046)&&t.h<0))
  if(reading.canopy){
   assert(tr.some(t=>near(t.l,3.51)&&near(t.r,5.18)&&near(t.a,2.39)&&near(t.c,2.85)&&near(t.d,.79)))
  }
  const returnWall=sides.find(q=>q.visible)
  if(returnWall){
   const e=lines.find(k=>near(k.x,returnWall.x)&&near(k.z,returnWall.z))
   const {extent:[a,c],cap:[u,y],repeat:[l,r,lo,hi]}=returnWall.visible
   const visible=[...triangles(b,e,base)]
   const windows=visible.filter(t=>t.name==='housePane'&&t.h<0)
   assert(windows.some(t=>t.r<a*.01), 'No windows left on the unseen return')
   // A fence hides the lower sill. Keep the matching unit separate
   // from observed glass and confirm the exposed wall at its right.
   assert(windows.some(t=>near(t.l,l*.01-.01)&&near(t.r,r*.01+.01)&&
     near(t.a,lo*.01-.01)&&near(t.c,hi*.01+.01)))
   assert(!windows.some(t=>t.l<c*.01&&t.r>r*.01+.05&&t.a<y*.01+.1))
   if(!level)assert(visible.some(t=>t.name==='paint'&&near((t.l+t.r)*.5,u*.01)&&
     near((t.c+t.a)*.5,y*.01+.121)&&near(t.r-t.l,.216)&&t.d>.17))
  }
  if(reading.sheet){
   const panels=tr.filter(t=>t.name==='plaster'&&near(t.d,.47))
   assert(panels.some(t=>near(t.r,4.37)&&near(t.a,2.85)&&near(t.c,3.641)))
   assert(panels.some(t=>near(t.l,4.37)&&near(t.a,3.659)&&t.c>5.55))
   if(!level){
    for(const x of [.13,.35])assert(tr.some(t=>t.name==='archSign'&&
      Math.abs(t.l-x)<.05&&Math.abs(t.a-2.19)<.055&&t.d>.16))
    const [a,c]=at(.24,.211)
    assert(b.canopyLights.some(([x,z,height])=>Math.hypot(x-a,z-c)<.01&&near(height-base,2.186)))
   }
  }
  if(reading.garage){
   assert(near(garage.t+e.w*.5,1.91)&&near(garage.w,2.68)&&near(garage.y+garage.height,1.92))
   const panels=tr.filter(t=>near(t.l,.616)&&near(t.r,3.204)&&t.c-t.a>.4&&
     t.d>-.205&&t.h<-.19)
   assert(panels.length>=(level?2:8))
   assert(Math.abs(Math.min(...panels.map(t=>t.a))-garage.y)<.02)
   assert(Math.abs(Math.max(...panels.map(t=>t.c))-1.92)<.03)
   // Exclude the sloping concrete apron up to the 43 mm sill lip.
   assert(!tr.some(t=>['siding','homeBrick','plaster','housePane'].includes(t.name)&&
     t.r>.62&&t.l<3.20&&t.a<1.89&&t.c>garage.y+.055&&t.h>-.185&&t.d<.18))
  }
 }
}
console.log(checks.length,'registered entrances, landing heights and shutters at both walking levels')
