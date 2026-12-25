// Extract actual thresholds and untouched front garden geometry. Only
// consider the first sheet lookup well inside the 1.2 km survey.
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {frontage,dwelling} from '../../src/auckland/architecture-front.js'
import {frontagePlan} from '../../src/auckland/streetscape-access.js'
import {hasEntry} from '../../src/auckland/architecture-entrances.js'
import {lotLines} from '../../src/auckland/streetscape-lot-lines.js'
import {structureStamp,laneStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {crossingObservation} from '../../src/auckland/streetscape-vehicle-survey.js'
import {measuredSides} from '../../src/auckland/architecture-street-cladding.js'
import {registeredFront} from '../../src/auckland/architecture-survey-plan.js'
import {footStation} from '../../src/auckland/streetscape-foot-gates.js'
import shutters from '../../src/auckland/architecture-garage-data.js'
import bays from '../../src/auckland/architecture-driveway-data.js'
import entries from '../../src/auckland/architecture-entry-bays.js'
import aprons from '../../src/auckland/architecture-lane-apron-data.js'
import corrections from '../../src/auckland/architecture-garden-data.js'
import paving from '../../src/auckland/streetscape-side-paving.js'
import gardens from '../../src/auckland/streetscape-side-gardens.js'

const cache=process.argv[2],{get,world}=district()
mkdirSync(cache,{recursive:true})
const stats={}
const count=k=>stats[k]=(stats[k]||0)+1

function survey(b,m){
  const {id,r,s,x,z}=m
  if(id<=0||r[3]<23||r[3]>87||r[9]||r[11]?.length||!dwelling(r)||
    Math.min(x-s.x,z-s.z,s.x+1200-x,s.z+1200-z)<53||
    shutters.has(id)||bays.has(id)||entries.has(id)||aprons.has(id)||corrections.has(id)||
    gardens.has(id)||paving.has(id)||hasEntry(m)||registeredFront(r)||measuredSides(m))return
  count('house')
  const f=frontage(b,m)
  if(!f?.door||!f.near||f.shutters||f.court||f.slab||f.wing||f.units||f.service||f.cottage||f.pavilion)return
  const q=frontagePlan(b,m)
  if(!q?.foot||q.f!==f||q.shared||q.lane||q.terraces||q.unit||q.observed||q.yard||
    q.foot.maskOnly||q.foot.joined||q.foot.observed||q.foot.lawnStart!=null||q.foot.entranceWalk!=null||
    q.paths.length!==(q.drive?2:1))return
  const car=q.drive
  if(car&&(!f.garage||car.side||car.joined||car.observed||car.maskOnly||car.grassCentre||
    car.slot||car.courtLane||car.pad||car.landing||car.slab||car.fullPaving||car.driveTone))return
  count('foot')
  const {road,lot,foot,nx,nz,depth,rim,path}=q
  const e=f.front,c=-nx*e.nx-nz*e.nz
  if(road.k<5||road.k>8||!(road.flags&128)||road.speed>60||
    depth-rim<3.65||depth>25.7||c<.721||e.w<3.55||e.w>34||
    footStation(q)!=null||crossingObservation(q)||lot?.guide?.trace||lot?.guide?.apron)return
  count(car?'drive':'plain')

  const u=(px,pz)=>(px-e.cx)*e.nz-(pz-e.cz)*e.nx
  const gate=Math.max(rim,path+.65,2.04)
  return [id,structureStamp(r),road.id,laneStamp(road.r),e.cx-s.x,e.cz-s.z,e.nx,e.nz,e.w,
    u(f.door.x,f.door.z),nx,nz,depth,gate,
    foot.ax-s.x,foot.az-s.z,foot.bx-s.x,foot.bz-s.z,foot.half,
    lot?1:0,lot?.left,lot?.right,q.tx,q.tz,
    car?[car.ax-s.x,car.az-s.z,car.bx-s.x,car.bz-s.z,car.half]:null]
}

for(const key of JSON.parse(readFileSync(0))){
  const s=get(key)
  world.tiles.clear()
  world.tiles.set(key,s)
  const b=new District(world,s.x,s.z,1200,0,1)
  const rows=[]
  for(const m of world.houses(b.cx,b.cz,600)){
    if(m.r[6]!==1&&m.r[6]!==2)continue
    const q=survey(b,m)
    if(q)rows.push(q)
  }
  const file=cache+'/'+key+'.json.gz'
  const data={rows}
  if(rows.length){
    const dm=(x,z)=>[Math.round((x-s.x)*10),Math.round((z-s.z)*10)]
    const lines=[]
    for(const k of [0,1,2])for(const e of lotLines(world,b.cx,b.cz,600,k))
      lines.push([...dm(e.ax,e.az),...dm(e.bx,e.bz),k])
    data.lines=lines
    data.blocks=s.a.filter(r=>r[0]!==1&&r[0]!==2).map(r=>r[2])
    data.houses=s.b.map(r=>[r[0],r[1]])
    data.streets=s.r.map(r=>[r[1],r[2],r[4],r[7]])
    data.kerbs=s.c
  }
  writeFileSync(file,gzipSync(JSON.stringify(data),{level:1}))
  count('pages')
}
console.log(stats)
