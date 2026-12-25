// Audit the inferred roller doors of small, rectangular outbuildings.
import {readFileSync,existsSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {frontage,dwelling,addresses} from '../../src/auckland/architecture-front.js'
import {frontagePlan,vehicleAccess} from '../../src/auckland/streetscape-access.js'
import {structureStamp,laneStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {directApron} from '../../src/auckland/architecture-garage-grade.js'
import {crossingObservation} from '../../src/auckland/streetscape-vehicle-survey.js'
import {schoolBuilding} from '../../src/auckland/architecture-schools.js'
import {commercialUse} from '../../src/auckland/architecture-retail-use.js'
import {publicShell} from '../../src/auckland/architecture-public-data.js'
import {serviceRole} from '../../src/auckland/architecture-service-plan.js'
import {hasEntry} from '../../src/auckland/architecture-entrances.js'
import {garageRow} from '../../src/auckland/architecture-garage-rows.js'
import {entryPositions} from '../../src/auckland/architecture-threshold.js'
import {trunkInPath} from '../../src/auckland/vegetation-measured.js'
import {edges,corners} from '../../src/auckland/roofs.js'
import sides from '../../src/auckland/architecture-garage-data.js'
import bays from '../../src/auckland/architecture-driveway-data.js'
import entries from '../../src/auckland/architecture-entry-bays.js'
import aprons from '../../src/auckland/architecture-lane-apron-data.js'
import doors from '../../src/auckland/architecture-yard-doors.js'
import storage from '../../src/auckland/architecture-storage-data.js'
import {garageLinks} from '../../src/auckland/architecture-turnout-data.js'
import {measuredSides} from '../../src/auckland/architecture-street-cladding.js'
import {landmark} from '../../src/auckland/architecture-landmarks.js'
import {appearanceFor} from '../../src/auckland/architecture-appearance.js'
import {registeredFront} from '../../src/auckland/architecture-survey-plan.js'
import {bandSurvey} from '../../src/auckland/architecture-band-plan.js'

// The storage pass follows the original survey and keeps its openings.
const detached=process.argv.includes('--storage')
storage.clear()
if(!detached)doors.clear()
const [root,stride]=process.argv.slice(2)
const omit=new Set()
for(const name of ['bad','empty']){
  for(const [,[id]] of JSON.parse(readFileSync(root+'/'+name+'.json')))omit.add(id)
}
const {world,get,keys}=district()
const stats={},count=k=>stats[k]=(stats[k]||0)+1
function opening(e){
  const {cx:x,cz:z,nx,nz,w}=e
  return {x,z,nx,nz,w:Math.min(4.9,w-.45),t:0}
}
const measure=g=>g&&[g.x,g.z,g.t,g.w,g.y]
function lane(g){
  if(!g)return null
  const {x,z,nx,nz}=g
  const near=world.roadAt(x+nx*1.73,z+nz*1.73,4.93,vehicleAccess,true)
  if(!near)return null
  const p=near.road
  return [p.id,laneStamp(p.r),p.k,p.half,near.x,near.z,near.d,(near.x-x)*nx+(near.z-z)*nz,p.tx,p.tz]
}

function proposal(b,m){
  const {r,id,x,z,s}=m
  if(r[6]!==9||id<=0||r[7]!==1||r[9]||r[1].length!==8||r[3]<19||r[3]>37||r[4]>52||
    omit.has(id)||r[10]?.length||r[11]?.length||r[13]?.length||serviceRole(id)||garageRow(r)||
    sides.has(id)||bays.has(id)||entries.has(id)||aprons.has(id)||hasEntry(m)||publicShell(r)||
    commercialUse(r)||Math.min(x-s.x,z-s.z,s.x+1200-x,s.z+1200-z)<54)return
  if(detached&&(doors.has(id)||garageLinks.has(id)||measuredSides(m)||appearanceFor(id)||landmark(x,z,id)||
    registeredFront(r)||bandSurvey(r)||![0,14,16].includes(world.zone(x,z))))return
  count('rectangle')
  const lines=edges(corners(r[1],s))
  if(lines.length!==4)return
  const widths=lines.map(e=>e.w),span=Math.max(...widths),depth=Math.min(...widths)
  if(span>(detached?9.84:8.85)||depth>(detached?4.11:4.03)||depth<1.62||span<2.76)return
  for(const [k,e]of lines.entries()){
    const c=lines[(k+1)%4]
    if(Math.abs(c.nx*e.nx+c.nz*e.nz)>.114||Math.abs(e.w-lines[(k+2)%4].w)>.31)return
  }
  const compact=span<4.38||depth<2.65
  if(schoolBuilding(m,world))return
  for(const a of addresses(world,x,z,9)){
    if(a.x>m.a-.86&&a.x<m.c+.86&&a.z>m.b-.86&&a.z<m.d+.86)return
  }
  let home,closest=20.82
  for(const a of world.houses(x,z,21)){
    if(!dwelling(a.r)||a.r[6]!==1||a.r[9]||a.r[7]>3)continue
    const d=Math.hypot(x-a.x,z-a.z)
    if(d<closest){closest=d;home=a.id}
  }
  if(!home)return
  count('domestic')
  const f=frontage(b,m,lines)
  if(!f?.garage||f.period!=='shed'||f.wing||f.shutters||f.door||f.service||f.court||f.approach)return
  const g=f.garage,e=f.front,front=lines.indexOf(e)
  if(front<0||!compact&&e.w<span-.34)return
  const q=frontagePlan(b,m)
  if(q&&(q.foot||q.unit||q.shared||q.lane||q.observed||q.drive?.joined||q.drive?.observed||q.drive?.pad||
    q.lot?.guide?.apron||q.lot?.guide?.trace||crossingObservation(q)))return
  if(!q&&f.near&&directApron(world,m,g,f.near.road))return
  const oldLane=lane(g),p=q?.drive
  if(detached&&(p||oldLane||f.near&&directApron(world,m,g,f.near.road)))return
  const door=entryPositions(world,m,lines,e,null,null,'shed',null).service
  const alternatives=[],unfit=[]
  for(const [k,a] of lines.entries()){
    if(k===front||a.w<(detached?2.41:2.78)||a.w>(detached?4.11:4.07)||span<(detached?3.88:4.31)||a.w>span-.36)continue
    const fit=entryPositions(world,m,lines,a,null,opening(a),'shed',null)
    const bay=fit.garage
    if(!bay||bay.w<2.28||Math.abs(bay.t)>.35)continue
    const {x:u,z:v,nx,nz}=bay
    if(trunkInPath(u+.34*nx,v+.34*nz,u+nx*3.77,v+nz*3.77,1.2,world))continue
    if([1.04,2.1,3.12,3.85].some(h=>world.blocked(u+nx*h,v+nz*h,1.07,p=>p.id!==id)))continue
    alternatives.push([k,measure(bay),lane(bay)])
  }
  if(!door&&!alternatives.length)return
  if(detached){
    // A blocked or sloping short wall can still have evidence of a drive.
    // Sample both ends to veto an ambiguous choice of service opening.
    for(const [k,a]of lines.entries()){
      if(k===front||Math.abs(a.nx*e.nx+a.nz*e.nz)>.15||alternatives.some(p=>p[0]===k))continue
      const end=opening(a)
      alternatives.push([k,measure(end),lane(end)])
      unfit.push(k)
    }
  }
  const role=compact?'compact':'side'
  count(role)
  if(oldLane)count(role+'Lane')
  if(p)count(role+'Drive')
  if(alternatives.length)count('ends')
  if(alternatives.some(v=>v[2]))count('endsLane')
  return {id,home,unfit:detached?unfit:undefined,zone:world.zone(x,z),stamp:structureStamp(r),shape:r.slice(1,9),depth,span,compact,
    front,wall:lines.map(({cx,cz,nx,nz,w})=>[cx,cz,nx,nz,w]),garage:measure(g),door:measure(door),
    way:f.near&&[f.near.road.id,laneStamp(f.near.road.r),f.near.d,f.near.road.k],oldLane,
    drive:p&&[p.ax,p.az,p.bx,p.bz,p.half],alternatives}
}
for(const key of keys.sort().filter((k,i)=>!(i%(Number(stride)||1)))){
  if(key==='-7_-7'||!existsSync('Auckland-data/detail/'+key+'.js'))continue
  const s=get(key)
  world.tiles.clear()
  world.tiles.set(key,s)
  const b=new District(world,s.x,s.z,1200,0,1),rows=[]
  for(const m of world.houses(s.x+600,s.z+600,600)){
    const row=proposal(b,m)
    if(row)rows.push(row)
  }
  if(rows.length)process.stdout.write(JSON.stringify([key,rows],(k,v)=>typeof v==='number'?Math.round(v*1000)/1000:v)+'\n')
  count('sheet')
  if(stats.sheet%200===0)console.error(stats)
}
console.error(stats)
