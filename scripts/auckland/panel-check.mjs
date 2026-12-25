// Worker clearances and both street meshes for supported open ground.
import {isDeepStrictEqual as same} from 'node:util'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {nearSegment} from '../../src/auckland/world.js'
import {frontagePlan} from '../../src/auckland/streetscape-access.js'
import {frontageFixtures,frontageFences,boundaryRuns,boundaries} from '../../src/auckland/streetscape-fronts.js'
import {survey} from '../../src/auckland/streetscape-survey.js'
import records from '../../src/auckland/streetscape-panel-gap-data.js'

const distance=(x,z,p)=>Math.sqrt(nearSegment(x,z,p.ax,p.az,p.bx,p.bz))
function verify(book,row){
  const {id,x,z,stamp,ax,az,bx,bz,paved}=row
  const {area,world}=book
  area(x,z,158)
  const m=[...world.houses(x,z,.74,true)].find(p=>p.id===id)
  if(!m)return 'home'
  const q=frontagePlan(new District(world,x-1,z-1,2,0,1),m)
  if(!q)return 'plan'
  const X=q.x+q.rim*q.nx,Z=q.z+q.rim*q.nz
  const build=level=>new District(world,X-.11,Z-.11,.22,level,1)
  const b=build(0)
  let seen=0
  const fittings=frontageFixtures(b,0,(q,h)=>{if(q.m.id===id&&h===stamp)seen++})
  if(seen!==1)return 'station'
  const before=boundaryRuns(b,0)
  const run=r=>Math.max(Math.hypot(r.ax-ax,r.az-az),Math.hypot(r.bx-bx,r.bz-bz))<.005
  if(before.filter(run).length!==1)return 'not whole'
  const original=before.filter(r=>!run(r))
  const dry=frontageFences(b)
  const len=Math.hypot(bx-ax,bz-az)
  if(original.some(r=>Math.min(distance(ax,az,r),distance(bx,bz,r))<.74))return 'adjoining'
  const at=fittings.find(p=>p.kind==='letterbox'&&distance(p.x,p.z,row)<.025)
  if(at&&q.paths.some(p=>distance(at.x,at.z,p)<p.half+.31))return 'access'
  const solid=([x,z,a])=>Math.hypot(x-(ax+bx)*.5,z-(az+bz)*.5)<.005&&Math.abs(2*a-len)<.01
  for(const level of [0,1]){
    const frame=build(level)
    boundaries(frame,survey(frame,19))
    if(!frame.finish().solids.some(solid))return 'absent'
  }
  records.set(id,[stamp^1,Number(paved)])
  if(!same(before,boundaryRuns(b,0)))return 'stale'
  records.set(id,[stamp,Number(paved)])
  if(!same(original,boundaryRuns(b,0)))return 'occlusion'
  const keep=p=>{
    if(!paved)return true
    if(p.kind==='letterbox')return p!==at
    const offset=(p.x-ax)*(bx-ax)+(p.z-az)*(bz-az)
    return p.kind!=='bin'||offset<=0||offset>=len*len||distance(p.x,p.z,row)>.84
  }
  if(!same(fittings.filter(keep),frontageFixtures(b))||!same(dry,frontageFences(b)))return 'reserved'
  for(const level of [0,1]){
    const frame=build(level)
    boundaries(frame,survey(frame,19))
    const {solids,parts}=frame.finish()
    if(solids.some(solid)||parts.some(p=>!p.p.every(Number.isFinite)))return 'geometry'
    const post=solids.some(([x,z,w,d])=>Math.abs(w-.064)<.001&&
      Math.abs(d-.0615)<.001&&distance(x,z,row)<.22)
    if(!level&&post!==!!(at&&!paved))return 'post'
  }
  return {...row,post:!!at}
}

export function checkPanels(rows){
  const saved=new Map(records),book=district()
  const approved=[],errors={}
  for(const row of rows){
    records.clear()
    const result=verify(book,row)
    if(typeof result==='string')(errors[result]??=[]).push(row.id)
    else approved.push(result)
  }
  records.clear()
  for(const [id,data]of saved)records.set(id,data)
  if(Object.keys(errors).length)console.error(errors)
  return approved
}
