// Intersect the rounded fit with the active street, parcels and garden.
// Never reroute a path or insert a gate to admit a candidate.
import {readFileSync,writeFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {structureStamp,laneStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {sealDistance} from '../../src/auckland/road-footprint.js'
import {stepPlan} from '../../src/auckland/architecture-steps.js'
import {frontagePlan,accessPaths,forecourts,vehicleAccess,usableRoad} from '../../src/auckland/streetscape-access.js'
import {boundaryRuns,frontageFixtures} from '../../src/auckland/streetscape-fronts.js'
import {gardenGroups} from '../../src/auckland/vegetation-shrubs.js'
import {roadsideHedges} from '../../src/auckland/vegetation-frontage.js'
import {correctedTrees} from '../../src/auckland/vegetation-sites.js'
import {trunkInPath} from '../../src/auckland/vegetation-measured.js'
import {nearCut} from '../../src/auckland/streetscape-retaining.js'
import {within,nearSegment} from '../../src/auckland/world-math.js'
import {groundAt} from '../../src/auckland/streetscape-height.js'
import {parkingSurface} from '../../src/auckland/parking-surface.js'
import {lotLines} from '../../src/auckland/streetscape-lot-lines.js'
import {sharedApronStamp,houseCourts,innerCourts,stepLinks} from '../../src/auckland/streetscape-house-courts.js'
import {walkEdges} from '../../src/auckland/streetscape-walk-ends.js'
import {walking} from './inner-step-walk.mjs'

const {world,area,get}=district()
const walk=walking(world)
const [input,report,output,declined]=process.argv.slice(2)
const stats={},entries=[],pages={},rejections=[],seen=new Map()

// Measure the visible difference conservatively. Round endcaps and a
// narrow margin exclude colour that already lies under another surface.
function freshArea(world,q,b,quad){
  const strips=[...walkEdges(world,q)].map(t=>t.line).concat(accessPaths(b,3))
  const x=quad.filter((v,i)=>!(i%2)),z=quad.filter((v,i)=>i%2)
  let count=0
  const left=Math.min(...x),right=Math.max(...x),top=Math.min(...z),bottom=Math.max(...z)
  for(let i=left+.1;i<right;i+=.2)for(let j=top+.1;j<bottom;j+=.2){
    if(!within(quad,i,j))continue
    if(strips.some(p=>nearSegment(i,j,p.ax,p.az,p.bx,p.bz)<(p.half+.08)**2))continue
    count++
  }
  return count/25
}

function inspect(row){
  const [key,id,stamp,way,digest,peer,target,p,audit]=row,s=get(key)
  const matching=s.b.filter(r=>r[0]===id)
  const otherWalls=id===peer?matching:s.b.filter(r=>r[0]===peer)
  if(matching.length!==1||structureStamp(matching[0])!==stamp||
    otherWalls.length!==1||structureStamp(otherWalls[0])!==target)return 'owner'
  const street=s.r.filter(r=>r[0]===way&&laneStamp(r)===digest)
  if(!way||street.length!==1||(street[0][4]>>10&3)===2)return 'way'
  const quad=p.map((v,i)=>(i%2?s.z:s.x)+v*.1)
  const [A,B,C,D,E,F,G,H]=quad
  const x=(A+C+E+G)*.25,z=(B+D+F+H)*.25
  area(x,z,134)
  const houses=[...world.houses(x,z,60)]
  const m=houses.find(m=>m.id===id),n=houses.find(m=>m.id===peer)
  if(!m||!n)return 'house'
  const b=new District(world,x-18,z-18,36,0,1)
  const q=frontagePlan(b,m),second=m===n?q:frontagePlan(b,n)
  const a=q?.foot,partner=m===n?q?.drive:second?.foot
  for(const f of [q,second]){
    if(f?.road?.id!==way||!f.entry||f.observed||f.yard||f.entry.turn)return 'entry'
  }
  for(const approach of [a,partner]){
    if(!approach||approach.observed||approach.joined||approach.maskOnly||
      approach.gateStation!=null||approach.lawnStart!=null)return 'path'
  }
  if(a.entranceWalk!=null)return 'measured'
  // Convex clipping for a trapezoid. Reject anything intersecting the
  // widened strip even when its own centre is outside the slab.
  const edges=[]
  for(let n=0,j=6;n<8;j=n,n+=2){
    const x=quad[j],z=quad[j+1],u=quad[n]-x,v=quad[n+1]-z
    edges.push([x,z,-v/Math.hypot(u,v),u/Math.hypot(u,v)])
  }
  function cut(a,b,c,d,pad){
    let lo=0,hi=1
    for(const [x,z,u,v] of edges){
      const h=(a-x)*u+(b-z)*v+pad,w=(c-a)*u+(d-b)*v
      if(Math.abs(w)<1e-7){
        if(h<0)return false
      }else if(w>0)lo=Math.max(lo,-h/w)
      else hi=Math.min(hi,-h/w)
      if(lo>hi)return false
    }
    return true
  }
  const spot=(a,b,pad)=>cut(a,b,a,b,pad)
  function overlap(poly,k=.1,X=s.x,Z=s.z){
    if(within(poly,x-X,z-Z,k))return true
    for(let n=0,j=poly.length-2;n<poly.length;j=n,n+=2){
      if(cut(X+poly[n]*k,Z+poly[n+1]*k,X+poly[j]*k,Z+poly[j+1]*k,.09))return true
    }
    return false
  }

  function intersects(path){
    const {ax,az,bx,bz,half}=path
    const t=(path.walkEnd??.16)/Math.hypot(bx-ax,bz-az)
    return cut(ax,az,bx+(bx-ax)*t,bz+(bz-az)*t,half-.08)
  }
  if(!intersects(a)||!intersects(partner))return 'abutment'
  const other=seen.get(key)||[]
  for(const set of [houseCourts(s),innerCourts(s),stepLinks(s)]){
    if(set.some(t=>t.id===id||t.id===peer||overlap(t.p,1)))return 'prior'
  }
  if(other.some(q=>overlap(q)))return 'prior'
  for(const [k,,path] of s.a)if(k!==1&&k!==2&&overlap(path))return 'land'
  for(const [,,path] of parkingSurface(s).sites)if(overlap(path))return 'parking'
  for(const p of forecourts(world,x,z,19)){
    if(p.points){
      if(overlap(p.points.flat(),1,0,0))return 'forecourt'
    }else if(cut(p.cx,p.cz,p.cx+p.nx*p.depth,p.cz+p.nz*p.depth,p.w*.5+.53))return 'forecourt'
  }
  for(const k of [0,1,2])for(const w of lotLines(world,x,z,68,k))
    if(cut(w.ax,w.az,w.bx,w.bz,.05))return 'lot'
  for(const t of world.trees(x,z,15))if(spot(t.x,t.z,.73))return 'tree'
  for(const {x,z,tx,tz,width,length} of gardenGroups(s)){
    const t=length*.5
    if(cut(x-tx*t,z-tz*t,x+tx*t,z+tz*t,width*.5+.17))return 'shrub'
  }
  for(const {x,z,tx,tz,shift,length,depth} of roadsideHedges(s)){
    const t=length*.5
    if(cut(x-tx*t,z-tz*t,x+tx*t,z+tz*t,Math.abs(shift)+depth*.55+.18))return 'hedge'
  }

  for(const path of accessPaths(b,3)){
    if(path!==a&&path!==partner&&cut(path.ax,path.az,path.bx,path.bz,path.half+.09))return 'access'
  }
  audit.fresh=freshArea(world,q,b,quad)
  if(audit.fresh<2.52)return 'existing'
  for(const t of correctedTrees(b))if(spot(t.x,t.z,.46))return 'crown'
  for(const w of boundaryRuns(b,3))if(cut(w.ax,w.az,w.bx,w.bz,.17))return 'fence'
  for(const a of frontageFixtures(b,3))if(spot(a.x,a.z,a.r+.1))return 'post'
  const N=Math.ceil(Math.max(Math.hypot(G-E,H-F),Math.hypot(C-A,D-B))/.27)
  const M=Math.ceil(Math.max(Math.hypot(G-A,H-B),Math.hypot(C-E,D-F))/.27)
  for(let i=0;i<=N;i++){
    const X=G+(E-G)*i/N,Z=H+(F-H)*i/N
    const ax=A+(C-A)*i/N,az=B+(D-B)*i/N
    if(trunkInPath(ax,az,X,Z,.36,world))return 'stem'
    let last
    for(let j=0;j<=M;j++){
      const u=ax+(X-ax)*j/M,v=az+(Z-az)*j/M
      if(world.blocked(u,v,.22))return 'building'
      const zone=world.zone(u,v)
      if(zone!==16&&zone!==0||nearCut(world,u,v,.42))return 'grade'
      const y=groundAt(b,u,v)
      if(last!=null&&Math.abs(y-last)>.068)return 'grade'
      last=y
      if(sealDistance(world,u,v,.8)<.07||world.roadAt(u,v,.18,vehicleAccess)||
        world.roadAt(u,v,.18,a=>a.id!==way&&usableRoad(a)))return 'road'
      if(world.bridges.at(u,v,world.terrain(u,v)))return 'bridge'
    }
  }

  // Replay both walks on the original routes. Never add an entrance
  // or vehicle crossing in order to make a shared yard plausible.
  audit.probes=0
  audit.rise=0
  for(const f of new Set([q,second])){
    const st=stepPlan(world,f.m,f.f)
    if(!st||st.turn||st.flights)return 'stairs'
    const p=f.foot,{bx:x,bz:z}=p
    const {e}=st,toe=st.depth+st.count*st.run
    const len=Math.hypot(x-f.entry.x,z-f.entry.z)
    if(len<.95||nearSegment(f.entry.x,f.entry.z,p.ax,p.az,x,z)>.27**2)return 'toe'
    const trace=(u,v)=>{
      if(v<toe)return [e.cx+e.nz*st.x+e.nx*v,e.cz-e.nx*st.x+e.nz*v]
      const t=(v-toe)/len
      return [f.entry.x*(1-t)+x*t,f.entry.z*(1-t)+z*t]
    }
    const test=walk(trace,toe+len+(p.walkEnd??.16))
    if(test.blocked||!Number.isFinite(test.worst)||test.worst>.204)return 'clearance'
    audit.probes+=test.probes
    audit.rise=Math.max(audit.rise,+test.worst.toFixed(4))
  }
  // Withheld pixels can veto the whole site after registration. Never
  // optimise polygon shape, width or finish against this final check.
  const [samples,neutral,green]=audit.held
  if(!audit.consistent||green||audit.otherGreen||neutral!==samples)return 'review'
  const data=Buffer.alloc(32)
  data.writeInt32LE(audit.light<164?-id:id)
  data.writeUInt32LE(way,4)
  data.writeUInt32LE(sharedApronStamp(m.r,street[0],n.r),8)
  data.writeUInt32LE(peer,28)
  for(let j=0;j<8;j++)data.writeInt16LE(p[j],12+j*2)
  ;(pages[key]??=[]).push(data)
  entries.push(row)
  other.push(p)
  seen.set(key,other)
  return 'kept'
}
const rows=readFileSync(input,'utf8').split('\n').filter(Boolean).map(JSON.parse)

const owners=new Set()
for(const row of rows){
  if(owners.has(row[1])||owners.has(row[5]))continue
  const result=inspect(row)
  if(result==='kept'||result==='review'||result==='clearance')owners.add(row[1]).add(row[5])
  stats[result]=(stats[result]||0)+1
  if(result!=='kept')rejections.push([...row,result])
}
console.log({...stats,sheets:Object.keys(pages).length})
const audit=(file,rows)=>writeFileSync(file,rows.map(q=>JSON.stringify(q)+'\n').join(''))
audit(report,entries)
audit(declined,rejections)
const lines=Object.entries(pages).map(([key,data])=>"  '"+key+"':'"+Buffer.concat(data).toString('base64')+"'")
writeFileSync(output,`// Auckland Council aerials, 2024 Auckland LiDAR, LINZ and OpenStreetMap.
// Derived under ODbL 1.0. See scripts/auckland/shared-aprons.md.
export default {
${lines.join(',\n')}
}
`)
