// Replay the application with all proposed branches at once. Re-run
// after any rejected neighbour so that the final walk reflects exactly
// the set of paths that will be registered.
import {readFileSync,writeFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {frontage} from '../../src/auckland/architecture-front.js'
import {frontagePlan} from '../../src/auckland/streetscape-access.js'
import {stepPlan} from '../../src/auckland/architecture-steps.js'
import {nearSegment} from '../../src/auckland/world.js'
import {corners,edges} from '../../src/auckland/roofs.js'
import {clearSpans} from '../../src/auckland/architecture-balcony-survey.js'
import {dripRecord} from '../../src/auckland/architecture-dripline.js'
import {laneEntryStamp} from '../../src/auckland/architecture-lane-entries.js'
import entries from '../../src/auckland/architecture-lane-entry-data.js'
import {walking} from './inner-step-walk.mjs'

const [src,table,log,fixture]=process.argv.slice(2)
const rows=readFileSync(src,'utf8').trim().split('\n').map(s=>JSON.parse(s))
entries.clear()
const stats={},count=k=>{stats[k]=(stats[k]||0)+1}
function load({area,world},{id,a:{x,z}}){
  area(x,z,225)
  const b=new District(world,x-18,z-18,36,0,1)
  const m=[...world.houses(x,z,1,true)].find(h=>h.id===id)
  const lines=edges(corners(m.r[1],m.s)),f=frontage(b,m,lines)
  return {b,m,lines,f}
}
const candidates=new Map()
{
  const api=district()
  for(const q of rows){
    const {b,m,lines,f}=load(api,q)
    if(!f.door||f.door.observed||f.front!==lines[q.old]||!!q.g!==!!f.garage||
      f.garage&&!f.garage.inferred||frontagePlan(b,m)?.paths?.length){count('prior');continue}
    if(clearSpans(m)||dripRecord(m)){count('protected');continue}
    const {way,chord,face,t}=q.test
    const {r}=m.s
    const stamp=laneEntryStamp(m,f,r.find(a=>a[0]===way),r.find(a=>a[0]===chord))
    if(stamp==null){count('inactive');continue}
    candidates.set(q.id,[stamp,way,chord,q.old,face,Math.round(t*100),...(q.widths||[])])
  }
}
for(const [id,r]of candidates)entries.set(id,r)
let api,world,walk
function route(m,f,q){
  // Walk from the doorstep to the projected centre on this exact
  // segment, then through each turn to the public street.
  const lane=f.near,{road:r}=lane
  const direction=q.seen.find(a=>a.id===q.test.way).prior[1]
  const line=r.r[7],path=[]
  for(let i=0;i<line.length;i+=2)path.push([line[i]*.05+m.s.x,line[i+1]*.05+m.s.z])
  if(!direction)path.reverse()
  const {nx,nz,x,z}=f.door
  const d=lane.d/Math.abs(nx*r.tz-nz*r.tx)
  const target=[x+d*nx,z+d*nz]
  for(let i=1;i<path.length;i++){
    if(nearSegment(...target,...path[i-1],...path[i])>.015**2)continue
    const spine=[[x,z],target,...path.slice(0,i).reverse()]
    const pieces=[]
    let length=0
    for(let k=1;k<spine.length;k++){
      const [a,b]=spine[k-1],dx=spine[k][0]-a,dz=spine[k][1]-b
      const len=Math.hypot(dx,dz)
      if(len<.0001)continue
      pieces.push({a,b,dx:dx/len,dz:dz/len,h:length})
      length+=len
    }
    pieces.reverse()
    const point=(_,u)=>{
      const {a,b,dx,dz,h}=pieces.find(t=>t.h<=u)
      return [a+(u-h)*dx,b+(u-h)*dz]
    }
    return {length,point}
  }
}
function check(q){
  const {b,m,f}=load(api,q)
  if(!f.laneWalk)return 'inactive'
  if(q.widths&&!f.laneWalk.slab)return 'shoulder'
  if(f.garage||f.door.observed||f.number!==q.a.number||f.street!==q.a.street)return 'door'
  const plan=frontagePlan(b,m)
  if(!plan?.foot||plan.paths.length!==1||!plan.lane||
    ['ax','az','bx','bz','half'].some(k=>plan.foot[k]!==f.laneWalk[k]))return 'link'
  const steps=stepPlan(world,m,f)
  if(!steps||steps.turn||steps.flush||steps.room<2.18||steps.l>steps.x-.52||steps.r<steps.x+.52)return 'stair'
  const toe=steps.depth+steps.run*steps.count
  if(plan.depth-toe<.214||Math.abs(steps.rise)>.201)return 'grade'
  for(const k of [-.53,.53]){
    const {door:{x:X,z:Z,nx,nz}}=f
    const bx=X+nx*(plan.depth+.18),bz=Z+nz*(plan.depth+.18)
    const x=bx+k*f.door.nz,z=bz-k*f.door.nx
    if(!world.roadAt(x,z,.01,r=>r.id===q.test.way))return 'edge'
  }
  for(const [x,z] of f.laneWalk.slab?.slice(0,2)||[]){
    if(!world.roadAt(x,z,.01,r=>r.id===q.test.way))return 'corner'
  }
  const path=route(m,f,q)
  if(!path||path.length<10)return 'route'
  const result=walk(path.point,path.length)
  if(result.blocked)return 'blocked'
  if(result.worst>.208)return 'rise'
  q.verification=[result.probes,result.worst]
}
const failures=[]
let kept=rows.filter(q=>candidates.has(q.id))
while(kept.length){
  const next=[]
  let n=0
  for(const q of kept){
    // Limit caches retained by the district loader between probes.
    if(n++%12===0){
      api=district()
      world=api.world
      walk=walking(world)
    }
    const issue=check(q)
    if(issue){
      count(issue)
      failures.push([q.id,issue])
    }else next.push(q)
  }
  if(next.length===kept.length)break
  kept=next
  for(const [id] of failures)entries.delete(id)
}
const pages=new Map()
for(const {key,id} of kept){
  if(!pages.has(key))pages.set(key,[])
  pages.get(key).push(id)
}
const data=[...pages].map(([k,ids])=>'  '+JSON.stringify(k)+':'+JSON.stringify(ids))
writeFileSync(fixture,'{\n'+data.join(',\n')+'\n}\n')

const code=kept.map(q=>'  '+JSON.stringify([q.id,entries.get(q.id)]))
writeFileSync(table,'// Shared driveway approaches at registered homes. See scripts/auckland/lane-entries.md.\n'+
  '// Optional final values are the left and right paving widths in cm, zero retains the walk edge.\n'+
  '// House ID, previous context, driveway, civic street, prior edge, inferred edge, offset in cm.\n'+
  'export default new Map([\n'+code.join(',\n')+'\n])\n')
writeFileSync(log,kept.map(q=>JSON.stringify(q)).join('\n')+'\n')
console.error(stats,failures)
const sum=f=>kept.reduce((a,q)=>a+f(q),0)
console.error({
  doors:kept.length,expanded:sum(q=>q.widths?1:0),pages:pages.size,shutters:sum(q=>q.g?1:0),
  fences:sum(q=>q.old!==q.test.face&&q.oldRays[1]?.[0]==='fence'?1:0),
  same:sum(q=>q.old===q.test.face?1:0),
  probes:sum(q=>q.verification[0]),peak:Math.max(...kept.map(q=>q.verification[1])),
  height:[0,1,2,3].map(i=>sum(q=>q.test.heldh[i])),
  paving:[0,1,2].map(i=>sum(q=>q.test.heldp[i]))
})
