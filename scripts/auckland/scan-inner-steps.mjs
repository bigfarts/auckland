// Active house steps inside a residential lot, beyond the existing
// driveway and walk fits. This is an offline survey, not client code.
import {readFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {resetStreets} from '../../src/auckland/intersection.js'
import {frontage,dwelling} from '../../src/auckland/architecture-front.js'
import {stepPlan} from '../../src/auckland/architecture-steps.js'
import {frontagePlan,vehicleAccess,usableRoad} from '../../src/auckland/streetscape-access.js'
import {laneLinks} from '../../src/auckland/architecture-lane-aprons.js'
import {structureStamp,laneStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {measuredSides} from '../../src/auckland/architecture-street-cladding.js'
import {hasEntry} from '../../src/auckland/architecture-entrances.js'
import {registeredFront} from '../../src/auckland/architecture-survey-plan.js'
import {approachRecords} from '../../src/auckland/streetscape-observations.js'
import {smallHomePages} from '../../src/auckland/architecture-small-homes.js'
import shutters from '../../src/auckland/architecture-garage-data.js'
import bays from '../../src/auckland/architecture-driveway-data.js'
import entries from '../../src/auckland/architecture-entry-bays.js'
import aprons from '../../src/auckland/architecture-lane-apron-data.js'
import corrections from '../../src/auckland/architecture-garden-data.js'
import paving from '../../src/auckland/streetscape-side-paving.js'
import gardens from '../../src/auckland/streetscape-side-gardens.js'
import crossings from '../../src/auckland/streetscape-vehicle-data.js'
import walks from '../../src/auckland/streetscape-entrance-data.js'
import lawns from '../../src/auckland/streetscape-entrance-lawns.js'
import {innerCourts,houseCourts} from '../../src/auckland/streetscape-house-courts.js'
import {driveFinish} from '../../src/auckland/streetscape-drive-finish.js'

const links=process.argv[2]==='--links'
const {get,world}=district()
const reserved=new Set()
for(const {sites} of Object.values(smallHomePages))for(const {source} of sites)reserved.add(source[0])
for(const records of [crossings,walks,lawns])for(const page of Object.values(records)){
  for(const {id} of approachRecords(page,records===lawns))reserved.add(id)
}

const lane=r=>vehicleAccess(r)&&r.flags&128&&!(r.flags&80)&&r.half<=3.05&&r.speed<=60
const walk=r=>r.k===12&&!(r.flags&78)&&(r.flags>>10&3)!==2&&r.half<=1.635
function find(block,m){
  const {s,id,r}=m
  if(!(id>0&&id<2147483648)||r[6]!==1||r[3]<23||r[3]>87||r[9]||r[10]?.length||
    r[11]?.length||!dwelling(r)||Math.min(m.x-s.x,m.z-s.z,s.x+1200-m.x,s.z+1200-m.z)<53||
    reserved.has(id)||shutters.has(id)||bays.has(id)||entries.has(id)||aprons.has(id)||
    corrections.has(id)||gardens.has(id)||paving.has(id)||registeredFront(r)||hasEntry(m)||
    measuredSides(m)||laneLinks(block,m))return
  const q=frontagePlan(block,m)
  if(q&&(q.paths.length||q.foot||q.drive||q.unit||q.yard||q.terraces||q.observed))return
  const f=q?.f||frontage(block,m)
  if(!f?.door||f.approach||f.shutters||f.court||f.cottage||f.pavilion||f.wing||f.units||
    f.slab||f.service)return
  const st=stepPlan(world,m,f)
  if(!st||st.turn||st.flights||st.court||st.width<1.03||st.width>2.2)return
  const {e,count,run,depth,x:t}=st,{nx,nz,w}=e
  const toe=depth+run*count,x=e.cx+nz*t,z=e.cz-nx*t
  const ax=x+nx*toe,az=z+nz*toe
  if(toe>4.55||w<3.53||w>32||Math.min(x-s.x,z-s.z,s.x+1200-x,s.z+1200-z)<28||
    world.zone(ax,az)!==16||world.blocked(ax+nx*.8,az+nz*.8,.52))return
  const row=[id,structureStamp(r),x-s.x,z-s.z,nx,nz,t,w,toe,st.width]
  if(links){
    // Keep the original, unclamped end of each nearby chord. The
    // nearest point alone cannot describe a rounded end or corner.
    if(innerCourts(s).some(q=>q.id===id)||houseCourts(s).some(q=>q.id===id))return
    const hit=world.roadAt(ax+nx*.98,az+nz*.98,8.5,r=>lane(r)||walk(r))
    if(!hit)return
    const {road:a,x:px,z:pz}=hit
    const d=Math.hypot(px-ax,pz-az),gap=d-a.half
    if(!(gap>.68&&gap<9.45&&a.id>0&&a.id<=0xffffffff)||
       (px-ax)*nx+(pz-az)*nz<.09*d||(a.flags>>10&3)===2||
       driveFinish(a.id,a.k,a.flags,false)?.centre)return
    const path=[]
    for(let i=0;i<a.r[7].length;i+=2)path.push(a.r[7][i]*.05,a.r[7][i+1]*.05)
    return [...row,[a.id,laneStamp(a.r),a.k,a.half,px-s.x,pz-s.z,path]]
  }
  const hit=world.roadAt(ax+nx*.55,az+nz*.55,9.5,r=>lane(r)||walk(r))
  if(hit){
    const {road:a,x:px,z:pz}=hit
    const d=Math.hypot(px-ax,pz-az),gap=d-a.half
    const look=((px-ax)*nx+(pz-az)*nz)/d
    if(look>.65&&gap>.8&&gap<9.5&&a.id>0&&a.id<=0xffffffff){
      return [...row,[a.id,laneStamp(a.r),a.k,a.half,px-s.x,pz-s.z,a.tx,a.tz]]
    }
  }
  if(world.roadAt(ax,az,3.5,r=>usableRoad(r)||vehicleAccess(r)||walk(r)))return
  return [...row,null]
}

for(const key of JSON.parse(readFileSync(0))){
  const s=get(key)
  if(!s?.b.length)continue
  world.tiles.clear()
  resetStreets(world)
  world.tiles.set(key,s)
  const block=new District(world,s.x,s.z,1200,0,1)
  const rows=[]
  for(const m of world.houses(block.cx,block.cz,600)){
    const row=find(block,m)
    if(row)rows.push(row)
  }
  if(rows.length)console.log(JSON.stringify([key,rows]))
}
