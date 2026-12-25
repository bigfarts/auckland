// Replay the entire frontage. The estimated door, steps, pedestrian walk,
// driveway, seal, fences and three building tiers must agree at the site.
import {readFileSync,writeFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {emptyWall,fittedWall} from '../../test/projected-clearance.mjs'
import {corners,edges} from '../../src/auckland/roofs.js'
import records from '../../src/auckland/architecture-projected-data.js'

const [input,output,review,index,report]=process.argv.slice(2)
const survey=review==='--survey'
const approved=survey?null:new Map(JSON.parse(readFileSync(review)))
const stats={},count=k=>stats[k]=(stats[k]||0)+1
const {get,world}=district(),pages=new Map(),owners=new Set(),duplicates=new Set()
const accepted=[],controls={},table={}
records.clear()

function supported(q){
  const [,pave,grass,a,b,c,edge,l,r,other]=q.rank
  const [clear,apron,roof,lip,peak,slope,head,variation]=q.laser
  return q.period!=='villa'&&clear>=.8&&apron>=.63&&roof>=.94&&lip>=.8&&peak<=2.07&&
    slope<=.134&&head>=2.67&&(q.levels>=2||variation>=.31)&&
    Math.min(a,b,c,edge)>=.594&&grass<=.125&&pave>=.771&&
    Math.max(l,r)>=.334&&Math.min(l,r)>=.09&&other<=.631
}

for(const line of readFileSync(input,'utf8').trim().split('\n')){
  const q=JSON.parse(line)
  if(q.reference){
    count('controls')
    if(supported(q)&&Array.isArray(q.reference)){
      const [x,z,nx,nz]=q.face
      const [ax,az,w]=q.reference
      controls[q.id]=[Math.hypot(x+nz*q.t-ax,z-nx*q.t-az),q.width,w]
    }
    continue
  }
  if(!supported(q))continue
  count('supported')
  if(owners.has(q.id))duplicates.add(q.id)
  owners.add(q.id)
  if(approved&&!approved.has(q.id))continue
  if(!pages.has(q.key))pages.set(q.key,new Map())
  pages.get(q.key).set(q.id,q)
}

for(const [key,items] of pages){
  const s=get(key)
  world.tiles.clear()
  world.tiles.set(key,s)
  const houses=()=>world.houses(s.x+600,s.z+600,600)
  const before=new Map()
  for(const m of houses()){
    const q=items.get(m.id)
    if(!q||duplicates.has(m.id))continue
    const snap=emptyWall(world,m)
    if(typeof snap==='string'){count('before '+snap);continue}
    const e=edges(corners(m.r[1],s))[q.index]
    const [x,z,nx,nz,w]=q.face
    if(JSON.stringify(q.ring)!==JSON.stringify(m.r[1])||!e||snap.q.road.id!==q.road||
       Math.hypot(e.cx-x-s.x,e.cz-z-s.z,e.nx-nx,e.nz-nz,e.w-w)>.002){
      count('stale');continue
    }
    const row=[snap.stamp,q.index,Math.round(q.t*100),Math.round(q.width*100),q.tone]
    if(approved&&JSON.stringify(approved.get(m.id))!==JSON.stringify(row))
      throw Error('Stale survey at '+m.id)
    records.set(m.id,row)
    before.set(m.id,snap)
  }
  world.tiles.set(key,{...s,houses:undefined,houseMasks:undefined,lots:undefined})
  for(const m of houses()){
    const prior=before.get(m.id)
    if(!prior)continue
    const q=items.get(m.id),record=records.get(m.id)
    const now=fittedWall(world,m,prior,record)
    if(typeof now==='string'){count(now);continue}
    const g=now.f.garage||now.f.wing.garage
    const p=now.q.drive
    const [ax,az,nx,nz]=q.face
    const u=q.end[0]-ax,v=q.end[1]-az,skew=(u*nz-v*nx-q.t0)/(u*nx+v*nz)
    const dx=p.bx-p.ax,dz=p.bz-p.az
    const miss=Math.abs(dx*g.nz-dz*g.nx-(dx*g.nx+dz*g.nz)*skew)
    if(miss>.38||Math.abs(Math.hypot(dx,dz)-(u*nx+v*nz))>1.82){count('direction');continue}
    count(q.sign?'front':'wing')
    count(g.w>4?'double':'single')
    ;(table[key]??=[]).push(m.id)
    accepted.push({...q,record,miss,garage:g,route:p,foot:now.q.foot,street:now.f.street})
  }
  records.clear()
}
console.log({stats,controls,accepted:accepted.length,pages:Object.keys(table).length})
accepted.sort((a,b)=>a.id-b.id)
if(!accepted.length||approved&&approved.size!==accepted.length)throw Error('Review fits')
if(survey)writeFileSync(output,JSON.stringify(accepted))
else{
  const data=accepted.map(q=>'  '+JSON.stringify([q.id,q.record])+',').join('\n')
  writeFileSync(output,'// From register-projected-ends.mjs. LINZ, Auckland Council and © OpenStreetMap contributors.\n'+
    '// Original wall, road and door stamp, wall index, station and width (cm), paving tone.\n'+
    'export default new Map([\n'+data+'\n])\n')
  writeFileSync(index,'{\n'+Object.entries(table).map(([key,ids])=>'  "'+key+'":['+ids+']').join(',\n')+'\n}\n')
  if(report)writeFileSync(report,JSON.stringify(accepted))
}
