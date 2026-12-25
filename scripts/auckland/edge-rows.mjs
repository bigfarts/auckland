// Rebuild the old vehicle strip from the same worker layout used at
// walking distance. Skip conflicting parcel, access and opening surveys.
import {readFileSync,existsSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {frontage,dwelling} from '../../src/auckland/architecture-front.js'
import {frontagePlan,vehicleAccess} from '../../src/auckland/streetscape-access.js'
import {crossingObservation} from '../../src/auckland/streetscape-vehicle-survey.js'
import {footStation} from '../../src/auckland/streetscape-foot-gates.js'
import {laneStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {measuredSides} from '../../src/auckland/architecture-street-cladding.js'
import {hasEntry} from '../../src/auckland/architecture-entrances.js'
import {landmark} from '../../src/auckland/architecture-landmarks.js'
import {appearanceFor} from '../../src/auckland/architecture-appearance.js'
import closed from '../../src/auckland/architecture-closed-drives.js'
import widths from '../../src/auckland/architecture-width-data.js'
import projections from '../../src/auckland/architecture-projected-data.js'
import {surveyFacets} from '../../src/auckland/architecture-roof-survey-data.js'
import {registeredFront} from '../../src/auckland/architecture-survey-plan.js'
import {nativeRoofs} from '../../src/auckland/architecture-native.js'
import sides from '../../src/auckland/architecture-garage-data.js'
import bays from '../../src/auckland/architecture-driveway-data.js'
import entries from '../../src/auckland/architecture-entry-bays.js'
import aprons from '../../src/auckland/architecture-lane-apron-data.js'
import corrections from '../../src/auckland/architecture-garden-data.js'
import {gardenStamp} from '../../src/auckland/architecture-garden-entry.js'
import {driveSurvey} from '../../src/auckland/streetscape-multiple-drive-data.js'
import {entranceModel} from '../../src/auckland/architecture-entry-facets.js'

closed.clear()
const omit=new Set()
for(const file of ['bad','empty'])for(const [,[id]]of JSON.parse(readFileSync(process.argv[2]+'/'+file+'.json')))omit.add(id)
const stats={},count=k=>stats[k]=(stats[k]||0)+1
const {world,get,keys}=district()
let num=0
const roadOnly=r=>r.k===21
for(const key of keys.sort().filter(k=>process.argv.length<4||process.argv.slice(3).includes(k))){
 if(key==='-7_-7'||!existsSync('Auckland-data/detail/'+key+'.js'))continue
 const s=get(key)
 world.tiles.clear()
 world.tiles.set(key,s)
 const b=new District(world,s.x,s.z,1200,0,1)
 for(const m of world.houses(s.x+600,s.z+600,600)){
  const {id,r,x,z}=m
  if(id<=0||![1,2].includes(r[6])||r[9]||r[3]<21||r[3]>97||r[11]?.length||!dwelling(r)||
    sides.has(id)||bays.has(id)||entries.has(id)||aprons.has(id)||hasEntry(m)||
    corrections.has(id)||driveSurvey(m)||Math.min(x-s.x,z-s.z,s.x+1200-x,s.z+1200-z)<35)continue
  count('homes')
  if(omit.has(id)||widths.has(id)||projections.has(id))continue
  const f=frontage(b,m)
  if(!f?.garage||!f.door||!f.near||f.cottage||f.pavilion||f.slab||f.units||f.service||f.shutters||f.wing||f.court||f.approach)continue
  const e=f.front,g=f.garage,d=f.door
  const lane=world.roadAt(e.cx+2.4*e.nx,e.cz+2.4*e.nz,6,roadOnly)
  if(!!lane===!!g.inferred||g.nx!==e.nx||g.nz!==e.nz||d.observed||Math.hypot(g.x-e.cx-g.t*e.nz,g.z-e.cz+g.t*e.nx)>.001)continue
  count('garage')
  if(registeredFront(r)||surveyFacets[id]||nativeRoofs[id]||measuredSides(m)||appearanceFor(id)||landmark(x,z,id))continue
  const q=frontagePlan(b,m)
  if(!q||q.shared||q.yard||q.terraces||q.unit||q.observed||q.lane||q.f!==f)continue
  const {road,drive:p,foot,depth,rim,lot}=q
  if(road.k<5||road.k>9||!(road.flags&128)||road.speed>60||!road.name||depth-rim<2||depth>25||
    !p||p.side||p.joined||p.observed||p.pad||p.landing||p.fullPaving||foot?.observed||
    lot?.guide?.apron||lot?.guide?.trace||crossingObservation(q)||footStation(q)!=null||
    Math.abs(e.nx*q.tx+e.nz*q.tz)>.4||Math.hypot(g.x-p.ax,g.z-p.az)>.07)continue
  count('paths')
  const laneDist=(x,z)=>world.roadAt(x,z,10,vehicleAccess)?.d??10
  const near=Math.min(...[.3,1.4,2.6].map(h=>laneDist(g.x+e.nx*h,g.z+e.nz*h)))
  const centre=laneDist(q.x+q.nx*rim,q.z+q.nz*rim)
  if(near<3.25||lane?.d>5.1)continue
  const wh=q.lot?.guide
  count('matches')
  if(wh)count('guide')
  const hasEdge=wh?.profile?.hint||wh?.frontHint||wh?.height||wh?.crest||wh?.coping
  if(!hasEdge)continue
  // The doorway on some surveyed roofs deliberately retains the
  // previous facade height. Stamp the same entrance in both states.
  const a=entranceModel(m)
  count('height')
  if(centre<2.1)count('centre')
  if(!foot)count('nofoot')
  console.log(JSON.stringify({key,id,x,z,road:road.name,street:road.id,stamp:gardenStamp(a,f),
    lane:lane&&[lane.road.id,laneStamp(lane.road.r),lane.d,lane.x,lane.z],near,centre,r:r.slice(2,9),
    g:[g.x,g.z,g.nx,g.nz,g.t,g.w],d:[d.x,d.z,d.t],p:[p.ax,p.az,p.bx,p.bz,p.half,p.t],rim,depth,
    foot:foot&&[foot.ax,foot.az,foot.bx,foot.bz,foot.half],guide:wh}))
 }
 num++
}
console.error(num,stats)
