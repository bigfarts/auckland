// Re-run both variants in the actual house, threshold and street planners.
// The withheld pixels are for reporting only. They never select a record.
import {readFileSync,writeFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {frontagePlan} from '../../src/auckland/streetscape-access.js'
import {stepPlan} from '../../src/auckland/architecture-steps.js'
import {laneStamp,structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {gardenStamp} from '../../src/auckland/architecture-garden-entry.js'
import corrections from '../../src/auckland/architecture-garden-data.js'

function select(r){
  const [a,b,walk]=r.checks
  if(a.garden<.65||a.inner>.24||a.wall>.31||a.rim>.45||a.green<.48||a.roof<.77||a.run<6.3)return
  if(!b){
    // There is no qualified opposite-side comparison, e.g. on a
    // narrow wall. Require a longer, greener, lower strip and visible
    // vegetation outside it. Never place a new opening on this basis.
    if(r.single&&a.run>=7&&a.roof>.86&&a.pave<=.12&&a.garden>.93&&a.green>.84&&
      a.sides>.45&&a.rim<=.13&&a.wall<=.08&&a.low>.84&&a.crest<=1.56&&walk[1]<=.1)return 0
    return
  }
  if(b.wall>.59&&b.inner>.57&&b.low>.56){
    // A strong crossing on the opposite side can support a move only
    // at the existing width and with the pedestrian opening untouched.
    const [,w,d]=r.prior,t=r.after[0][2]
    if(b.pave>.72&&b.inner>.74&&b.wall>.72&&b.rim>.69&&b.green<.16&&b.low>.78&&
      b.roof>.85&&b.crest<=1.15&&Math.abs(t-d)-.5*w>.91)return Math.round(1000*t)
    return
  }
  // Require vegetation right through the gate and up to the wall.
  // Tall objects can shade a real drive, so skip those.
  if(a.crest<=2.32&&walk[1]<=.17&&a.pave<.19&&a.garden>.87&&a.green>.79&&
    a.rim<.22&&a.wall<.11&&a.low>.72)return 0
}

const [input,out,index,log]=process.argv.slice(2)
const {world,get}=district()
const stats={},count=k=>stats[k]=(stats[k]||0)+1
const rows=[],keys=new Set()
const close=(x,y)=>Math.abs(x-y)<.002
const matches=(a,b)=>a.every((v,i)=>close(v,b[i]))
const path=q=>[q.ax,q.az,q.bx,q.bz,q.half,q.t]
const door=d=>[d.x,d.z,d.t,d.y]
const stairs=p=>p&&[p.x,p.y,p.l,p.r,p.width,p.depth,p.canopy,p.count,p.run,p.rise,p.turn,p.flush]
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function unchanged(m,q,r){
  return q?.drive&&q.foot&&q.f.garage&&q.f.door&&structureStamp(m.r)===r.stamp&&
    q.road.id===r.road&&q.f.near?.road.id===r.road&&laneStamp(q.road.r)===r.lane&&
    matches(r.wall,[q.f.front.cx,q.f.front.cz,q.f.front.nx,q.f.front.nz,q.f.front.w])&&
    matches(r.before[0],door(q.f.garage))&&matches(r.before[1],door(q.f.door))&&
    matches(r.before[2],path(q.drive))&&matches(r.before[3],path(q.foot))&&
    close(q.rim,r.before[4])&&!q.lot?.guide?.apron&&!q.lot?.guide?.trace
}
function acceptable(m,q,r){
  if(!q?.foot||q.road.id!==r.road||q.foot.joined||q.observed||q.lot?.guide?.apron||q.lot?.guide?.trace||
    !q.f.door||!matches(r.before[1],door(q.f.door))||!matches(r.before[3],path(q.foot))||
    !close(q.rim,r.before[4])||!same(r.steps,stairs(stepPlan(world,m,q.f))))return 'changedWalk'
  if(r.station){
    const g=q.f.garage,p=q.drive
    if(!g||!p||p.joined||p.side||!matches(r.after[0],door(g))||!matches(r.after[2],path(p))||
      Math.abs(p.t-q.foot.t)<p.half+q.foot.half+.08)return 'failedMove'
  }else if(q.drive||q.f.garage||!q.f.gardenFront||q.paths.some(p=>p.drive))return 'failedRetire'
}
corrections.clear()
for(const line of readFileSync(input,'utf8').trim().split('\n')){
  const [key,page]=JSON.parse(line),pending=new Map()
  for(const r of page){
    const station=select(r)
    if(station===undefined)continue
    count(station?'moves':'lawns')
    pending.set(r.id,{...r,key,station})
  }
  if(!pending.size)continue
  const s=get(key)
  world.tiles.clear()
  world.tiles.set(key,s)
  let b=new District(world,s.x,s.z,1200,0,1)
  const homes=()=>world.houses(s.x+600,s.z+600,600)
  for(const m of homes()){
    const r=pending.get(m.id)
    if(!r)continue
    const q=frontagePlan(b,m)
    if(!unchanged(m,q,r)){count('changedPlan');continue}
    r.steps=stairs(stepPlan(world,m,q.f))
    r.record=[gardenStamp(m,q.f)]
    if(r.station)r.record.push(r.station)
    corrections.set(m.id,r.record)
  }
  world.tiles.set(key,{...s,houses:undefined,houseMasks:undefined,lots:undefined})
  b=new District(world,s.x,s.z,1200,0,1)
  for(const m of homes()){
    const r=pending.get(m.id)
    if(!r?.record)continue
    const q=frontagePlan(b,m)
    const reject=acceptable(m,q,r)
    if(reject){count(reject+(r.station?'Move':''));continue}
    count(r.station?'relocated':'retired')
    count('storeys'+m.r[7])
    if(r.prior[1]>4)count('double')
    if(!r.after)count('single'+m.r[7])
    rows.push(r)
    keys.add(key)
  }
  corrections.clear()
}
rows.sort((a,b)=>a.id-b.id)
if(!rows.length||new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('Missing or duplicate owners')
const lines=rows.map(r=>'  ['+r.id+',['+r.record+']],')
writeFileSync(out,'// Derived from the Auckland surveys and OpenStreetMap. ODbL 1.0.\n'+
  '// Run scripts/auckland/register-drive-sides.mjs. ID, prior stamp, optional new bay station in mm.\n'+
  'export default new Map([\n'+lines.join('\n')+'\n])\n')
const pages=new Map()
for(const r of rows){
  if(!pages.has(r.key))pages.set(r.key,[])
  pages.get(r.key).push(r.id)
}
writeFileSync(index,'{\n'+[...pages].map(([key,ids])=>'  "'+key+'":['+ids+']').join(',\n')+'\n}\n')
if(log)writeFileSync(log,JSON.stringify(rows))
console.log({...stats,sheets:keys.size})
for(const [kind,moved,i] of [['garden',false,0],['single',false,0],['previous',true,0],['new',true,1]]){
  const counts=[0,0,0,0]
  for(const r of rows)if(!!r.station===moved&&(moved||!!r.after===(kind!=='single'))){
    r.control[i].forEach((v,k)=>counts[k]+=v)
  }
  console.log(kind,counts)
}
