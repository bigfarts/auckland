import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {frontage,dwelling} from '../../src/auckland/architecture-front.js'
import {roofHistory} from '../../src/auckland/architecture-history.js'
import {frontagePlan} from '../../src/auckland/streetscape-access.js'
import {structureStamp,laneStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {hasEntry} from '../../src/auckland/architecture-entrances.js'
import {edges,corners} from '../../src/auckland/roofs.js'
import {attachedCandidate,attachedPlan} from '../../src/auckland/architecture-attached.js'
import {trunkInPath} from '../../src/auckland/vegetation-measured.js'
import {serviceRole} from '../../src/auckland/architecture-service-plan.js'
import {schoolBuilding} from '../../src/auckland/architecture-schools.js'
import sides from '../../src/auckland/architecture-garage-data.js'
import bays from '../../src/auckland/architecture-driveway-data.js'
import aprons from '../../src/auckland/architecture-lane-apron-data.js'

import approaches from '../../src/auckland/architecture-entry-bays.js'

approaches.clear()
const {world,get}=district()
const work=process.argv[2],input=JSON.parse(readFileSync(join(work,'tips.json')))
const stats={},output={}
const count=k=>{stats[k]=(stats[k]||0)+1}

function wall(x,z){
  let best,second=4
  for(const m of world.houses(x,z,4,true)){
    if(m.r[6]===11||m.r[6]===13)continue
    const lines=edges(corners(m.r[1],m.s))
    for(const [index,e] of lines.entries()){
      const t=(x-e.cx)*e.nz-(z-e.cz)*e.nx
      const d=(x-e.cx)*e.nx+(z-e.cz)*e.nz
      const cost=Math.hypot(d,Math.max(0,Math.abs(t)-e.w*.5))
      if(cost>=second)continue
      if(best&&best.cost<cost){second=cost;continue}
      if(best)second=best.cost
      best={m,lines,e,t,d,index,cost}
    }
  }
  return best&&best.cost+.43<second?best:null
}

function match(b,[way,x,z,dx,dz,tx,tz]){
  const q=wall(x,z)
  if(!q)return
  const {m,e,lines,index,d}=q
  const {id,r}=m
  const role=r[6]
  if(d<-.91||d>1.79)return
  if(role!==9&&!dwelling(r))return
  count('near')
  const {cx,cz,nx,nz,w}=e
  const along=dx*nx+dz*nz
  const t=Math.round((q.t-d*(dx*nz-dz*nx)/along)*100)*.01
  if(along<.902||tx*nx+tz*nz<.805||Math.abs(t)+1.52>w*.5)return
  const gx=cx+t*nz,gz=cz-t*nx
  const lane=a=>a.id===way&&a.k===21&&!(a.flags&6)
  const line=world.roadAt(x,z,.105,lane,true)?.road
  if(!line||line.half<1.08)return
  count('driveway')
  if(role===9&&serviceRole(id))count('known-'+serviceRole(id))
  const f=frontage(b,m,lines)
  if(!f)return
  const face=lines.findIndex(a=>a.x===f.front.x&&a.z===f.front.z)
  if(face<0)return
  const g=f.garage||f.wing?.garage
  const dist=g?Math.hypot(gx-g.x,gz-g.z):null
  count(role===9?'shed':'home')
  count(g?(dist<.75?'aligned':'other'):'missing')
  if(hasEntry(m)||sides.has(id)||bays.has(id)||aprons.has(id)||f.units||
     f.court||f.wing||f.service||f.shutters||f.cottage||f.pavilion||schoolBuilding(m,world)||
     attachedCandidate(r)&&attachedPlan(world,m))return
  if(role===9?(!g||serviceRole(id)&&serviceRole(id)!=='garage'):(!f.door||role!==1))return
  const half=.958
  const reach=4.07
  if(trunkInPath(gx+nx*.31,gz+nz*.31,gx+dx*reach,gz+dz*reach,half,world))return
  for(const a of [1.09,1.55,2.22,3.11,4.07]){
    const u=gx+dx*a,v=gz+dz*a
    if(world.blocked(u,v,half)||!world.roadAt(u,v,.71,lane,true))return
  }
  for(const offset of [-.92,0,.92]){
    if(!world.roadAt(gx+nx*1.064+nz*offset,gz+nz*1.064-nx*offset,.018,lane))return
  }
  const plan=frontagePlan(b,m)
  const observed=plan?.observed||plan?.lane||plan?.unit||plan?.shared||plan?.lot?.guide?.trace||plan?.lot?.guide?.apron
  if(observed)return
  const h=roofHistory(m)||0
  const prior=z=>z&&[z.x,z.z,z.nx,z.nz,z.w,z.t,z.y]
  return {id,way,stamp:structureStamp(r),lane:laneStamp(line.r),face,index,t,d,w,gx,gz,nx,nz,dx,dz,tx,tz,
    role,levels:r[7],roof:r[8],wall:r[3],rise:r[4]-r[3],base:r[2],period:f.period,era:h,
    old:prior(f.garage),door:prior(f.door),foot:!!plan?.foot,drive:plan?.drive?(plan.drive.joined?1:plan.drive.side?2:3):0,
    key:m.s.i+'_'+m.s.j,x:m.x,z:m.z,ring:r[1]}
}

for(const key of Object.keys(input).sort()){
  const s=get(key)
  if(!s?.b.length)continue
  world.tiles.clear()
  world.tiles.set(key,s)
  const b=new District(world,s.x,s.z,1200,0,1)
  const merged=new Map(),ambiguous=new Set()
  for(const p of input[key]){
    if(Math.min(p[1]-s.x,p[2]-s.z,s.x+1200-p[1],s.z+1200-p[2])<9)continue
    const r=match(b,p)
    if(!r)continue
    const k=r.id
    if(merged.has(k))ambiguous.add(k)
    else merged.set(k,r)
  }
  for(const [k,r] of merged){
    if(ambiguous.has(k))continue
    count(r.role===9?'outbuilding':r.old?'existing':'absent')
    ;(output[key]??=[]).push(r)
  }
}
console.log(stats)
writeFileSync(join(work,'wall-matches.json'),JSON.stringify(output))
