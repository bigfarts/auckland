// Compare two *inferred* sides of an existing garage. The doorway,
// threshold, parking strip and kerb cut all come from the live planners.
import {readFileSync,existsSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {frontage,dwelling} from '../../src/auckland/architecture-front.js'
import {frontagePlan,vehicleAccess} from '../../src/auckland/streetscape-access.js'
import {crossingObservation} from '../../src/auckland/streetscape-vehicle-survey.js'
import {footStation} from '../../src/auckland/streetscape-foot-gates.js'
import {structureStamp,laneStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {measuredSides} from '../../src/auckland/architecture-street-cladding.js'
import {hasEntry} from '../../src/auckland/architecture-entrances.js'
import {landmark} from '../../src/auckland/architecture-landmarks.js'
import {appearanceFor} from '../../src/auckland/architecture-appearance.js'
import {trunkInPath} from '../../src/auckland/vegetation-measured.js'
import {surveyFacets} from '../../src/auckland/architecture-roof-survey-data.js'
import {registeredFront} from '../../src/auckland/architecture-survey-plan.js'
import {nativeRoofs} from '../../src/auckland/architecture-native.js'
import sides from '../../src/auckland/architecture-garage-data.js'
import bays from '../../src/auckland/architecture-driveway-data.js'
import entries from '../../src/auckland/architecture-entry-bays.js'
import aprons from '../../src/auckland/architecture-lane-apron-data.js'
import corrections from '../../src/auckland/architecture-garden-data.js'

corrections.clear()
const [root,stride]=process.argv.slice(2)
const omit=new Set()
for(const name of ['bad','empty']){
  for(const [,[id]] of JSON.parse(readFileSync(root+'/'+name+'.json')))omit.add(id)
}
const stats={},count=k=>stats[k]=(stats[k]||0)+1
const {world,get,keys}=district()
function possible(m,b){
 const {id,r,s,x,z}=m
 if(id<=0||r[6]!==1||![1,2].includes(r[7])||r[9]||r[3]<25||r[3]>86||r[11]?.length||
   !dwelling(r)||omit.has(id)||sides.has(id)||bays.has(id)||entries.has(id)||aprons.has(id)||hasEntry(m)||
   Math.min(x-s.x,z-s.z,s.x+1200-x,s.z+1200-z)<53)return
 count('home'+r[7])
 const f=frontage(b,m)
 if(!f?.garage||!f.door||!f.near||f.cottage||f.pavilion||f.units||f.service||f.shutters||f.wing||f.court)return
 count('garage'+r[7])
 const e=f.front
 if(world.roadAt(e.cx+2.4*e.nx,e.cz+2.4*e.nz,6,a=>a.k===21))return
 if(registeredFront(r)||surveyFacets[id]||nativeRoofs[id]||measuredSides(m)||appearanceFor(id)||landmark(x,z,id))return
 const q=frontagePlan(b,m)
 if(!ordinary(q,.445)||q.f!==f)return
 const g=f.garage,d=f.door
 const paired=e.w>=6.45&&e.w<=16.83&&Math.abs(g.t)>=1.75&&ordinary(q)
 if(paired)count('front'+r[7])
 // When a second bay cannot fit, assess only the existing strip and
 // require a direct independent pedestrian path and a clear kerb.
 const single=Math.hypot(g.x-q.drive.ax,g.z-q.drive.az)<=.041&&
   Math.abs(q.drive.t-q.foot.t)>=q.drive.half+.55&&!(q.lot?.guide?.frontHint>>>8)&&
   clear(m,q.foot)&&clear(m,q.drive)
 if(!paired&&!single)return
 return {id,paired,single,stamp:structureStamp(r),road:q.road.id,lane:laneStamp(q.road.r),r:r.slice(2,9),wall:[e.cx,e.cz,e.nx,e.nz,e.w],
   prior:[g.t,g.w,d.t],before:entry(q),period:f.period,lot:!!q.lot}
}
function ordinary(q,skew=.237){
 if(!q||q.shared||q.terraces||q.unit||q.observed||q.lane||q.f.court||q.f.units||q.f.service||q.f.shutters||q.f.wing)return
 const {road,drive:p,foot:f,depth,rim,lot}=q
 if(road.k<5||road.k>9||!(road.flags&128)||road.speed>60||!road.name||depth-rim<3.26||depth>22.2||
   !p||p.side||p.joined||p.observed||p.pad||p.landing||!f||f.joined||f.observed||
   lot?.guide?.apron||lot?.guide?.trace||crossingObservation(q)||footStation(q)!=null)return
 if(Math.abs(q.f.front.nx*q.tx+q.f.front.nz*q.tz)>skew)return
 return true
}
function entry(q){
 const {garage:g,door:d}=q.f
 const path=p=>[p.ax,p.az,p.bx,p.bz,p.half,p.t]
 return [[g.x,g.z,g.t,g.y],[d.x,d.z,d.t,d.y],path(q.drive),path(q.foot),q.rim,q.depth]
}
function test(m,b,item){
 const q=frontagePlan(b,m)
 if(!ordinary(q)||!q.f.door||!q.f.garage||q.road.id!==item.road)return
 const {garage:g,door:d,front:e}=q.f
 const [t,w]=item.prior
 if(g.w!==w||g.t*t>=0||Math.abs(g.t+t)>.74||Math.abs(g.t-t)<3.7||
   Math.hypot(item.wall[0]-e.cx,item.wall[1]-e.cz)>.01||
   Math.hypot(g.x-q.drive.ax,g.z-q.drive.az)>.041||Math.abs(q.drive.t-q.foot.t)<q.drive.half+.55)return
 count('pair')
 if(!clear(m,q.drive)||!clear(m,q.foot))return
 count('clear'+m.r[7])
 item.after=entry(q)
 return true
}
function clear(m,p){
   const {ax,az,bx,bz,half}=p
   if(trunkInPath(ax,az,bx,bz,half+.035,world))return
   const len=Math.hypot(ax-bx,az-bz),n=Math.ceil(len/.73)
   const bottom=world.terrain(ax,az),rise=world.terrain(bx,bz)-bottom
   if(Math.abs(rise)>len*(p.drive?.214:.259))return
   for(let k=1;k<=n;k++){
      const u=k/n,x=ax+(bx-ax)*u,z=az+(bz-az)*u
      if(world.blocked(x,z,half+.05,p=>p.id!==m.id)||
         Math.abs(world.terrain(x,z)-bottom-rise*u)>.375||
         world.roadAt(x,z,half+.3,vehicleAccess,true))return
   }
   return true
}
for(const key of keys.sort().filter((k,i)=>!(i%(Number(stride)||1)))){
 if(key==='-7_-7'||!existsSync('Auckland-data/detail/'+key+'.js'))continue
 const s=get(key)
 world.tiles.clear()
 world.tiles.set(key,s)
 let b=new District(world,s.x,s.z,1200,0,1)
 const proposed=new Map()
 const each=()=>world.houses(s.x+600,s.z+600,600)
 for(const m of each()){
   const item=possible(m,b)
   if(item)proposed.set(m.id,item)
 }
 if(!proposed.size)continue
 for(const [id,item]of proposed)if(item.paired)sides.set(id,-Math.sign(item.prior[0])*item.stamp)
 const trial={...s,houses:undefined,houseMasks:undefined,lots:undefined}
 world.tiles.set(key,trial)
 b=new District(world,s.x,s.z,1200,0,1)
 const rows=[]
 for(const m of each()){
   const item=proposed.get(m.id)
   if(!item)continue
   if(item.paired&&test(m,b,item))rows.push(item)
   else if(item.single){count('single'+m.r[7]);rows.push(item)}
 }
 for(const [id]of proposed)sides.delete(id)
 if(rows.length)process.stdout.write(JSON.stringify([key,rows],(k,v)=>typeof v==='number'?Math.round(v*1000)/1000:v)+'\n')
 count('sheet')
 if(stats.sheet%100===0)console.error(stats)
}
console.error(stats)
