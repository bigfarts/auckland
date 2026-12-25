// Locate pairs of existing approaches separated by narrow slivers of lawn.
// The gap only sets a search window. Whether the observed ground actually
// connects them is decided offline with the colour and elevation rasters.
import {readFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {resetStreets} from '../../src/auckland/intersection.js'
import {usableRoad} from '../../src/auckland/streetscape-verge.js'
import {footStation} from '../../src/auckland/streetscape-foot-gates.js'
import {frontagePlan} from '../../src/auckland/streetscape-access.js'
import {dwelling} from '../../src/auckland/architecture-front.js'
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
import {sealDistance} from '../../src/auckland/road-footprint.js'
import {laneStamp,structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {houseCourts} from '../../src/auckland/streetscape-house-courts.js'

const {get,world:w}=district()
const reserved=new Set(),prior=new Set()
for(const {sites} of Object.values(smallHomePages))for(const {source} of sites)reserved.add(source[0])
for(const records of [crossings,walks,lawns])for(const page of Object.values(records)){
  for(const {id} of approachRecords(page,records===lawns))(records===walks?prior:reserved).add(id)
}

function find(s,m,b){
  const {id,r}=m
  if(!(id>0)||r[6]!==1||r[9]||r[10]?.length||r[11]?.length||!dwelling(r)||
    Math.min(m.x-s.x,m.z-s.z,s.x+1200-m.x,s.z+1200-m.z)<53||
    reserved.has(id)||shutters.has(id)||bays.has(id)||entries.has(id)||aprons.has(id)||
    corrections.has(id)||gardens.has(id)||paving.has(id)||registeredFront(r)||hasEntry(m)||
    measuredSides(m)||houseCourts(s).some(q=>q.id===id))return
  const q=frontagePlan(b,m),p=q?.foot,f=q?.f
  if(!q?.path||q.observed||q.shared||q.unit||q.terraces||q.yard||q.lane||q.entry?.turn||
    q.drive?.observed||!f?.door||f.court||f.units||f.wing||f.cottage||f.approach||f.slab||
    !p||p.joined||p.observed||p.gateStation!=null||p.courtLink||p.lawnStart!=null||p.maskOnly||
    p.slot||p.slab||p.half!==.548||!usableRoad(q.road)||footStation(q)!=null)return
  const {ax,az,bx:x,bz:z}=p,len=Math.hypot(x-ax,z-az)
  if(len<3||q.road.k<5||q.road.speed>60||Math.min(x-s.x,z-s.z,s.x+1200-x,s.z+1200-z)<25)return
  return q
}

function fit(s,q,other,drive){
  const a=q.foot,p=drive?q.drive:other.foot
  // An existing measured path can delimit the other edge of a common
  // hardstand. Do not change it or extrapolate a new approach from it.
  if(prior.has(q.m.id)||a.entranceWalk!=null)return
  if(!p||p.joined||p.observed||p.maskOnly||p.pad||p.courtLane||p.lawnStart!=null||
    p.grassCentre||p.walk||p.slot||p.slab)return
  const {bx:x,bz:z}=a
  const len=Math.hypot(x-a.ax,z-a.az),tx=(x-a.ax)/len,tz=(z-a.az)/len
  const len2=Math.hypot(p.bx-p.ax,p.bz-p.az)
  const U=(X,Z)=>(X-x)*tz-(Z-z)*tx
  const V=(X,Z)=>(X-x)*tx+(Z-z)*tz
  const d=V(p.bx,p.bz),u=U(p.bx,p.bz)
  const along=(d-V(p.ax,p.az))/len2,across=(u-U(p.ax,p.az))/len2
  if(Math.abs(u)>6.2||Math.abs(d)>6.8||len2<2.1)return
  const parallel=along>.787
  const side=Math.sign(parallel?u-across*d/along:u)
  if(parallel){
    // Compare the inside edges at the primary path end. Pair two footpaths
    // only once, favouring a measured tip over the default extension.
    const gap=side*(u-across*d/along)-a.half-p.half/along
    if(gap<.41||gap>4.3||d< -1.22)return
    if(!drive&&!a.walkEnd&&(!p.walkEnd&&other.m.id>=q.m.id||p.walkEnd))return
  }else if(drive||d< -2.88||d>.83||across*side>-.733||Math.abs(u)<.39||Math.abs(u)>3.03)return
  const gap=drive?sealDistance(w,p.bx,p.bz,6):0
  return [q.m.id,structureStamp(q.m.r),q.road.id,laneStamp(q.road.r),x-s.x,z-s.z,tx,tz,
    a.half,len,a.walkEnd??.16,other.m.id,structureStamp(other.m.r),p.half,len2,
    u*side,d,across*side,along,side,drive,gap,
    q.m.x-s.x,q.m.z-s.z,other.m.x-s.x,other.m.z-s.z]
}

for(const key of JSON.parse(readFileSync(0))){
  const s=get(key)
  if(!s?.b.length||key==='-2_0'||key==='-2_1')continue
  w.tiles.clear()
  resetStreets(w)
  w.tiles.set(key,s)
  const b=new District(w,s.x,s.z,1200,0,1)
  const rows=[],grid=new Map()
  for(const m of w.houses(b.cx,b.cz,600)){
    const q=find(s,m,b)
    if(!q)continue
    if(q.drive){
      const row=fit(s,q,q,true)
      if(row)rows.push(row)
    }
    const x=Math.floor(q.foot.bx/9),z=Math.floor(q.foot.bz/9)
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      const near=grid.get((x+i)*65536+z+j)
      if(near)for(const a of near){
        if(a.road.id!==q.road.id)continue
        for(const row of [fit(s,a,q,false),fit(s,q,a,false)])if(row)rows.push(row)
      }
    }
    const k=x*65536+z
    if(!grid.has(k))grid.set(k,[])
    grid.get(k).push(q)
  }
  if(rows.length)console.log(JSON.stringify([key,rows]))
}
