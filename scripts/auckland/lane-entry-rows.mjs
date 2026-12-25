// Inventory, then nominate alternative walls for unserved houses.
// Work from the existing plans with our own proposals switched off.
import {readFileSync,existsSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {dwelling,frontage,addresses} from '../../src/auckland/architecture-front.js'
import {frontagePlan} from '../../src/auckland/streetscape-access.js'
import {lotLines} from '../../src/auckland/streetscape-lot-lines.js'
import {hasEntry} from '../../src/auckland/architecture-entrances.js'
import {measuredSides,sampledTones} from '../../src/auckland/architecture-street-cladding.js'
import {clearances} from '../../src/auckland/architecture-balcony-sites.js'
import {newDevelopment} from '../../src/auckland/architecture-renewed.js'
import {bridgeClearances} from '../../src/auckland/archive.js'
import {corners,edges} from '../../src/auckland/roofs.js'
import {within,nearSegment} from '../../src/auckland/world.js'
import sides from '../../src/auckland/architecture-garage-data.js'
import bays from '../../src/auckland/architecture-driveway-data.js'
import entries from '../../src/auckland/architecture-entry-bays.js'
import aprons from '../../src/auckland/architecture-lane-apron-data.js'
import corrections from '../../src/auckland/architecture-garden-data.js'
import unserved from '../../src/auckland/architecture-unserved-data.js'
import {directApron} from '../../src/auckland/architecture-garage-grade.js'
import {laneLinks} from '../../src/auckland/architecture-lane-aprons.js'
import {tierRecord} from '../../src/auckland/architecture-tier-plan.js'
import {setbackRecord} from '../../src/auckland/architecture-setback-plan.js'
import {bandSurvey} from '../../src/auckland/architecture-band-plan.js'
import {appearanceFor} from '../../src/auckland/architecture-appearance.js'
import {registeredFront} from '../../src/auckland/architecture-survey-plan.js'
import candidates from '../../src/auckland/architecture-lane-entry-data.js'

const atlas=process.argv[2]
candidates.clear()
const omit=new Set()
for(const name of ['bad','empty'])
  for(const [,[id]] of JSON.parse(readFileSync(atlas+'/'+name+'.json')))omit.add(id)
const {world,get,keys}=district()
const stats={},count=k=>stats[k]=(stats[k]||0)+1
const active=a=>a.k===21&&a.half>=1.13&&!(a.flags&6)
// An endpoint of the same unbroken way must meet the exact
// civic street. A nearby drive without this connection is insufficient.
function laneRoad(e,s,a){
  const line=e.r[7]
  for(const k of [0,line.length-2]){
    const x=s.x+line[k]*.05,z=s.z+line[k+1]*.05
    const near=world.roadAt(x,z,.275,r=>r.id!==e.id&&r.k>=3&&r.k<=9&&!(r.flags&6)&&r.name===a.street,true)
    if(near)return [near.road.id,k===0?1:0]
  }
}
function hit(l,u,v,r=.03){
  return nearSegment(u,v,l.ax,l.az,l.bx,l.bz)<=r*r
}
// These are possible blockages. The clearance pass below tests
// actual rendered runs at three lateral points across each opening.
function route(d,range){
  let wall=999,fence=999
  const {x,z,nx,nz}=d
  const lines=[...lotLines(world,x,z,36,1),...lotLines(world,x,z,36,2)]
  for(let k=.64;k<range;k+=.20){
    const u=x+nx*k,v=z+nz*k
    if(wall>k&&world.blocked(u,v,.26))wall=k
    if(fence>k&&lines.some(l=>hit(l,u,v,.175)))fence=k
  }
  return [wall,fence]
}
function assess(b,m,key){
  const {id,r,s,x,z}=m
  if(id<=0||![1,2].includes(r[6])||!dwelling(r)||r[9]||r[3]<24||r[3]>90||
    !(r[7]>0&&r[7]<=3)||r[10]?.length||r[11]?.length||omit.has(id)||bridgeClearances.has(id)||
    Math.min(m.a-s.x,m.b-s.z,s.x+1200-m.c,s.z+1200-m.d)<54)return
  count('homes')
  if(!world.roadAt(x,z,20,active,true))return
  count('lane')
  const ring=corners(r[1],s),lines=edges(ring)
  const f=frontage(b,m,lines)
  if(!f?.door||!f.front)return
  count('door')
  if(f.garage)count('shutter')
  const audited=hasEntry(m)||f.door.observed||!!measuredSides(m)
  if(audited)count('audited')
  if(f.units||f.shutters||f.wing||f.court||f.slab||f.service||
     f.approach||f.gardenFront||f.pavilion||f.cottage||sampledTones(m)&&!audited||
     sides.has(id)||bays.has(id)||entries.has(id)||aprons.has(id)||corrections.has(id)||
     unserved.has(id)||newDevelopment(r)||bandSurvey(r)||appearanceFor(id)||registeredFront(r)||
     tierRecord(m,ring)||setbackRecord(m,ring)||clearances.has(id))return
  if(!audited)count('unrecorded')
  const a=[...addresses(world,x,z,23)].filter(p=>p.street&&p.number&&within(r[1],p.x-s.x,p.z-s.z,.1))
  if(a.length!==1)return
  if(!audited)count('address')
  const q=frontagePlan(b,m)
  if(!audited&&q?.foot)count('connectedFoot')
  if(!audited&&q?.drive)count('connectedDrive')
  if(q&&(q.f!==f||q.drive||q.foot||q.paths?.length||q.shared||q.terraces||q.unit||q.observed||q.lane||q.yard||q.lot?.guide))return
  if(!audited)count('unserved')
  const d=f.door,g=f.garage
  const blocker=route(d,7)
  const garage=g?route(g,6):null
  const wall=blocker[0]<4.5,fence=blocker[1]<4.5
  if(audited)count('auditNoApproach')
  if(!audited&&wall)count('oldWall')
  if(!audited&&fence)count('oldFence')
  if(!audited&&(wall||fence))count('oldBlocked')
  if(!audited&&g)count('unservedShutter')
  if(!audited&&g&&!g.inferred)count('garageFixed')
  if(!audited&&g&&Math.min(...garage)<4.5)count('garageBlock')
  if(!audited&&g&&g.inferred)count('speculative')
  if(!audited&&g&&g.inferred&&Math.min(...garage)<4.5)count('inferredBlock')
  if(g&&!g.inferred)return
  const seen=[],old=lines.indexOf(f.front)
  // Before looking for another wall, check the current door at its exact
  // station. Never combine this path-only case with a garage.
  if(!g&&!audited){
    const e=f.front,lane=world.roadAt(d.x,d.z,8,active,true)
    if(lane){
      const {road:r,t,d:gap}=lane,prior=laneRoad(r,s,a[0])
      if(prior&&gap>=r.half+1.16&&Math.abs(r.tx*e.nx+r.tz*e.nz)<.245&&
        (lane.x-d.x)*e.nx+(lane.z-d.z)*e.nz>gap*.96&&
        Math.min(t,r.len-t)>.58&&Math.min(...route(d,gap-r.half+.2))>gap){
        const point=[d.x,d.z,d.nx,d.nz,e.w-2*Math.abs(d.t)]
        seen.push({index:old,gap,id:r.id,prior,point,half:r.half,next:[999,999],aligned:true})
      }
    }
  }
  const aligned=!!seen.length
  if(aligned)count('aligned')
  if(!aligned)for(const [index,e] of lines.entries()){
    if(e.w<2.75||e.w>24||e.nx*d.nx+e.nz*d.nz>.28)continue
    const seg=world.roadAt(e.cx,e.cz,8,active,true)
    if(!seg)continue
    const {road:r,t,d:gap}=seg
    if(gap<r.half+1.16||Math.abs(r.tx*e.nx+r.tz*e.nz)>.245||
       (seg.x-e.cx)*e.nx+(seg.z-e.cz)*e.nz<gap*.96||
       t<.45||r.len-t<.45)continue
    const prior=laneRoad(r,s,a[0])
    const door={x:e.cx,z:e.cz,nx:e.nx,nz:e.nz,w:d.w,t:0,inferred:true}
    const next=route(door,gap-r.half+.2)
    seen.push({index,gap,id:r.id,prior,point:[e.cx,e.cz,e.nx,e.nz,e.w],half:r.half,lane:r.r[7],next})
  }
  if(!seen.length)return
  if(audited){count('auditParallel');if(wall||fence)count('auditBlocked');return}
  count('parallel')
  if(!seen.some(z=>z.prior))return
  count('named')
  if(!seen.some(z=>z.prior&&Math.min(...z.next)>z.gap))return
  count('clear')
  if(g)count('clearShutter')
  if(wall||fence)count('blocked')
  if(wall)count('blockedWall')
  if(fence)count('blockedFence')
  if(g&&Math.min(...garage)<4.5)count('blockedShutter')
  if(seen.some(z=>z.prior?.[0]===f.near?.road?.id))count('sameStreet')
  if(g&&(f.near&&directApron(world,m,g,f.near.road)||laneLinks(b,m)))return
  const serial=p=>p&&[p.x,p.z,p.nx,p.nz,p.w,p.t]
  const row={key,id,kind:r[6],plan:r[1],a:a[0],d:serial(d),g:serial(g),old,near:f.near?.road?.name,blocker,garage,seen}
  console.log(JSON.stringify(row,(k,v)=>typeof v==='number'?Math.round(v*1000)/1000:v))
}
const selected=process.argv.slice(3)
for(const key of (selected.length?selected:keys.sort())){
  // Exclude the current control sheets, including the split
  // terraces and houses with individual replay comparisons.
  if(['-7_-7','11_11','12_11','10_15'].includes(key)||!existsSync('Auckland-data/detail/'+key+'.js'))continue
  const s=get(key)
  if(!s)continue
  world.tiles.clear()
  world.tiles.set(key,s)
  const b=new District(world,s.x,s.z,1200,0,1)
  for(const m of world.houses(s.x+600,s.z+600,600))assess(b,m,key)
  count('pages')
}
console.error(stats)
