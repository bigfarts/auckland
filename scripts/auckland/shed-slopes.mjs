// Audit the inferred roller doors of small, rectangular outbuildings.
import {readFileSync,existsSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {frontage,dwelling,addresses} from '../../src/auckland/architecture-front.js'
import {frontagePlan,vehicleAccess} from '../../src/auckland/streetscape-access.js'
import {within} from '../../src/auckland/world.js'
import rises from '../../src/auckland/architecture-yard-grade-data.js'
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
import {obstructed,yardStamp} from '../../src/auckland/architecture-yard-opening.js'
import {bridgeClearances} from '../../src/auckland/archive.js'
import widths from '../../src/auckland/architecture-width-data.js'
import projections from '../../src/auckland/architecture-projected-data.js'
import {laneLinks} from '../../src/auckland/architecture-lane-aprons.js'

rises.clear()
const [root,stride]=process.argv.slice(2)
const omit=new Set()
for(const name of ['bad','empty']){
  for(const [,[id]] of JSON.parse(readFileSync(root+'/'+name+'.json')))omit.add(id)
}
const {world,get,keys}=district()
const stats={},count=k=>stats[k]=(stats[k]||0)+1
const measure=g=>g&&[g.x,g.z,g.t,g.w,g.y]
function lane(g){
  const {x,z,nx,nz}=g
  const near=world.roadAt(x+nx*1.73,z+nz*1.73,4.93,vehicleAccess,true)
  if(!near)return null
  const p=near.road
  return [p.id,laneStamp(p.r),p.k,p.half,near.d,(near.x-x)*nx+(near.z-z)*nz]
}

// Test seven offsets across each opening, allowing a metre to either
// jamb. Also measure garage and drive controls on the same grid.
function grade(b,m,g){
  const {x,z,nx,nz,w,y}=g
  const offset=Math.max(0,w*.5-1)
  const profile=d=>{
    let low=Infinity,high=-Infinity
    for(let i=-3;i<=3;i++){
      const u=i*offset/3
      const drop=m.r[2]*.1+y-.105-b.ground(x+nx*d+nz*u,z+nz*d-nx*u)
      low=Math.min(low,drop)
      high=Math.max(high,drop)
    }
    return [low,high]
  }
  return [1.093,1.95,3.05,4.1].map(profile)
}

// A second building must cross the approach. Keep the neighbouring
// house's plan for the independent height and gap checks.
function neighbours(m,g){
  const {x,z,nx,nz,w}=g
  const list=[]
  for(const h of world.houses(x+2.4*nx,z+2.4*nz,4.5,true)){
    const {id,s,r}=h
    if(id===m.id||id<=0||omit.has(id)||bridgeClearances.has(id)||
      r[6]!==1||!dwelling(r)||r[11]?.length||r[10]?.length||r[3]<25||r[9])continue
    let hit=0
    for(let u=-.5*w;u<=.5*w;u+=.32)for(let d=.68;d<4.85;d+=.4)
      if(within(r[1],x+d*nx+u*nz-s.x,z+d*nz-u*nx-s.z,.1))hit++
    if(hit>=4)list.push([id,structureStamp(r),r[1]])
  }
  return list
}

function proposal(b,m){
  const {r,id,x,z,s}=m,role=serviceRole(id)
  if(r[6]!==9||id<=0||r[7]!==1||r[9]||r[1].length!==8||r[3]<21||r[3]>40||r[4]>61||
    omit.has(id)||r[10]?.length||r[11]?.length||r[13]?.length||role&&role!=='garage'||garageRow(r)||
    sides.has(id)||bays.has(id)||entries.has(id)||aprons.has(id)||hasEntry(m)||publicShell(r)||
    commercialUse(r)||Math.min(m.a-s.x,m.b-s.z,s.x+1200-m.c,s.z+1200-m.d)<54)return
  if(doors.has(id)||storage.has(id)||widths.has(id)||projections.has(id)||garageLinks.has(id)||
    measuredSides(m)||appearanceFor(id)||landmark(x,z,id)||registeredFront(r)||bandSurvey(r)||
    bridgeClearances.has(id)||schoolBuilding(m,world)||![0,14,16].includes(world.zone(x,z)))return
  const lines=edges(corners(r[1],s))
  if(lines.length!==4)return
  const w=lines.map(e=>e.w)
  if(Math.min(...w)<1.65||Math.max(...w)>9.71)return
  for(const [k,e] of lines.entries()){
    const c=lines[(k+1)%4]
    if(Math.abs(e.nx*c.nx+e.nz*c.nz)>.114||Math.abs(e.w-lines[(k+2)%4].w)>.31)return
  }
  for(const a of addresses(world,x,z,9)){
    if(a.x>m.a-.86&&a.x<m.c+.86&&a.z>m.b-.86&&a.z<m.d+.86)return
  }
  if(![...world.houses(x,z,23)].some(a=>a.r[6]===1&&!a.r[9]&&dwelling(a.r)))return
  const f=frontage(b,m,lines)
  if(!f?.garage||f.period!=='shed'||f.wing||f.shutters||f.door||f.service||f.court||f.approach)return
  const g=f.garage,e=f.front,front=lines.indexOf(e)
  if(front<0)return
  count('shutter')
  const heights=grade(b,m,g)
  const threshold=[.29,.46,.69,.88]
  const steep=heights.some(([low,high],k)=>low>threshold[k]||high< -threshold[k])
  const blocked=obstructed(world,id,g)
  if(!steep&&!blocked&&!role&&id%97!==7)return
  count('possible')
  const q=frontagePlan(b,m),oldLane=lane(g)
  if(q&&(q.foot||q.unit||q.shared||q.lane||q.observed||q.lot?.guide?.apron||
    q.lot?.guide?.trace||crossingObservation(q)))return
  const road=world.roadAt(g.x+2.15*g.nx,g.z+2.15*g.nz,2.37,r=>r.k>=3&&r.k<=9&&!(r.flags&6))
  const control=role||(oldLane||laneLinks(b,m)?'lane':
    road||f.near&&directApron(world,m,g,f.near.road)?'road':q?.drive?'drive':null)
  if(!control&&!steep&&!blocked)return
  const door=entryPositions(world,m,lines,e,null,null,'shed',null).service
  const alternatives=[]
  for(const [k,a] of lines.entries()){
    if(k===front)continue
    const end={x:a.cx,z:a.cz,nx:a.nx,nz:a.nz,t:0,w:Math.max(1.2,Math.min(4.9,a.w-.45))}
    alternatives.push([k,measure(end),lane(end)])
  }
  count(control||'eligible')
  if(!control){
    if(steep)count('steep')
    if(blocked)count('blocked')
  }
  return {id,stamp:yardStamp(m,f),shape:r.slice(1,9),control,front,
    wall:lines.map(({cx,cz,nx,nz,w})=>[cx,cz,nx,nz,w]),heights,steep,blocked,
    garage:measure(g),door:measure(door),alternatives,obstacle:neighbours(m,g)}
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
