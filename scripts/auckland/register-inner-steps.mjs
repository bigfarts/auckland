// Intersect the rounded fit with the active street, parcels and garden.
// Never reroute a path or insert a gate to admit a candidate.
import {readFileSync,writeFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {structureStamp,laneStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {frontage} from '../../src/auckland/architecture-front.js'
import {stepPlan,stoopHeight} from '../../src/auckland/architecture-steps.js'
import {frontagePlan,accessPaths,forecourts,usableRoad} from '../../src/auckland/streetscape-access.js'
import {boundaryRuns,frontageFixtures} from '../../src/auckland/streetscape-fronts.js'
import {gardenGroups} from '../../src/auckland/vegetation-shrubs.js'
import {roadsideHedges} from '../../src/auckland/vegetation-frontage.js'
import {correctedTrees} from '../../src/auckland/vegetation-sites.js'
import {trunkInPath} from '../../src/auckland/vegetation-measured.js'
import {nearCut} from '../../src/auckland/streetscape-retaining.js'
import {within} from '../../src/auckland/world-math.js'
import {groundAt} from '../../src/auckland/streetscape-height.js'
import {parkingSurface} from '../../src/auckland/parking-surface.js'
import {lotLines} from '../../src/auckland/streetscape-lot-lines.js'
import {houseSurfaceStamp,houseCourts,innerCourts} from '../../src/auckland/streetscape-house-courts.js'
import {walking} from './inner-step-walk.mjs'

const {world,area,get}=district()
const walk=walking(world)
const [input,report,output,declined,option]=process.argv.slice(2)
const links=option==='--links'
const stats={},entries=[],pages={},rejections=[],seen=new Map()

function inspect(row){
  const [key,id,stamp,way,digest,p,audit]=row,s=get(key)
  const matching=s.b.filter(r=>r[0]===id)
  if(matching.length!==1||structureStamp(matching[0])!==stamp)return 'owner'
  const street=way?s.r.filter(r=>r[0]===way&&laneStamp(r)===digest):[]
  if(way&&(street.length!==1||(street[0][4]>>10&3)===2))return 'way'
  const quad=p.map((v,i)=>(i%2?s.z:s.x)+v*.1)
  const [A,B,C,D,E,F,G,H]=quad
  const x=(A+C+E+G)*.25,z=(B+D+F+H)*.25
  area(x,z,126)
  const m=[...world.houses(x,z,42)].find(m=>m.id===id)
  if(!m)return 'house'
  const b=new District(world,x-17,z-17,34,0,1)
  const q=frontagePlan(b,m),f=q?.f||frontage(b,m)
  const st=stepPlan(world,m,f)
  if(!f?.door||q?.paths.length||q?.yard||q?.observed||!st||st.turn||st.flights)return 'entry'
  const {e}=st
  const toe=st.depth+st.run*st.count
  const point=(u,v)=>[e.cx+e.nz*(u+st.x)+e.nx*v,e.cz-e.nx*(u+st.x)+e.nz*v]
  const along=(x,z)=>(x-e.cx)*e.nz-(z-e.cz)*e.nx-st.x
  const r=along(E,F),l=along(G,H)
  if(!within(quad,...point(0,toe))||!links&&(r<.61||l>-.61))return 'alignment'
  if(links&&(!way||!within(quad,...point(-.44,toe))||!within(quad,...point(.44,toe))))return 'toe'
  // An adjacent roll-up opening is independent of this survey. Do not
  // pave a slice of it, nor infer a vehicle route from a foot connection.
  const g=f.garage
  if(g&&audit.start<0){
    const left=g.t-st.x-g.w*.5,right=left+g.w
    const low=links?along(A,B):l,high=links?along(C,D):r
    if(left<high&&right>low&&(left<low-.12||right>high+.12||audit.kind===12))return 'partial'
  }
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
  const other=seen.get(key)||[]
  if(links&&innerCourts(s).some(t=>t.id===id||overlap(t.p,1)))return 'existing'
  if(houseCourts(s).some(t=>t.id===id||overlap(t.p,1))||other.some(q=>overlap(q)))return 'prior'
  for(const [k,,path] of s.a)if(k!==1&&k!==2&&overlap(path))return 'land'
  for(const [,,path] of parkingSurface(s).sites)if(overlap(path))return 'parking'
  for(const p of forecourts(world,x,z,19)){
    if(p.points){
      if(overlap(p.points.flat(),1,0,0))return 'forecourt'
    }else if(cut(p.cx,p.cz,p.cx+p.nx*p.depth,p.cz+p.nz*p.depth,p.w*.5+.53))return 'forecourt'
  }
  for(const k of [0,1,2])for(const w of lotLines(world,x,z,68,k))
    if(cut(w.ax,w.az,w.bx,w.bz,.08))return 'lot'
  for(const t of world.trees(x,z,15))if(spot(t.x,t.z,.73))return 'tree'
  for(const {x,z,tx,tz,width,length} of gardenGroups(s)){
    const t=length*.5
    if(cut(x-tx*t,z-tz*t,x+tx*t,z+tz*t,width*.5+.17))return 'shrub'
  }
  for(const {x,z,tx,tz,shift,length,depth} of roadsideHedges(s)){
    const t=length*.5
    if(cut(x-tx*t,z-tz*t,x+tx*t,z+tz*t,Math.abs(shift)+depth*.55+.18))return 'hedge'
  }
  for(const a of accessPaths(b,3)){
    if(cut(a.ax,a.az,a.bx,a.bz,a.half+.26))return 'access'
  }
  // Check the full abutment, including ends, against the exact
  // archived polyline. Short cut-offs, bends and other ways fail.
  const span=Math.max(Math.hypot(G-E,H-F),links?Math.hypot(C-A,D-B):0)
  const N=Math.ceil(span/.28)
  for(let i=0;i<=N;i++){
    const X=G+(E-G)*i/N,Z=H+(F-H)*i/N
    if(way){
      const hit=world.roadAt(X,Z,.01,a=>a.r===street[0])
      if(!hit||hit.d>hit.road.half-.079||hit.d<hit.road.half-(links ? .69 : .41))return 'abutment'
    }
    const ax=A+(C-A)*i/N,az=B+(D-B)*i/N
    if(trunkInPath(ax,az,X,Z,.36,world))return 'stem'
    const M=Math.ceil(Math.hypot(X-ax,Z-az)/.37)
    for(let j=0;j<=M;j++){
      const u=ax+(X-ax)*j/M,v=az+(Z-az)*j/M
      const outward=(u-e.cx)*e.nx+(v-e.cz)*e.nz
      if(world.blocked(u,v,.221,t=>outward>.28||t.id!==id))return 'building'
      if(world.zone(u,v)!==16||nearCut(world,u,v,.53))return 'grade'
      if(world.roadAt(u,v,.36,a=>a.r!==street[0]&&!(a.flags&6))||
        world.roadAt(u,v,2.74,usableRoad))return 'road'
      if(world.bridges.at(u,v,world.terrain(u,v)))return 'bridge'
    }
  }
  // Trace the walking line from the last tread to the outer edge.
  // An unconnected patio ends strictly within the measured ground.
  const limit=((G-e.cx)*e.nx+(H-e.cz)*e.nz)*r-((E-e.cx)*e.nx+(F-e.cz)*e.nz)*l
  // A short walk can approach at an angle. Its centre stays on
  // the steps to the final tread, then meets the centre of the join.
  const end=links?((G+E-2*e.cx)*e.nx+(H+F-2*e.cz)*e.nz)*.5:limit/(r-l)
  const count=Math.ceil((end-toe)/.14)
  const course=links?(u,v)=>point(u+(r+l)*.5*Math.max(0,v-toe)/(end-toe),v):point
  let last=stoopHeight(world,m,...point(0,toe-.06))
  if(last==null||count<7||st.count&&Math.abs(st.rise)>.214)return 'step'
  for(let i=1;i<=count;i++){
    const [x,z]=course(0,toe+(end-toe)*i/count)
    const h=groundAt(b,x,z)+.132
    if(world.blocked(x,z,.33)||Math.abs(h-last)>.214)return 'walk'
    last=h
  }
  for(const t of correctedTrees(b))if(spot(t.x,t.z,.36))return 'crown'
  for(const w of boundaryRuns(b,3))if(cut(w.ax,w.az,w.bx,w.bz,.273))return 'fence'
  for(const a of frontageFixtures(b,3))if(spot(a.x,a.z,a.r+.19))return 'post'
  const test=walk(course,end-(way ? .03 : .22))
  if(test.blocked||!Number.isFinite(test.worst)||test.worst>.204)return 'clearance'
  audit.probes=test.probes
  audit.rise=+test.worst.toFixed(4)
  // Withheld pixels can veto the whole site after registration. Never
  // optimise polygon shape, width or finish against this final check.
  const [samples,neutral,green]=audit.held
  if(green||neutral<samples*.75)return 'review'
  const data=Buffer.alloc(28)
  data.writeInt32LE(audit.light<164?-id:id)
  data.writeUInt32LE(way,4)
  data.writeUInt32LE(houseSurfaceStamp(m.r,street[0]),8)
  for(let j=0;j<8;j++)data.writeInt16LE(p[j],12+j*2)
  ;(pages[key]??=[]).push(data)
  entries.push(row)
  other.push(p)
  seen.set(key,other)
  return 'kept'
}
const rows=readFileSync(input,'utf8').split('\n').filter(Boolean).map(JSON.parse)
// 15 cm image controls. Retain the planter, split surface and
// narrow planted strip even if a different candidate later qualifies.
const owners=new Set([3782103,3815459,4194492])
// In the 15 cm control the last tread would face a narrow strip
// beside a vehicle and trampoline. The pavement edge is unresolved.
if(links)owners.add(4220590)
for(const row of rows){
  if(owners.has(row[1]))continue
  const result=inspect(row)
  if(result==='kept'||result==='review'||result==='clearance')owners.add(row[1])
  stats[result]=(stats[result]||0)+1
  if(result!=='kept')rejections.push([...row,result])
}
console.log({...stats,sheets:Object.keys(pages).length})
const audit=(file,rows)=>writeFileSync(file,rows.map(q=>JSON.stringify(q)+'\n').join(''))
audit(report,entries)
audit(declined,rejections)
const lines=Object.entries(pages).map(([key,data])=>"  '"+key+"':'"+Buffer.concat(data).toString('base64')+"'")
writeFileSync(output,`// Auckland Council aerials, 2024 Auckland LiDAR, LINZ and OpenStreetMap.
// Derived under ODbL 1.0. See scripts/auckland/${links?'step-links':'inner-steps'}.md.
export default {
${lines.join(',\n')}
}
`)
