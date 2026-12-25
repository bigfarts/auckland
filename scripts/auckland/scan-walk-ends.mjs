// An inferred private path may stop short where its road bends away.
// Measure its existing line, never the continuation of a guessed kerb.
import {readFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {resetStreets} from '../../src/auckland/intersection.js'
import {nearSegment} from '../../src/auckland/world-math.js'
import {sidePath,vergeLanes,usableRoad,vehicleAccess} from '../../src/auckland/streetscape-verge.js'
import {restoredWalks} from '../../src/auckland/streetscape-walkway.js'
import {walkEdges,overlap,edgeStamp} from '../../src/auckland/streetscape-walk-ends.js'
import {footStation} from '../../src/auckland/streetscape-foot-gates.js'
import {walkSignature} from '../../src/auckland/streetscape-entrance-walks.js'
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

const {get,world:w}=district()
const reserved=new Set()
for(const {sites} of Object.values(smallHomePages))for(const {source} of sites)reserved.add(source[0])
for(const records of [crossings,walks,lawns])for(const page of Object.values(records)){
  for(const {id} of approachRecords(page,records===lawns))reserved.add(id)
}

function fit(s,m,b){
  const {id,r}=m
  if(!(id>0)||r[6]!==1||r[9]||r[10]?.length||r[11]?.length||!dwelling(r)||
    Math.min(m.x-s.x,m.z-s.z,s.x+1200-m.x,s.z+1200-m.z)<53||
    reserved.has(id)||shutters.has(id)||bays.has(id)||entries.has(id)||aprons.has(id)||
    corrections.has(id)||gardens.has(id)||paving.has(id)||registeredFront(r)||hasEntry(m)||
    measuredSides(m))return
  const q=frontagePlan(b,m),p=q?.foot,f=q?.f
  if(!q?.path||q.observed||q.shared||q.unit||q.terraces||q.yard||q.lane||q.entry?.turn||
    q.drive?.observed||!f?.door||f.court||f.units||f.wing||f.cottage||f.approach||f.slab||
    !p||p.joined||p.observed||p.gateStation!=null||p.courtLink||p.lawnStart!=null||p.maskOnly||
    p.slot||p.entranceWalk!=null||p.slab||p.half!==.548||!usableRoad(q.road))return
  const {ax,az,bx:x,bz:z,half}=p,len=Math.hypot(x-ax,z-az),tx=(x-ax)/len,tz=(z-az)/len
  if(len<1.8||Math.min(x-s.x,z-s.z,s.x+1200-x,s.z+1200-z)<25)return
  if(w.roadAt(x,z,.3,r=>sidePath(r)||usableRoad(r)||vehicleAccess(r)))return
  const a=x+tx*.16,c=z+tz*.16
  let gap=5
  // Both shoulders must be genuinely detached, including restored,
  // road-tagged and separately mapped paths.
  const measure=({ax,az,bx,bz,half:h})=>{
    for(let k=-3;k<=3;k++){
      const d=k*half/3
      gap=Math.min(gap,Math.sqrt(nearSegment(a+tz*d,c-tx*d,ax,az,bx,bz))-h)
    }
  }
  for(const r of w.segments(x,z,14)){
    if(sidePath(r)){
      measure(r)
      for(const line of restoredWalks(w,r))measure(line)
    }else if(usableRoad(r))for(const line of vergeLanes(r))measure(line)
    if(gap<.12)return
  }
  if(gap>2.39)return
  let code=291,target
  for(const edge of walkEdges(w,q)){
    const line=edge.line,dx=line.bx-line.ax,dz=line.bz-line.az
    if(Math.abs(tx*dx+tz*dz)>Math.hypot(dx,dz)*.67)continue
    for(let cm=36;cm<code;cm+=3){
      if(!overlap(p,line,cm*.01))continue
      target=edge
      code=cm
      break
    }
  }
  if(!target||footStation(q)!=null)return
  const end=code*.01,u=x+tx*end,v=z+tz*end
  if(w.roadAt(u,v,.19,usableRoad))return
  const {line,r:way}=target
  const stamp=edgeStamp(walkSignature(q),way,line)
  return [id,stamp,code,x-s.x,z-s.z,tx,tz,half,gap,q.road.id,way.id,way.k]
}

for(const key of JSON.parse(readFileSync(0))){
  const s=get(key)
  if(!s?.b.length||key==='-2_0'||key==='-2_1')continue
  w.tiles.clear()
  resetStreets(w)
  w.tiles.set(key,s)
  const b=new District(w,s.x,s.z,1200,0,1)
  const rows=[]
  for(const m of w.houses(b.cx,b.cz,600)){
    const row=fit(s,m,b)
    if(row)rows.push(row)
  }
  if(rows.length)console.log(JSON.stringify([key,rows]))
}
