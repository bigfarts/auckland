// Locate unserved inferred house shutters and an independent comparison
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
import blocked from '../../src/auckland/architecture-blocked-shutters.js'

// Reconstruct the initial plans even when replaying in a checkout
// which already includes the accepted openings.
blocked.clear()
const [outlines,atlas]=process.argv.slice(2)
const omit=new Set()
for(const name of ['bad','empty']){
  for(const [,[id]] of JSON.parse(readFileSync(outlines+'/'+name+'.json')))omit.add(id)
}
const {world,area}=district()
const stats={},count=k=>stats[k]=(stats[k]||0)+1
for(const [tile,a,b,w,d]of JSON.parse(readFileSync(atlas))){
 area(a+w/2,b+d/2,Math.max(w,d)/2+97)
 const frame=new District(world,a,b,Math.max(w,d),0,1)
 const batch=[]
 for(const m of world.houses(a+w*.5,b+d*.5,Math.max(w,d)*.5)){
  const {id,r,s,x,z}=m
  if(x<a||z<b||x>=a+w||z>=b+d||![1,2,9].includes(r[6]))continue
  const key=[s.i,s.j].join('_')
  if(key==='-7_-7'||r[9]||r[10]?.length||r[11]?.length||omit.has(id)||
    bridgeClearances.has(id)||!existsSync('Auckland-data/detail/'+key+'.js'))continue
  const shed=r[6]===9,kind=shed?'shed':'home'
  count(kind)
  const f=frontage(frame,m)
  if(!f?.garage||!shed&&!f.door||f.units||f.service||f.shutters||f.wing||f.court||f.slab||f.approach)continue
  count(kind+'Garage')
  const {front:e,garage:g,door:leaf}=f
  if(Math.min(g.x-a,a+w-g.x,g.z-b,b+d-g.z)<10||Math.min(g.x-s.x,s.x+1200-g.x,g.z-s.z,s.z+1200-g.z)<12)continue
  if(g.nx!==e.nx||g.nz!==e.nz||Math.hypot(g.x-e.cx-g.t*e.nz,g.z-e.cz+g.t*e.nx)>.001)continue
  const registered=bays.has(id)||entries.has(id)||sides.has(id)||aprons.has(id)||widths.has(id)||projections.has(id)||
    measuredSides(m)||hasEntry(m)||registeredFront(r)||corrections.has(id)||appearanceFor(id)||landmark(x,z,id)||bandSurvey(r)||driveSurvey(m)||
    doors.has(id)||storage.has(id)||garageLinks.has(id)||serviceRole(id)||schoolBuilding(m,world)||f.gardenFront||g.observed
  const mapped=[1.42,3.41].every(h=>world.roadAt(g.x+g.nx*h,g.z+g.nz*h,.82,
    a=>a.k===21&&Math.abs(a.tx*g.nx+a.tz*g.nz)>.68,true))
  let sample=registered||mapped?'control':''
  if(registered&&!mapped&&!bays.has(id)&&!entries.has(id)&&!aprons.has(id)&&!widths.has(id))continue
  if(!sample){
    // Leave any surveyed facade, driveway or private lane alone.
    if(id<=0||r[6]!==1||sampledTones(m)||surveyFacets[id]||nativeRoofs[id]||
      !g.inferred||!leaf||!dwelling(r)||f.pavilion||f.cottage||leaf.observed||r[3]<23||r[3]>89||
      ![1,2].includes(r[7]))continue
    const outline=corners(r[1],s)
    if(tierRecord(m,outline)||setbackRecord(m,outline)||![0,14,16].includes(world.zone(x,z)))continue
    const q=frontagePlan(frame,m)
    if(q&&(q.f!==f||q.drive||q.yard||q.shared||q.terraces||q.unit||q.observed||q.lane||
      q.foot?.observed||q.foot?.joined||q.lot?.guide?.apron||q.lot?.guide?.trace||crossingObservation(q)||footStation(q)!=null))continue
    const road=f.near?.road
    if(!road&&world.zone(x,z)!==16||road&&(road.k<4||road.k>9||road.flags&6||road.speed>65||
      directApron(world,m,g,road)))continue
    if(laneLinks(frame,m)||world.roadAt(e.cx+2.4*e.nx,e.cz+2.4*e.nz,6,r=>r.k===21)||
      world.roadAt(g.x+g.nx*2.72,g.z+g.nz*2.72,5.31,vehicleAccess)||
      world.roadAt(g.x+g.nx*2.15,g.z+g.nz*2.15,2.37,a=>a.k>=3&&a.k<=9&&!(a.flags&6)))continue
    sample=q?'walk':'empty'
  }
  count(kind+sample)
  const origin=entranceModel(m)
  batch.push({id,key,kind,sample,stamp:sample==='control'?null:gardenStamp(origin,f),
    floor:r[2],edge:[g.x,g.z,g.nx,g.nz,g.w]})
 }
 console.log(JSON.stringify([tile,batch]))
}
console.error(stats)
