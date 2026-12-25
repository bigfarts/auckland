// Apply the live door, vehicle and obstruction checks to the aerial fit.
// Ordinary concrete in a private lot has no effect on the public kerb.
import {readFileSync,writeFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {structureStamp,laneStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {finishFor} from '../../src/auckland/access-surface.js'
import {frontagePlan,accessPaths,forecourts} from '../../src/auckland/streetscape-access.js'
import {frontageFixtures,frontageFences} from '../../src/auckland/streetscape-fronts.js'
import {gardenGroups} from '../../src/auckland/vegetation-shrubs.js'
import {roadsideHedges} from '../../src/auckland/vegetation-frontage.js'
import {correctedTrees} from '../../src/auckland/vegetation-sites.js'
import {trunkInPath} from '../../src/auckland/vegetation-measured.js'
import {nearCut} from '../../src/auckland/streetscape-retaining.js'
import {within} from '../../src/auckland/world-math.js'
import {parkingSurface} from '../../src/auckland/parking-surface.js'
import {approachRecords} from '../../src/auckland/streetscape-observations.js'
import {crossingStamp,reading} from '../../src/auckland/streetscape-vehicle-survey.js'
import crossings from '../../src/auckland/streetscape-vehicle-data.js'
import {houseSurfaceStamp} from '../../src/auckland/streetscape-house-courts.js'

const [input,report,output]=process.argv.slice(2)
// Once a former side drive has been identified as grass, the active
// planner correctly omits its coordinates. Recover that reservation
// in a separate district before considering other paving on this lot.
function reservedGrass(rows){
  const {world,get}=district(),out=new Map()
  const byPage=new Map()
  for(const [key,id] of rows){
    if(!byPage.has(key))byPage.set(key,new Set())
    byPage.get(key).add(id)
  }
  for(const [key,ids] of byPage){
    const text=crossings[key]
    const keep=new Map()
    for(const {id,stamp,code} of approachRecords(text)){
      if(ids.has(id)&&reading(code).kind==='grass')keep.set(id,stamp)
    }
    if(!keep.size)continue
    delete crossings[key]
    try{
      const s=get(key)
      world.tiles.clear()
      world.tiles.set(key,s)
      const block=new District(world,s.x,s.z,1200,0,1)
      for(const id of keep.keys())out.set(id,null)
      for(const m of world.houses(block.cx,block.cz,600)){
        if(!keep.has(m.id))continue
        const plan=frontagePlan(block,m)
        if(plan?.drive?.side&&crossingStamp(plan)===keep.get(m.id))out.set(m.id,plan.drive)
      }
    }finally{crossings[key]=text}
  }
  return out
}
const candidates=readFileSync(input,'utf8').split('\n').filter(Boolean).map(JSON.parse)
const grass=reservedGrass(candidates)
const {world,get}=district()
const stats={},entries=[],pages={},seen=new Map()
function inspect(row){
  const [key,id,stamp,way,digest,p]=row,s=get(key)
  if(!(id>0&&id<=0x7fffffff&&way>0&&way<=0xffffffff))return 'range'
  // Native-resolution check found a possible inset planting bed at
  // one, and the last corner over a grass margin at the other.
  if(id===1196527||id===1176502)return 'margin'
  const street=s.r.filter(r=>r[0]===way&&laneStamp(r)===digest)
  if(street.length!==1)return 'street'
  const owners=s.b.filter(r=>r[0]===id)
  if(owners.length!==1||structureStamp(owners[0])!==stamp)return 'owner'
  const corners=[]
  for(let i=0;i<8;i+=2)corners.push([s.x+p[i]*.1,s.z+p[i+1]*.1])
  const [[ax,az],[bx,bz],,[cx,cz]]=corners
  const x=(bx+cx)*.5,z=(bz+cz)*.5
  const span=Math.hypot(bx-ax,bz-az),length=Math.hypot(cx-ax,cz-az)
  const tx=(bx-ax)/span,tz=(bz-az)/span
  const nx=-tz,nz=tx
  const U=(a,b)=>(a-ax)*tx+(b-az)*tz
  const V=(a,b)=>(a-ax)*nx+(b-az)*nz
  const point=(a,b)=>[ax+a*tx+b*nx,az+a*tz+b*nz]
  const inBox=(a,b,r=0)=>U(a,b)>-r&&V(a,b)>-r&&U(a,b)<span+r&&V(a,b)<length+r
  // Test the complete projected span, including both shoulders. An
  // approach can have its centre outside the pour but extend into it.
  function cut(a,b,c,d,r){
    let left=0,right=1
    for(const [f,end] of [[U,span],[V,length]]){
      const start=f(a,b),diff=f(c,d)-start
      if(Math.abs(diff)<1e-7){
        if(start< -r||start>end+r)return false
      }else{
        const lo=(-r-start)/diff,hi=(end+r-start)/diff
        left=Math.max(left,Math.min(lo,hi))
        right=Math.min(right,Math.max(lo,hi))
      }
    }
    return left<=right
  }
  function overlap(q,k=1,i=0,j=0){
    if(within(q,x-i,z-j,k))return true
    for(let n=0,m=q.length-2;n<q.length;m=n,n+=2)
      if(cut(i+q[m]*k,j+q[m+1]*k,i+q[n]*k,j+q[n+1]*k,.08))return true
    return false
  }
  if(grass.has(id)){
    const g=grass.get(id)
    if(!g||cut(g.ax,g.az,g.bx,g.bz,g.half+.24))return 'grass'
  }
  const other=seen.get(key)||[]
  if(other.some(poly=>overlap(poly,.1,s.x,s.z)))return 'repeat'
  world.tiles.clear()
  world.tiles.set(key,s)
  const m=[...world.houses(x,z,42)].find(m=>m.id===id)
  if(!m)return 'plan'
  const b=new District(world,x-15,z-15,30,0,1)
  const q=frontagePlan(b,m),foot=q?.foot
  if(!foot||!!q.drive!==row[9].car||q.observed||q.yard||q.road.r!==street[0]||q.paths.length!==(q.drive?2:1)||
    foot.lawnStart!=null||foot.entranceWalk!=null||foot.observed||foot.joined)return 'path'
  for(const [a,c] of corners){
    const u=(a-q.x)*q.tx+(c-q.z)*q.tz,v=(a-q.x)*q.nx+(c-q.z)*q.nz
    if(v<Math.max(q.rim,q.path+.65,2.04)+.19)return 'setback'
    if(q.lot&&(u<q.lot.left+.096||u>q.lot.right-.096))return 'side'
  }
  if(!q.drive&&!q.lot&&!cut(foot.ax,foot.az,foot.bx,foot.bz,foot.half+.05))return 'separate'
  let chip=row[9].rgb[1]<164
  if(q.drive){
    const finish=finishFor(q.drive)
    if(finish.strips||finish.kind>1)return 'material'
    chip=finish.kind===1
    const car=q.drive
    if(car.side||car.joined||car.observed||car.maskOnly||car.grassCentre||car.slot||
      car.courtLane||car.pad||car.landing||car.slab||car.fullPaving||car.driveTone)return 'drive'
    if(!cut(car.ax,car.az,car.bx,car.bz,car.half-.12))return 'separate'
  }
  for(const a of accessPaths(b,2)){
    if(a===foot||a===q.drive)continue
    if(cut(a.ax,a.az,a.bx,a.bz,a.half+.26))return 'access'
  }
  for(const [,,path] of parkingSurface(s).sites)if(overlap(path,.1,s.x,s.z))return 'parking'
  for(const p of forecourts(world,x,z,16)){
    if(p.points){
      if(overlap(p.points.flat()))return 'forecourt'
    }else if(cut(p.cx,p.cz,p.cx+p.nx*p.depth,p.cz+p.nz*p.depth,p.w*.5+.53))return 'forecourt'
  }
  for(const t of world.trees(x,z,14))if(inBox(t.x,t.z,.71))return 'tree'
  for(const {x,z,tx,tz,width,length} of gardenGroups(s)){
    const t=length*.5
    if(cut(x-tx*t,z-tz*t,x+tx*t,z+tz*t,width*.5+.12))return 'shrub'
  }
  for(const {x,z,tx,tz,shift,length,depth} of roadsideHedges(s)){
    const t=length*.5
    if(cut(x-tx*t,z-tz*t,x+tx*t,z+tz*t,Math.abs(shift)+depth*.55+.16))return 'hedge'
  }
  if(trunkInPath(...point(span*.5,0),...point(span*.5,length),span*.5+.29,world))return 'stem'
  for(const f of frontageFences(b,3))if(cut(f.ax,f.az,f.bx,f.bz,.238))return 'fence'
  for(const f of frontageFixtures(b,3))if(inBox(f.x,f.z,f.r+.16))return 'fixture'
  const rows=Math.ceil(length/.62),cols=Math.ceil(span/.62)
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
    const [u,v]=point(span*j/cols,length*i/rows)
    if(world.blocked(u,v,.241,o=>o.id!==id))return 'building'
    if(world.zone(u,v)!==16||nearCut(world,u,v,.511))return 'zone'
    if(world.roadAt(u,v,.47,r=>!(r.flags&6)))return 'road'
    if(world.bridges.at(u,v,world.terrain(u,v)))return 'bridge'
  }
  for(const tree of correctedTrees(b))if(inBox(tree.x,tree.z,.31))return 'crown'
  const data=Buffer.alloc(28)
  data.writeInt32LE(chip?-id:id)
  data.writeUInt32LE(way,4)
  data.writeUInt32LE(houseSurfaceStamp(m.r,street[0]),8)
  for(let i=0;i<p.length;i++)data.writeInt16LE(p[i],12+2*i)
  ;(pages[key]??=[]).push(data)
  entries.push(row)
  other.push(p)
  seen.set(key,other)
  return 'kept'
}
for(const row of candidates){
  const result=inspect(row)
  stats[result]=(stats[result]||0)+1
}
console.log({...stats,sheets:Object.keys(pages).length})
writeFileSync(report,entries.map(p=>JSON.stringify(p)+'\n').join(''))
const lines=Object.entries(pages).map(([key,data])=>"  '"+key+"':'"+Buffer.concat(data).toString('base64')+"'")
writeFileSync(output,`// Auckland Council aerials, 2024 Auckland LiDAR, LINZ and OpenStreetMap.
// See scripts/auckland/house-courts.md and register-house-courts.mjs.
export default {
${lines.join(',\n')}
}
`)
