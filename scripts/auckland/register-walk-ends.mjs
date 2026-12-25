// Check the whole proposed margin in an active district. A road or gate
// terminating a short walk has priority over a similar coloured surface.
import {readFileSync,writeFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {nearSegment} from '../../src/auckland/world-math.js'
import {stepPlan} from '../../src/auckland/architecture-steps.js'
import {sealDistance} from '../../src/auckland/road-footprint.js'
import {frontagePlan,accessPaths,vehicleAccess} from '../../src/auckland/streetscape-access.js'
import {boundaryRuns,frontageFixtures} from '../../src/auckland/streetscape-fronts.js'
import {walkEdges,edgeStamp,overlap} from '../../src/auckland/streetscape-walk-ends.js'
import {footStation} from '../../src/auckland/streetscape-foot-gates.js'
import {walkSignature} from '../../src/auckland/streetscape-entrance-walks.js'
import {nearCut} from '../../src/auckland/streetscape-retaining.js'
import {lotLines} from '../../src/auckland/streetscape-lot-lines.js'
import {groundAt} from '../../src/auckland/streetscape-height.js'
import {gardenGroups} from '../../src/auckland/vegetation-shrubs.js'
import {roadsideHedges} from '../../src/auckland/vegetation-frontage.js'
import {correctedTrees} from '../../src/auckland/vegetation-sites.js'
import {trunkInPath} from '../../src/auckland/vegetation-measured.js'
import {walking} from './inner-step-walk.mjs'

const [input,report,output,rejected]=process.argv.slice(2)
const {world:w,get,area}=district(),walk=walking(w)

function inspect(row){
  const [key,id,stamp,cm,X,Z,tx,tz,half,gap,road,target,kind,audit]=row
  const s=get(key),x=s.x+X,z=s.z+Z,end=cm*.01
  area(x,z,155)
  const m=[...w.houses(x,z,60)].find(t=>t.id===id)
  if(!m||s.b.filter(r=>r[0]===id).length!==1)return 'owner'
  const b=new District(w,x-18,z-18,36,0,1)
  const q=frontagePlan(b,m),p=q?.foot
  if(!p||q.road.id!==road||!q.entry||q.observed||p.observed||p.joined||q.entry.turn)return 'path'
  if(footStation(q)!=null)return 'gate'
  const h=walkSignature(q)
  if(![...walkEdges(w,q)].some(({r,line})=>r.id===target&&r.k===kind&&
      edgeStamp(h,r,line)===stamp&&overlap(p,line,end)))return 'edge'
  const A=x+tx*end,B=z+tz*end
  const near=(u,v,d)=>nearSegment(u,v,x,z,A,B)<(d+half)**2
  if(trunkInPath(x,z,A,B,half+.14,w))return 'stem'
  for(const tree of correctedTrees(b))if(near(tree.x,tree.z,.54))return 'tree'
  for(const v of frontageFixtures(b,4))if(near(v.x,v.z,v.r+.12))return 'post'
  const walls=boundaryRuns(b,4)
  const paths=accessPaths(b,4).filter(a=>a!==p&&!a.porch)
  const parcels=[0,1,2].flatMap(t=>[...lotLines(w,x,z,36,t)])
  const hedges=[...gardenGroups(s),...roadsideHedges(s)]
  for(let k=-3;k<=3;k++){
    const d=half*k/3
    let last
    for(let j=0;j<=16;j++){
      const v=end*j/16,u=x+tx*v+tz*d,o=z+tz*v-tx*d
      const close=(a,r)=>nearSegment(u,o,a.ax,a.az,a.bx,a.bz)<r*r
      if(w.blocked(u,o,.19)||w.bridges.at(u,o,w.terrain(u,o)))return 'building'
      if(sealDistance(w,u,o,1)<.23||w.roadAt(u,o,.21,vehicleAccess))return 'road'
      if(walls.some(a=>close(a,.17)))return 'wall'
      if(parcels.some(a=>close(a,.071)))return 'lot'
      if(paths.some(a=>close(a,a.half+.1)))return 'drive'
      for(const a of hedges){
        const i=a.length*.5,dx=a.tx*i,dz=a.tz*i
        const r=a.width*.5||Math.abs(a.shift)+a.depth*.55
        if(nearSegment(u,o,a.x-dx,a.z-dz,a.x+dx,a.z+dz)<(r+.17)**2)return 'hedge'
      }
      const y=groundAt(b,u,o)
      if(last!=null&&Math.abs(last-y)>.066||nearCut(w,u,o,.36))return 'grade'
      last=y
    }
  }
  // Check from the porch down the unmodified approach, then through
  // the observed join. Leave the old finish in place for this check.
  const st=stepPlan(w,m,q.f)
  if(!st||st.turn||st.flights)return 'stairs'
  const {e}=st,toe=st.depth+st.count*st.run
  const len=Math.hypot(x-q.entry.x,z-q.entry.z)
  if(len<.95||nearSegment(q.entry.x,q.entry.z,p.ax,p.az,x,z)>.27**2)return 'toe'
  const trace=(u,v)=>{
    if(v<toe)return [e.cx+e.nz*st.x+e.nx*v,e.cz-e.nx*st.x+e.nz*v]
    if(v<toe+len){
      const t=(v-toe)/len
      return [q.entry.x*(1-t)+x*t,q.entry.z*(1-t)+z*t]
    }
    return [x+tx*(v-toe-len),z+tz*(v-toe-len)]
  }
  const result=walk(trace,toe+len+end)
  if(result.blocked||!Number.isFinite(result.worst)||result.worst>.204)return 'clearance'
  audit.probes=result.probes
  audit.rise=+result.worst.toFixed(4)
  const [n,clear,green]=audit.held
  if(!n||clear!==n||green)return 'review'
  return 'kept'
}

const pages={},accepted=[],declined=[],stats={}
for(const row of readFileSync(input,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse)){
  const reason=inspect(row)
  stats[reason]=(stats[reason]||0)+1
  if(reason!=='kept'){declined.push([...row,reason]);continue}
  accepted.push(row)
  const [key,id,stamp,cm]=row
  const bytes=Buffer.alloc(12)
  bytes.writeIntLE(id,0,6)
  bytes.writeUInt32LE(stamp,6)
  bytes.writeUInt16LE(cm,10)
  ;(pages[key]??=[]).push(bytes)
}
console.log({...stats,sheets:Object.keys(pages).length})
const log=(path,rows)=>writeFileSync(path,rows.map(r=>JSON.stringify(r)+'\n').join(''))
log(report,accepted)
log(rejected,declined)
const lines=Object.entries(pages).map(([key,rows])=>"  '"+key+"':'"+Buffer.concat(rows).toString('base64')+"'")
writeFileSync(output,`// Auckland Council imagery, Auckland LiDAR and OpenStreetMap, ODbL 1.0.
// See scripts/auckland/walk-ends.md.
export default {
${lines.join(',\n')}
}
`)
