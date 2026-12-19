// Worker-side join for driveway_survey.py. Work on the decoded archive,
// including footprint replacements, clipped ways and neighboring tiles.
import {readFileSync,writeFileSync} from 'node:fs'
import {clearShutter} from './driveway-shutter.mjs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {nearSegment} from '../../src/auckland/world.js'
import {homes} from '../../src/auckland/homes.js'
import {stepPlan} from '../../src/auckland/architecture-steps.js'
import {frontage,dwelling} from '../../src/auckland/architecture-front.js'
import {hasEntry} from '../../src/auckland/architecture-entrances.js'
import {laneStamp,structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {edges,corners} from '../../src/auckland/roofs.js'
import {directApron} from '../../src/auckland/architecture-garage-grade.js'
import {frontagePlan} from '../../src/auckland/streetscape-access.js'
import {serviceRole} from '../../src/auckland/architecture-service-plan.js'
import {schoolBuilding} from '../../src/auckland/architecture-schools.js'
import {trunkInPath} from '../../src/auckland/vegetation-measured.js'
import garageSides from '../../src/auckland/architecture-garage-data.js'
import bays from '../../src/auckland/architecture-driveway-data.js'

const {sheet,world,keys}=district()
const region=new Set(keys)
const [mode,source,target]=process.argv.slice(2)
bays.clear()

// Keep the nearest wall, not just the nearest wall of a house.
// A shed or unrelated commercial unit across the line vetoes the fit.
function nearest(x,z){
  let first,second=5
  for(const m of world.houses(x,z,5,true)){
    if(m.r[6]===11||m.r[6]===13)continue
    const lines=edges(corners(m.r[1],m.s))
    for(const [index,e] of lines.entries()){
      const u=(x-e.cx)*e.nz-(z-e.cz)*e.nx,v=(x-e.cx)*e.nx+(z-e.cz)*e.nz
      const d=Math.hypot(v,Math.max(0,Math.abs(u)-e.w*.5))
      if(d>=second)continue
      if(!first||d<first.d){
        if(first)second=first.d
        first={m,lines,index,e,u,v,d}
      }else second=d
    }
  }
  return first&&second>first.d+.59?first:null
}

function matches(batch,row){
  const [way,x,z,dx,dz,tx,tz]=row
  const hit=nearest(x,z)
  if(!hit)return
  const {m,lines,index,e,u,v}=hit
  const {nx,nz,cx,cz,w}=e
  const kind=m.r[6],along=dx*nx+dz*nz
  if(v<-.77||v>1.7||along<.92||tx*nx+tz*nz<.875)return
  const t=Math.round((u-v*(dx*nz-dz*nx)/along)*100)*.01
  if(Math.abs(t)+1.56>w*.5)return
  const lane=p=>p.id===way&&p.k===21&&!(p.flags&6)
  const end=world.roadAt(x,z,.094,lane,true)?.road
  if(!end||end.half<1.084)return
  const gx=cx+t*nz,gz=cz-t*nx
  for(const offset of [-.87,0,.87]){
    const toe=world.roadAt(gx+nx*1.064+nz*offset,gz+nz*1.064-nx*offset,0,lane)
    if(!toe||toe.d>toe.road.half-.037)return
  }
  const use=serviceRole(m.id)
  if(use&&use!=='garage'||kind!==9&&!dwelling(m.r))return
  if(hasEntry(m)||garageSides.has(m.id)||schoolBuilding(m,world))return
  const f=frontage(batch,m,lines)
  if(!f||f.court||f.wing||f.units||f.service||!f.door&&kind!==9||
    f.period==='bungalow'||f.period==='villa')return
  const {garage:g,door:d}=f
  const front=lines.findIndex(a=>a.x===f.front.x&&a.z===f.front.z)
  if(front<0)return
  const p=frontagePlan(batch,m)
  if(p?.observed||p?.lane||p?.unit||p?.shared||p?.lot?.guide?.trace||p?.lot?.guide?.apron)return
  // A straight, unobstructed car-sized route through the first four
  // metres is essential. Reject driveways terminating at a side gate.
  if(trunkInPath(gx+nx*.36,gz+nz*.36,gx+dx*4.08,gz+dz*4.08,1.04,world))return
  for(const distance of [1.11,1.86,2.62,3.44,4.13]){
    const a=gx+dx*distance,b=gz+dz*distance
    if(world.blocked(a,b,.986)||!world.roadAt(a,b,.52,lane,true))return
  }
  return {id:m.id,x:m.x,z:m.z,kind,stamp:structureStamp(m.r),way,lane:laneStamp(end.r),
    front,index,w,t,nx,nz,gx,gz,dx,dz,along,v,
    prior:g&&[g.x,g.z,g.w,g.nx,g.nz],door:d&&[d.x,d.z,d.t],
    foot:p?.foot?1:0,street:p?.drive&&!p.drive.joined?1:0}
}

function group(items){
  const pages=new Map()
  for(const item of items){
    const x=item.x??item[1],z=item.z??item[2]
    const key=Math.floor(x/1200)+'_'+Math.floor(z/1200)
    if(!region.has(key))continue
    if(!pages.has(key))pages.set(key,[])
    pages.get(key).push(item)
  }
  return [...pages].sort(([a],[b])=>{
    const [i,j]=a.split('_'),[u,v]=b.split('_')
    return j-v||i-u
  })
}

const input=JSON.parse(readFileSync(source))
if(mode==='match'){
  const rows=[],seen=new Set(),ambiguous=new Set()
  for(const [key,items] of group(input)){
    const b=sheet(key)
    for(const item of items){
      const q=matches(b,item)
      if(!q)continue
      if(seen.has(q.id))ambiguous.add(q.id)
      seen.add(q.id)
      rows.push(q)
    }
  }
  // Check for competing lanes before rejecting already-aligned bays.
  // A second approach on the same house must not steal a working garage.
  const unique=rows.filter(q=>{
    if(ambiguous.has(q.id))return false
    if(!q.prior)return true
    const [x,z,w]=q.prior
    return Math.hypot(q.gx-x,q.gz-z)>=Math.max(.62,.5*w-.64)
  })
  console.log({ends:input.length,walls:rows.length,unique:unique.length,existing:unique.filter(q=>q.prior).length})
  writeFileSync(target,JSON.stringify(unique))
}


// Replay the actual near and block meshes before accepting a proposal.
// In particular a landing on one wall can turn across an adjacent bay.
function clearSteps(s,g){
  const {e}=s
  const clear=(t,v)=>{
    const x=e.cx+t*e.nz+v*e.nx-g.x,z=e.cz-t*e.nx+v*e.nz-g.z
    const depth=x*g.nx+z*g.nz
    return depth<-.12||depth>4.48||Math.abs(x*g.nz-z*g.nx)>Math.max(1.29,g.w*.5-.08)
  }
  for(const t of [s.l,s.x,s.r])if(!clear(t,.04)||!clear(t,s.depth))return false
  for(let i=0;i<=s.count;i++)for(const side of [-.5,.5]){
    const u=side*s.width
    const free=s.turn?clear(s.originX+s.turn*i*s.run,s.originZ+u):clear(s.x+u,s.depth+i*s.run)
    if(!free)return false
  }
  return true
}

function verify(q){
  const {id,x,z}=q
  const m=[...world.houses(x,z,.023)].find(h=>h.id===id)
  if(!m)return 'missing'
  for(const level of [0,1]){
    const b=new District(world,m.x-.01,m.z-.01,.02,level,1)
    homes(b)
    const f=frontage(b,m),g=f?.garage||f?.wing?.garage
    if(!g||Math.hypot(g.x-q.gx,g.z-q.gz)>.006||Math.abs(g.w-q.width)>.001)return 'fit'
    if(!level){
      const p=frontagePlan(b,m),s=stepPlan(world,m,f)
      if(p?.drive&&!p.drive.joined||p?.observed)return 'cut'
      if(!p&&f.garage&&f.near&&directApron(world,m,g,f.near.road))return 'kerb'
      if(q.foot&&!p?.foot)return 'path'
      if(q.door){
        if(!s||!f.door||s.room<1.992||!clearSteps(s,g))return 'steps'
        if(q.walk!=null){
          if(!p?.foot||s.turn)return 'walk'
          const u=s.depth+s.count*s.run
          const a=f.door.x+u*f.door.nx,c=f.door.z+u*f.door.nz
          if(trunkInPath(f.door.x,f.door.z,a,c,.486,world)||world.blocked(a,c,.45))return 'blocked'
          const {ax,az,bx,bz,half}=p.foot
          if(nearSegment(a,c,ax,az,bx,bz)>half*half)return 'toe'
        }else if(Math.hypot(f.door.x-q.door[0],f.door.z-q.door[1])>.005)return 'door'
      }
    }
    const slab=b.gardenSteps?.find(a=>a.lip&&Math.hypot(a.x-g.x+.214*g.nx,a.z-g.z+.214*g.nz)<.002)
    if(!slab)return 'surface'+level
    if(!clearShutter(b.finish(),m,g))return 'recess'+level
    if(slab.steps[0]<1.299||slab.lip.some(v=>Math.abs(v)>.445))return 'slope'
  }
}

function record(q){
  const row=[q.stamp,q.way,q.lane,q.front,q.index,Math.round(100*q.t),Math.round(100*q.width)]
  if(q.walk!=null)row.push(Math.round(100*q.walk))
  return row
}

if(mode==='verify'){
  const verified=[],counts={}
  for(const q of input)bays.set(q.id,record(q))
  for(const [key,list] of group(input)){
    sheet(key)
    for(const item of list){
      const why=verify(item)
      if(!why)verified.push([item.id,record(item)])
      else counts[why]=(counts[why]||0)+1
    }
  }
  verified.sort((a,b)=>a[0]-b[0])
  console.log({tested:input.length,rejected:counts,verified:verified.length})
  const text=verified.map(item=>'  '+JSON.stringify(item)).join(',\n')
  writeFileSync(target,'// Generated by scripts/auckland/driveway_survey.py from OpenStreetMap and LINZ.\n'+
    '// Building ID -> [plan stamp, way ID, lane stamp, old wall, bay wall, centre cm, width cm, optional walk cm]\n'+
    'export default new Map([\n'+text+'\n])\n')
}
