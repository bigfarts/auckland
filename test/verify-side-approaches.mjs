// Optional physical replay for revised building openings.
// node test/verify-side-approaches.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {dwelling,frontage} from '../src/auckland/architecture-front.js'
import {District} from '../src/auckland/batch.js'
import {overlaps} from '../scripts/auckland/parking_rules.mjs'
import {accessPaths,usableRoad,vehicleAccess,vergeLanes} from '../src/auckland/streetscape-access.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {secondaryScreens,boundaries} from '../src/auckland/streetscape-fronts.js'
import {lotLines} from '../src/auckland/streetscape-lot-lines.js'
import bands from '../src/auckland/streetscape-side-bands.js'

const {world,get,area}=district()
function* owners(size){
  const seen=new Set()
  for(const key in bands){
    const s=get(key)
    for(const p of lotLines({near:()=>[s]},s.x+600,s.z+600,615,0)){
      if(!p.sideBands)continue
      const x=Math.floor(p.x/size)*size,z=Math.floor(p.z/size)*size
      const loc=x+'_'+z
      if(seen.has(loc))continue
      seen.add(loc)
      yield [x,z]
    }
  }
}
function* approachBoxes(b,count){
  const paths=accessPaths(b,38)
  for(const route of paths)count[route.drive?'drive':'walk']++
  function box(r,kind){
    const dx=r.bx-r.ax,dz=r.bz-r.az,length=Math.hypot(dx,dz)
    if(length<.001)return
    assert(Number.isFinite(r.half))
    return {x:(r.ax+r.bx)*.5,z:(r.az+r.bz)*.5,tx:dx/length,tz:dz/length,d:length*.5,w:r.half,kind}
  }
  for(const p of paths)yield box(p,p.drive?'drive':'walk')
  for(const p of paths.garageCuts||[]){
    count.cuts++
    yield box(p,'garage cut')
  }
  for(const r of world.segments(b.cx,b.cz,b.size*.5+42)){
    if(r.flags&6)continue
    if(vehicleAccess(r)||[10,11,12,13,14,17].includes(r.k)){
      count.mapped++
      yield box(r,'mapped '+r.id)
    }
    if(r.flags&768&&usableRoad(r))for(const lane of vergeLanes(r)){
      count.verges++
      yield box(lane,'verge '+r.id)
    }
  }
  function open(d,vehicle,id){
    const dx=vehicle?2.61:1.285
    count[vehicle?'garages':'doors']++
    return {x:d.x+d.nx*dx,z:d.z+d.nz*dx,tx:d.nx,tz:d.nz,w:d.w*.5+.02,d:dx,kind:(vehicle?'garage ':'door ')+id}
  }
  for(const m of world.houses(b.cx,b.cz,b.size*.5+42,true)){
    if(!dwelling(m.r)&&m.r[6]!==9)continue
    const f=frontage(b,m)
    if(!f)continue
    for(const u of f.units||[f]){
      if(u.door)yield open(u.door,false,m.id)
      if(u.service)yield open(u.service,false,m.id)
      if(u.garage)yield open(u.garage,true,m.id)
    }
    if(f.wing?.garage)yield open(f.wing.garage,true,m.id)
  }
}

function matches({p,l,r},x,z,half,tx,tz){
  const dx=x-p.x,dz=z-p.z,t=dx*p.tx+dz*p.tz
  return Math.abs(dx*p.tz-dz*p.tx-.046)<.001&&Math.abs(tx*p.tx+tz*p.tz)>.99999&&t-half>=l-.001&&t+half<=r+.001
}
for(const level of [0,1]){
  const size=level?120:60
  const count={level,blocks:0,spans:0,solids:0,drive:0,walk:0,cuts:0,doors:0,garages:0,mapped:0,verges:0}
  const errors=[]
  for(const [x,z] of owners(size)){
    area(x+size*.5,z+size*.5,318)
    const b=new District(world,x,z,size,level,1),all=survey(b,31)
    const panels=[...secondaryScreens(b,all,accessPaths(b,15))].filter(q=>q.p.sideBands)
    if(!panels.length)continue
    count.blocks++
    count.spans+=panels.length
    const approaches=[...approachBoxes(b,count)].filter(Boolean)
    boundaries(b,all)
    const seen=new Set()
    for(const [u,v,d,w,yaw] of b.obstacles){
      if(Math.abs(w-.082)>.0001)continue
      const tx=Math.cos(yaw),tz=-Math.sin(yaw)
      const panel=panels.find(a=>matches(a,u,v,d,tx,tz))
      if(!panel)continue
      seen.add(panel)
      count.solids++
      const block={x:u,z:v,tx,tz,d,w}
      for(const a of approaches)if(overlaps(block,a,.007))errors.push({block,a})
    }
    assert.equal(seen.size,panels.length,'missing collision boxes '+level+' at '+x+','+z)
  }
  console.log(count)
  if(errors.length)console.log(errors.slice(0,4))
  assert.equal(errors.length,0)
  assert(count.solids>500)
}
