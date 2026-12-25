// Restore every private walk from the live archive. Test the complete
// walking line as well as the new footprint. During regeneration, emit
// rejection IDs on stdout for the second registration pass.
import assert from 'node:assert/strict'
import {measuredWalk} from '../src/auckland/streetscape-entrance-walks.js'
import {stepPlan,stoopHeight} from '../src/auckland/architecture-steps.js'
import {gardenPath} from '../src/auckland/streetscape-garden.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {pathBounds,nearSegment} from '../src/auckland/world-math.js'
import {frontagePlan,accessPaths} from '../src/auckland/streetscape-access.js'
import {boundaryRuns,frontageFixtures} from '../src/auckland/streetscape-fronts.js'
import {vehicleAccess,sidePath} from '../src/auckland/streetscape-verge.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {finishFor} from '../src/auckland/access-surface.js'
import sheets from '../src/auckland/streetscape-entrance-data.js'
let state=district(),n=0,probes=0,flights=0,returns=0,routes=0
const filter=process.argv.includes('--filter')
const reasons={},active=[]
function test(key,id,code){
  const {world,area,get}=state
  const s=get(key),r=s.b.find(r=>r[0]===id)
  assert(r,id)
  const {x,z}=pathBounds(r[1],.1,s.x,s.z)
  area(x,z,165)
  const m=[...world.houses(x,z,21)].find(v=>v.r===r)
  if(!m)return ['no house',r[0]]
  const b=new District(world,x-23,z-23,46,0,1)
  const q=frontagePlan(b,m),p=q?.foot
  if(p?.entranceWalk!==code)return ['no match',m.id]
  if(finishFor(p).kind!==((code&4)?1:0))return ['wrong hue',m.id]
  assert.equal(measuredWalk(world,{...q,x:q.x+.66},()=>false),undefined)
  assert(!q.observed&&!p.observed&&q.path>0)
  const panel=q.paths.find(e=>e.slab)
  const target=panel||p
  const cx=(target.ax+target.bx)*.5,cz=(target.az+target.bz)*.5
  const B=new District(world,cx-16,cz-16,32,0,1)
  const fences=boundaryRuns(B,3)
  const fixtures=frontageFixtures(B,3)
  const paths=accessPaths(B,2)
  const other=paths.filter(u=>!q.paths.includes(u))
  if(!paths.includes(target))return ['absent',m.id]
  const shape=panel?.slab
  const hits=new Set()
  let maxStep=0
  const at=(x,z,label)=>{
    if(world.blocked(x,z,.088))hits.add('blocked'+label)
    if(fences.some(e=>nearSegment(x,z,e.ax,e.az,e.bx,e.bz)<.144**2))hits.add('fence'+label)
    if(other.some(e=>nearSegment(x,z,e.ax,e.az,e.bx,e.bz)<(e.half+.084)**2))hits.add('neighbour'+label)
    if(fixtures.some(e=>Math.hypot(x-e.x,z-e.z)<e.r+.062))hits.add('fixture'+label)
    if(world.roadAt(x,z,.086,r=>vehicleAccess(r)||sidePath(r)))hits.add('way'+label)
    probes++
    return groundAt(B,x,z)
  }
  gardenPath(B,q)
  if(B.gardenSteps?.length)hits.add('garden steps')
  const entry=q.entry
  const step=stepPlan(world,m,q.f)
  const route=[]
  if(entry){
    const {e,width,count,run}=step
    assert(!entry.turn)
    if(count>=3)flights++
    for(let i=0;i<=count;i++){
      const t=(i+.42)*run+.04
      const y=stoopHeight(world,m,entry.x-e.nx*t,entry.z-e.nz*t)
      if(y==null||Math.abs(y-(entry.y+i*step.rise))>.05)hits.add('stair')
    }
    if(Math.abs(entry.y-groundAt(B,entry.x+e.nx*.075,entry.z+e.nz*.075))>.34)hits.add('toe')
    route.push([entry.x,entry.z])
    if(count>=3){
      // Both steel and timber handrails finish just inside the outer
      // edge, by at most 65 mm. Keep a clear walking line at each end.
      for(const side of [-1,1]){
        const a=side*(width*.5-.065)
        const x=entry.x+e.nz*a,z=entry.z-e.nx*a
        const next=panel?[p.bx,p.bz]:[p.ax,p.az]
        if(nearSegment(x,z,entry.x,entry.z,...next)<.335**2)hits.add('rail')
      }
    }
  }else route.push([p.ax,p.az])
  if(!panel)route.push([p.ax,p.az])
  route.push([p.bx,p.bz])
  if(!panel){
    returns++
    const g=q.drive
    if(finishFor(g).strips)hits.add('wheel strips')
    const toe=q.paths.find(r=>r.entryPath===p)
    assert.equal(toe?.bx,p.ax)
    assert.equal(toe?.bz,p.az)
    assert.equal(toe?.ax,entry.x)
    assert.equal(toe?.az,entry.z)
    // Driveway shoulder, centreline, then through the actual opening.
    const vx=g.bx-g.ax,vz=g.bz-g.az
    const t=((p.bx-g.ax)*vx+(p.bz-g.az)*vz)/(vx*vx+vz*vz)
    route.push([g.ax+vx*t,g.az+vz*t],[g.bx,g.bz])
  }
  for(let i=1;i<route.length;i++){
    const [x,z]=route[i-1],[u,v]=route[i]
    const dist=Math.hypot(x-u,z-v),count=Math.ceil(dist/.18)
    if(trunkInPath(x,z,u,v,.34,world))hits.add('stem')
    for(let j=0;j<=count;j++){
      const t=j/count,a=x+(u-x)*t,c=z+(v-z)*t
      if(fences.some(e=>nearSegment(a,c,e.ax,e.az,e.bx,e.bz)<.346**2))hits.add('gate')
      if(fixtures.some(e=>Math.hypot(a-e.x,c-e.z)<e.r+.266))hits.add('post')
      if(world.blocked(a,c,.277))hits.add('route')
      routes++
    }
  }
  if(shape){
    const [[ax,az],[bx,bz],[u,v],[c,d]]=shape
    for(let i=0;i<=5;i++){
      const f=i/5
      let prev
      for(let k=0;k<=18;k++){
        const g=k/18,x=(ax+f*(bx-ax))*(1-g)+(c+f*(u-c))*g,z=(az+f*(bz-az))*(1-g)+(d+f*(v-d))*g
        const h=at(x,z,'P')
        if(prev!=null)maxStep=Math.max(maxStep,Math.abs(h-prev))
        prev=h
      }
    }
  }else{
    for(let i=1;i<=18;i++){
      const f=i/18
      for(const a of [-.337,0,.337]){
        const d=Math.hypot(p.bx-p.ax,p.bz-p.az)
        at(p.ax+(p.bx-p.ax)*f+a*(p.bz-p.az)/d,p.az+(p.bz-p.az)*f-a*(p.bx-p.ax)/d,'S')
      }
    }
    if(!q.drive||!p.joined||nearSegment(p.bx,p.bz,q.drive.ax,q.drive.az,q.drive.bx,q.drive.bz)>(q.drive.half-.228)**2)hits.add('miss')
  }
  if(hits.size||maxStep>.19)return [[...hits].join(' ')||'steep',m.id,maxStep]
  return ['',m.id,maxStep]
}
for(const [k,raw] of Object.entries(sheets)){
  const buffer=Buffer.from(raw,'base64')
  assert.equal(buffer.length%12,0)
  for(let i=0;i<buffer.length;i+=12){
    const [err,id,rise]=test(k,buffer.readIntLE(i,6),buffer.readUInt16LE(i+10))
    if(err){
      if(filter)console.log(JSON.stringify([id,err,+rise?.toFixed(3)]))
      else console.error(id,err)
      reasons[err]=(reasons[err]||0)+1
    }else active.push(id)
    if(++n%100===0){
      state=district()
    }
  }
}
console.error({n,ok:active.length,probes,routes,flights,returns,reasons})
if(!filter){
  assert(n>600)
  assert.equal(active.length,n)
  assert.equal(new Set(active).size,n)
}
