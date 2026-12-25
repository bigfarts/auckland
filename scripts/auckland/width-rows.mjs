// Existing integral garages, signed controls and the active approach geometry.
import {readFileSync,existsSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {frontage,dwelling} from '../../src/auckland/architecture-front.js'
import {frontagePlan,vehicleAccess} from '../../src/auckland/streetscape-access.js'
import {crossingObservation} from '../../src/auckland/streetscape-vehicle-survey.js'
import {footStation} from '../../src/auckland/streetscape-foot-gates.js'
import {measuredSides} from '../../src/auckland/architecture-street-cladding.js'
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

import {commercialUse} from '../../src/auckland/architecture-retail-use.js'
import {serviceRole} from '../../src/auckland/architecture-service-plan.js'
import {schoolBuilding} from '../../src/auckland/architecture-schools.js'
import {garageRow} from '../../src/auckland/architecture-garage-rows.js'
import {publicShell} from '../../src/auckland/architecture-public-data.js'
import doors from '../../src/auckland/architecture-yard-doors.js'
import storage from '../../src/auckland/architecture-storage-data.js'
import {garageLinks} from '../../src/auckland/architecture-turnout-data.js'
import {gardenStamp} from '../../src/auckland/architecture-garden-entry.js'
import {laneLinks} from '../../src/auckland/architecture-lane-aprons.js'
import {tierRecord} from '../../src/auckland/architecture-tier-plan.js'
import {setbackRecord} from '../../src/auckland/architecture-setback-plan.js'
import {bandSurvey} from '../../src/auckland/architecture-band-plan.js'
import {bridgeClearances} from '../../src/auckland/archive.js'
import {corners} from '../../src/auckland/roofs.js'
import unserved from '../../src/auckland/architecture-unserved-data.js'
import widths from '../../src/auckland/architecture-width-data.js'

widths.clear()
const [root,stride]=process.argv.slice(2)
const omit=new Set()
for(const name of ['bad','empty']){
  for(const [,[id]] of JSON.parse(readFileSync(root+'/'+name+'.json')))omit.add(id)
}
const stats={},count=k=>stats[k]=(stats[k]||0)+1

const {world,get,keys}=district()
function detached(m,b){
 const {id,r,s,x,z}=m
 if(r[6]!==9||id<=0||r[9]||r[10]?.length||r[11]?.length||omit.has(id)||
    r[7]!==1||r[3]<21||r[3]>40||r[4]>61||
    Math.min(m.a-s.x,m.b-s.z,s.x+1200-m.c,s.z+1200-m.d)<54)return
 if(doors.has(id)||storage.has(id)||serviceRole(id)||garageRow(r)||commercialUse(r)||publicShell(r)||
    garageLinks.has(id)||aprons.has(id)||bays.has(id)||entries.has(id)||sides.has(id)||
    registeredFront(r)||hasEntry(m)||measuredSides(m)||appearanceFor(id)||landmark(x,z,id)||
    bridgeClearances.has(id)||schoolBuilding(m,world)||![0,14,16].includes(world.zone(x,z)))return
 if(![...world.houses(x,z,24)].some(a=>a.r[6]===1&&dwelling(a.r)&&!a.r[9]))return
 count('outbuilding')
 const f=frontage(b,m)
 if(!f?.garage||f.period!=='shed'||f.wing||f.shutters||f.door||f.service||f.court||f.approach)return
 const g=f.garage,e=f.front
 count('shutter')
 const lane=world.roadAt(g.x+g.nx*2,g.z+g.nz*2,4,vehicleAccess,true)
 const q=frontagePlan(b,m)
 if(q&&(q.foot||q.unit||q.shared||q.lane||q.observed||q.drive?.joined||q.drive?.observed||q.drive?.pad||
    q.lot?.guide?.apron||q.lot?.guide?.trace||crossingObservation(q)))return
 if(g.w<2.82||lane&&lane.d>.94)return
 const p=q?.drive
 if(p&&(p.side||p.joined||p.pad||p.landing||p.fullPaving))return
 count(g.w>4.24?'broad':'ordinary')
 // Do not create or retire a drive, or change the end of a mapped one.
 if(!p||lane)return
 count('drive')
 return {id,levels:r[7],ring:r[1],face:[g.x-s.x,g.z-s.z,g.nx,g.nz,g.w,g.t,e.w],kind:9,
    drive:[p.bx-s.x,p.bz-s.z,p.half,q.rim,q.depth]}
}

const garages=process.argv.includes('--detached')
function possible(m,b){
 if(garages)return detached(m,b)
 const {id,r,s,x,z}=m
 const reference=entries.has(id)||bays.has(id)
 if(id<=0||r[6]!==1&&!reference||r[9]||r[10]?.length||r[11]?.length||
    omit.has(id)||bridgeClearances.has(id)||
    Math.min(m.a-s.x,m.b-s.z,s.x+1200-m.c,s.z+1200-m.d)<54)return
 if(!reference&&(!dwelling(r)||![1,2].includes(r[7])||r[3]<25||r[3]>86))return
 count('home')
 const f=frontage(b,m)
 if(!f)return
 const g=f.garage||f.wing?.garage
 if(!g||g.service||g.w<2.32||g.w>5.17)return
 count('shutter')
 const e=f.wing?.garage?f.wing.front:f.front
 const out={id,levels:r[7],ring:r[1],face:[g.x-s.x,g.z-s.z,g.nx,g.nz,g.w,g.t,e.w]}
 if(reference){count('reference');return {...out,control:entries.has(id)?'review':'aligned'}}
 if(!g.inferred||f.units||f.shutters||f.wing||f.court||f.slab||!f.door||
    !f.near||f.cottage||f.pavilion||f.approach||f.gardenFront||measuredSides(m)||
    sides.has(id)||aprons.has(id)||unserved.has(id)||corrections.has(id)||hasEntry(m)||
    registeredFront(r)||surveyFacets[id]||nativeRoofs[id]||appearanceFor(id)||landmark(x,z,id)||
    bandSurvey(r)||![0,14,16].includes(world.zone(x,z)))return
 const outline=corners(r[1],s)
 if(tierRecord(m,outline)||setbackRecord(m,outline))return
 const q=frontagePlan(b,m)
 if(!q||q.f!==f||q.shared||q.terraces||q.unit||q.observed||q.lane||!q.drive)return
 count('approach')
 const {drive:p,foot:d,lot,road}=q
 if(p.side||p.joined||p.observed||p.pad||p.fullPaving||p.grassCentre||p.landing||
    !d||d.joined||d.lawnStart!=null||d.entranceWalk!=null||d.gateStation!=null||d.observed||
    lot?.guide?.apron||lot?.guide?.trace||lot?.guide?.frontHint>>>8||
    crossingObservation(q)||footStation(q)!=null)return
 if(road.k<5||road.k>9||road.flags&6||!(road.flags&128)||road.speed>60||!road.name||
    Math.abs(e.nx*q.tx+e.nz*q.tz)>.355||q.depth>24||q.depth-q.rim<3.19||
    Math.hypot(p.ax-g.x,p.az-g.z)>.04||Math.abs(p.t-d.t)<p.half+.54)return
 if(laneLinks(b,m)||world.roadAt(g.x+g.nx*3,g.z+g.nz*3,5.3,vehicleAccess))return
 count(g.w>4?'broad':'single')
 return {...out,stamp:gardenStamp(m,f),door:f.door.t,
    drive:[p.bx-s.x,p.bz-s.z,p.half,q.rim,q.depth]}
}
for(const key of keys.sort().filter((k,i)=>!(i%(Number(stride)||1)))){
 if(key==='-7_-7'||!existsSync('Auckland-data/detail/'+key+'.js'))continue
 const s=get(key)
 world.tiles.clear()
 world.tiles.set(key,s)
 const b=new District(world,s.x,s.z,1200,0,1),rows=[]
 for(const m of world.houses(s.x+600,s.z+600,600)){
   const r=possible(m,b)
   if(r)rows.push(r)
 }
 if(rows.length)console.log(JSON.stringify([key,rows],(k,v)=>typeof v==='number'?Math.round(v*1000)/1000:v))
 count('pages')
 if(stats.pages%240===0)console.error(stats)
}
console.error(stats)
