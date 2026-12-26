// Locate provisional house shutters on synthetic drives and an independent comparison
// population with registered approaches or aligned vehicle lanes.
import {readFileSync,existsSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {frontage,dwelling} from '../../src/auckland/architecture-front.js'
import {frontagePlan,vehicleAccess} from '../../src/auckland/streetscape-access.js'
import {crossingObservation} from '../../src/auckland/streetscape-vehicle-survey.js'
import {footStation} from '../../src/auckland/streetscape-foot-gates.js'
import {measuredSides,sampledTones} from '../../src/auckland/architecture-street-cladding.js'
import {hasEntry} from '../../src/auckland/architecture-entrances.js'
import {landmark} from '../../src/auckland/architecture-landmarks.js'
import {appearanceFor} from '../../src/auckland/architecture-appearance.js'
import {surveyFacets} from '../../src/auckland/architecture-roof-survey-data.js'
import {registeredFront} from '../../src/auckland/architecture-survey-plan.js'
import {nativeRoofs} from '../../src/auckland/architecture-native.js'
import sides from '../../src/auckland/architecture-garage-data.js'
import bays from '../../src/auckland/architecture-driveway-data.js'
import entries from '../../src/auckland/architecture-entry-bays.js'
import aprons from '../../src/auckland/architecture-lane-apron-data.js'
import corrections from '../../src/auckland/architecture-garden-data.js'
import {gardenStamp} from '../../src/auckland/architecture-garden-entry.js'
import {directApron} from '../../src/auckland/architecture-garage-grade.js'
import {laneLinks} from '../../src/auckland/architecture-lane-aprons.js'
import {tierRecord} from '../../src/auckland/architecture-tier-plan.js'
import {setbackRecord} from '../../src/auckland/architecture-setback-plan.js'
import {bandSurvey} from '../../src/auckland/architecture-band-plan.js'
import {bridgeClearances} from '../../src/auckland/archive.js'
import {corners} from '../../src/auckland/roofs.js'
import {entranceModel} from '../../src/auckland/architecture-entry-facets.js'
import widths from '../../src/auckland/architecture-width-data.js'
import projections from '../../src/auckland/architecture-projected-data.js'
import {driveSurvey} from '../../src/auckland/streetscape-multiple-drive-data.js'
import {schoolBuilding} from '../../src/auckland/architecture-schools.js'
import doors from '../../src/auckland/architecture-yard-doors.js'
import storage from '../../src/auckland/architecture-storage-data.js'
import {garageLinks} from '../../src/auckland/architecture-turnout-data.js'
import {serviceRole} from '../../src/auckland/architecture-service-plan.js'
import planted from '../../src/auckland/architecture-planted-drives.js'

planted.clear()
const [outlines]=process.argv.slice(2)
const omit=new Set()
for(const name of ['bad','empty']){
  for(const [,[id]] of JSON.parse(readFileSync(outlines+'/'+name+'.json')))omit.add(id)
}
const {world,get,keys}=district()
const stats={},count=k=>stats[k]=(stats[k]||0)+1

function candidate(b,m){
  const {id,r,s,x,z}=m
  if(id<=0||r[6]!==1||!dwelling(r)||r[9]||r[10]?.length||r[11]?.length||omit.has(id)||
    bridgeClearances.has(id)||Math.min(x-s.x,z-s.z,s.x+1200-x,s.z+1200-z)<53)return
  count('home')
  const f=frontage(b,m)
  if(!f?.garage||!f.door||f.units||f.service||f.shutters||f.wing||f.court||f.slab)return
  count('garage')
  const {front:e,garage:g,door:leaf}=f
  if(g.nx!==e.nx||g.nz!==e.nz||Math.hypot(g.x-e.cx-g.t*e.nz,g.z-e.cz+g.t*e.nx)>.001)return
  const edge=[g.x,g.z,g.nx,g.nz,g.w]
  const lane=[1.42,3.41].every(h=>world.roadAt(g.x+g.nx*h,g.z+g.nz*h,.82,
    a=>a.k===21&&Math.abs(a.tx*g.nx+a.tz*g.nz)>.68,true))
  const signed=bays.has(id)||entries.has(id)||aprons.has(id)||widths.has(id)||projections.has(id)
  if(lane||signed){
    count('control')
    return {id,edge,floor:r[2],control:signed?'signed':'lane'}
  }
  const road=f.near?.road
  if(!road||!road.name||road.k<4||road.k>9||road.flags&6||road.speed>65||
    !g.inferred||g.observed||leaf.observed||f.approach||f.gardenFront||f.pavilion||f.cottage||
    r[3]<23||r[3]>89||![1,2].includes(r[7])||sides.has(id)||corrections.has(id)||hasEntry(m)||
    measuredSides(m)||sampledTones(m)||registeredFront(r)||surveyFacets[id]||nativeRoofs[id]||
    appearanceFor(id)||landmark(x,z,id)||bandSurvey(r)||driveSurvey(m)||doors.has(id)||
    storage.has(id)||garageLinks.has(id)||serviceRole(id)||schoolBuilding(m,world))return
  const outline=corners(r[1],s)
  if(tierRecord(m,outline)||setbackRecord(m,outline)||![0,14,16].includes(world.zone(x,z)))return
  const q=frontagePlan(b,m)
  if(!q||q.f!==f||!q.drive||q.yard||q.shared||q.terraces||q.unit||q.observed||q.lane||
    q.foot?.observed||q.foot?.joined||q.lot?.guide?.apron||q.lot?.guide?.trace||
    crossingObservation(q)||footStation(q)!=null)return
  const p=q.drive
  if(p.side||p.joined||p.observed||p.pad||p.landing||p.slot||p.maskOnly||
    Math.hypot(g.x-p.ax,g.z-p.az)>.04||q.road.id!==road.id)return
  count('straight')
  const dx=p.bx-p.ax,dz=p.bz-p.az
  const length=Math.hypot(dx,dz)
  if(length<5.5||length>24||(dx*g.nx+dz*g.nz)/length<.9||
    laneLinks(b,m)||directApron(world,m,g,road)||
    world.roadAt(e.cx+2.4*e.nx,e.cz+2.4*e.nz,6,r=>r.k===21)||
    world.roadAt(g.x+g.nx*2.72,g.z+g.nz*2.72,5.31,vehicleAccess)||
    world.roadAt(g.x+g.nx*2.15,g.z+g.nz*2.15,2.37,a=>a.k>=3&&a.k<=9&&!(a.flags&6)))return
  for(let t=2;t<length-1;t+=1)if(world.roadAt(p.ax+t*dx/length,p.az+t*dz/length,p.half+.8,vehicleAccess,true))return
  count('approach')
  return {id,edge,floor:r[2],stamp:gardenStamp(entranceModel(m),f),street:road.name,
    drive:[p.bx,p.bz,p.half,q.rim,q.depth],upper:r[7]===2,walk:!!q.foot,
    hint:q.lot?.guide?.frontHint>>>8}
}

for(const key of keys.sort()){
  if(key==='-7_-7'||!existsSync('Auckland-data/detail/'+key+'.js'))continue
  const s=get(key)
  world.tiles.clear()
  world.tiles.set(key,s)
  const b=new District(world,s.x,s.z,1200,0,1)
  const rows=[]
  for(const m of world.houses(b.cx,b.cz,600)){
    const row=candidate(b,m)
    if(row)rows.push(row)
  }
  if(rows.length)console.log(JSON.stringify([key,rows]))
}
console.error(stats)
