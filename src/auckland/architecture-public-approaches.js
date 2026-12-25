// Fill short gaps between mapped public entrances and the walking
// network. The measured paths and the street continue over this paint,
// so the edge of a covered porch cannot replace a kerb or a traffic lane.
import {clamp} from './world.js'
import {edges,corners} from './roofs.js'
import {bandSite} from './architecture-bandstands-plan.js'
import {publicShell} from './architecture-public-data.js'
import {ficklingID} from './architecture-link-fickling-plan.js'
import {publicPlan} from './architecture-public-plan.js'
import {retailWalk} from './architecture-walk.js'
import {trunkInPath} from './vegetation-measured.js'
import {vergeLanes,usableRoad,vehicleAccess} from './streetscape-verge.js'
import {bridgeClearances} from './archive.js'
import {landmark} from './architecture-landmarks.js'
import {stationDrive} from './architecture-public-drives.js'

const bySheet=new WeakMap(),byBuilding=new WeakMap()
const foot=r=>r.k>=10&&r.k<=14&&!(r.flags&6)
const toWorld=(g,u,v)=>[g.x+g.nz*u+g.nx*v,g.z-g.nx*u+g.nz*v]
function atDoor(p){
  const {door:{e,t},old,use}=p,{nx,nz}=e
  const motor=use==='station'&&e.w>=3.09
  const x=e.cx+e.nz*t,z=e.cz-e.nx*t
  // Where the wing is asymmetric its apron is off centre on the wall.
  if(motor){
    const d=stationDrive(p.id)
    const u=d?(d.ax-e.cx)*e.nz-(d.az-e.cz)*e.nx:0
    return {x:e.cx+u*e.nz,z:e.cz-u*e.nx,nx,nz,motor,
      half:Math.min(13.52,.5*e.w-.147-Math.abs(u)),step:1.427}
  }
  const broad=!old&&(use==='library'||use==='hall'||use==='theatre'||use==='recreation')
  const half=Math.min(.5*e.w-Math.abs(t)-.064,broad?2.294:old?1.354:1.704)
  return {x,z,nx,nz,motor,half,step:old?.943:broad?1.485:1.189}
}
function link(g,x,z,edge,kind,variants){
  const u=(x-g.x)*g.nz-(z-g.z)*g.nx
  const v=(x-g.x)*g.nx+(z-g.z)*g.nz
  if(v<.212)return
  const motor=g.motor
  const span=Math.hypot(u,v),forward=v/span
  const far=motor?19.5:kind==='verge'?12.5:10.5
  if(span>far+edge||forward<(motor?.819:.409))return
  const reach=clamp(span-edge+.287,.212,span)/span
  const half=motor?g.half:Math.min(g.half,.793)
  const limit=motor?2.771:Math.min(4.55,.482+v*.876)
  if(Math.abs(u)*reach>limit)return
  // Prefer actual footways over hypothetical paths across a lawn, and
  // align a fire appliance run with a known access drive or street.
  const score=span*reach+(1-forward)*5.32+(kind==='drive'&&!motor?3.846:kind==='verge'?.86:0)
  variants.push({u:u*reach,v:v*reach,half,kind,score})
}
function targets(g,world){
  const choices=[]
  const motor=g.motor
  const x=g.x+.618*g.nx,z=g.z+.618*g.nz
  for(const r of world.segments(x,z,22.5)){
    if(!(r.flags&6)&&(foot(r)||vehicleAccess(r))){
      if(motor&&foot(r))continue
      const t=clamp((x-r.ax)*r.tx+(z-r.az)*r.tz,0,r.len)
      link(g,r.ax+r.tx*t,r.az+r.tz*t,r.half,foot(r)?'path':'drive',choices)
    }else if(usableRoad(r)&&r.flags&128){
      if(motor){
        const t=(x-r.ax)*r.tx+(z-r.az)*r.tz
        if(t<-.14||t>r.len+.14||Math.abs(r.tz*g.nx-r.tx*g.nz)<.832)continue
        link(g,r.ax+r.tx*t,r.az+r.tz*t,r.half+.148,'street',choices)
      }else for(const f of vergeLanes(r)){
        const dx=f.bx-f.ax,dz=f.bz-f.az
        const t=clamp(((x-f.ax)*dx+(z-f.az)*dz)/Math.max(.01,dx*dx+dz*dz),0,1)
        link(g,f.ax+dx*t,f.az+dz*t,f.half,'verge',choices)
      }
    }
  }
  return choices.sort((a,b)=>a.score-b.score)
}
function clear(m,g,target,world){
  const {u,v,half}=target
  const count=Math.max(2,Math.ceil(Math.hypot(u,v)/.774))
  const origin=world.terrain(g.x,g.z)
  const [x,z]=toWorld(g,u,v),end=world.terrain(x,z)
  if(Math.abs(end-origin)>Math.max(.25,v*(g.motor?.119:.181)))return false
  if(trunkInPath(g.x,g.z,x,z,half-.061,world))return false
  for(let i=1;i<=count;i++){
    const t=i/count
    const width=g.motor?half:half*.892
    for(const side of g.motor?[-1,-.5,0,.5,1]:[-1,0,1]){
      const [X,Z]=toWorld(g,u*t+side*width,v*t)
      const h=world.terrain(X,Z)
      if(!Number.isFinite(h)||h<.031||Math.abs(h-(origin+(end-origin)*t))>(g.motor?.598:.371))return false
      if(world.blocked(X,Z,.223,n=>i>1&&t*v>.447||n.id!==m.id))return false
      const crossing=world.roadAt(X,Z,1.448,usableRoad)
      if(crossing&&crossing.d<crossing.road.half-.121&&!g.motor)return false
    }
  }
  return true
}
function plan(b,m){
  const {r,id}=m
  if(id===3973022||id===3973296)return
  if(bridgeClearances.has(id)||landmark(m.x,m.z,id))return
  const walk=retailWalk(m,b.region)
  if(walk.cover||walk.fronts)return
  const lines=walk.lines||edges(corners(r[1],m.s))
  const p=publicPlan(b,m,lines,walk)
  if(!p?.door||p.branch&&p.branch!=='devonport')return
  const g=atDoor(p)
  if(g.half<.475)return
  const crossing=g.motor&&stationDrive(m.id)
  if(crossing&&Math.hypot(g.x-crossing.ax,g.z-crossing.az)<.125){
    const dx=crossing.bx-g.x,dz=crossing.bz-g.z
    const u=dx*g.nz-dz*g.nx,v=dx*g.nx+dz*g.nz
    const half=Math.min(g.half,crossing.half)
    return {...g,u,v,width:crossing.half,half,kind:'street',id:m.id}
  }
  const choices=targets(g,b.region)
  for(const variant of choices){
    if(!clear(m,g,variant,b.region))continue
    const {u,v,half,kind}=variant
    return {...g,u,v,width:half,kind}
  }
  // A shallow landing remains useful where the OSM path stops far from
  // the building or the existing trees prevent a direct connection.
  const v=Math.min(g.step,p.door.room+.04)
  if(v<.401||!clear(m,g,{u:0,v,half:g.half},b.region))return
  return {...g,u:0,v,width:g.half,kind:'landing'}
}
export function publicApproach(b,m){
  if(m.id===ficklingID||!publicShell(m.r)||bandSite(m.r))return
  if(byBuilding.has(m))return byBuilding.get(m)
  const p=plan(b,m)
  const {s}=m
  if(m.a>s.x+37&&m.c<s.x+1163&&m.b>s.z+37&&m.d<s.z+1163)byBuilding.set(m,p)
  return p
}
export function* publicPaths(b){
  const {region,cx,cz}=b,half=b.size*.5+25
  for(const s of region.near(cx,cz,half+142)){
    let sites=bySheet.get(s)
    if(!sites){
      sites=[]
      for(const m of region.houses(s.x+600,s.z+600,600)){
        if(m.s===s&&publicShell(m.r))sites.push(m)
      }
      bySheet.set(s,sites)
    }
    for(const m of sites){
      if(m.a>cx+half||m.b>cz+half||m.c<cx-half||m.d<cz-half)continue
      const p=publicApproach(b,m)
      if(p)yield p
    }
  }
}
function approachPaint(g,p,detailed){
  const {x,z,nx,nz,u,v,half,width}=p
  const cover=Math.min(v,p.step)
  g.save()
  g.transform(nz,-nx,nx,nz,x,z)
  if(p.id===3710196){
    // The pedestrian entrance is on the lower wing, one metre behind
    // the adjoining concrete run at Laingholm.
    g.fillStyle='#00edff'
    g.fillRect(-11.971,-1.276,9.914,v-1.587)
    g.fillRect(-9.631,v-3.143,7.622,2.633)
  }
  if(p.id===3721942){
    // Separate footway from the east door onto Dominion Road.
    g.fillStyle='#06c400'
    g.fillRect(12.591,-.11,2.486,6.387)
    g.fillStyle='#24c400'
    for(let j=1;j<4;j++)g.fillRect(12.591,1.603*j,2.486,.036)
  }
  g.fillStyle=p.motor?'#03c400':'#06c400'
  g.fillRect(-half,-.121,half*2,cover+.131)
  if(v>cover||p.kind!=='landing'){
    const w=width
    const start=p.motor?half:w
    g.beginPath()
    g.moveTo(-start,0)
    g.lineTo(start,0)
    g.lineTo(u+w,v)
    g.lineTo(u-w,v)
    g.closePath()
    g.fill()
    if(detailed){
      g.fillStyle='#24c400'
      const n=Math.max(1,Math.round(v/(p.motor?3.721:1.543)))
      for(let i=1;i<n;i++){
        const breadth=start+(w-start)*i/n
        g.fillRect(u*i/n-breadth,v*i/n-.018,breadth*2,.036)
      }
      if(p.motor){
        const count=Math.ceil(2*half/4.612)
        g.transform(1,0,u/v,1,0,0)
        for(let i=1;i<count;i++)g.fillRect(-half+2*half*i/count-.018,-.081,.036,v)
      }
    }
  }
  g.restore()
}
export function paintApproaches(g,b){
  for(const p of publicPaths(b))approachPaint(g,p,!b.level||b.size<120)
}
