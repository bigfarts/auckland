// Publish only the complete, mutually compatible profiles that pass
// the same graph, terrain, paint and approach queries as the viewer.
import {readFileSync,writeFileSync} from 'node:fs'
import {approachRecords} from '../../src/auckland/streetscape-observations.js'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {Region} from '../../src/auckland/world.js'
import {sealDistance} from '../../src/auckland/road-footprint.js'
import {measuredStems,trunkInPath} from '../../src/auckland/vegetation-measured.js'
import {footwayOffset,vergeLanes,sidePath} from '../../src/auckland/streetscape-verge.js'
import {streetFootway,walkingPoint} from '../../src/auckland/streetscape-walkway.js'
import {walkLines} from '../../src/auckland/streetscape-sections.js'
import {widthWalk} from '../../src/auckland/streetscape-widths.js'
import {centreStrokes} from '../../src/auckland/streetscape-centre.js'
import {frontagePlan} from '../../src/auckland/streetscape-access.js'
import observations from '../../src/auckland/streetscape-vehicle-data.js'
import aprons from '../../src/auckland/architecture-lane-apron-data.js'
import approaches from '../../src/auckland/architecture-entry-bays.js'
import bays from '../../src/auckland/architecture-driveway-data.js'
import {lanePlans} from '../../src/auckland/architecture-lane-data.js'
import {fieldPlans} from '../../src/auckland/architecture-field-data.js'
import {groundPlans} from '../../src/auckland/architecture-ground-data.js'
import {pavingPlans} from '../../src/auckland/architecture-paving-data.js'
import {garagePlans} from '../../src/auckland/architecture-garage-row-data.js'
import {fitLocalRoads} from '../../src/auckland/streetscape-road-fit.js'
import survey from '../../src/auckland/streetscape-road-fit-data.js'

const drafts=JSON.parse(readFileSync(process.argv[2],'utf8'))
const output=new URL('../../src/auckland/streetscape-road-fit-data.js',import.meta.url)
const {world:prior,get}=district()
const world=new Region()
for(const k of ['transport','motorways','bridges'])world[k]=prior[k]
// Read the uncorrected copy on subsequent runs.
for(const key of Object.keys(survey))delete survey[key]

const registered=new Set([...aprons.values(),...bays.values(),...approaches.values()].map(r=>r[1]))
for(const row of Object.values(lanePlans).flat())registered.add(row[4])
for(const group of [pavingPlans,groundPlans,fieldPlans,garagePlans])for(const row of Object.values(group).flat())registered.add(row[3])

function combine(rows){
  const lanes=[],rings=new Map()
  for(const [id,stamp,width,p,edits] of rows){
    lanes.push([id,stamp,width,p])
    for(const [a,b,n,h,runs] of edits){
      const k=a+':'+b
      if(!rings.has(k))rings.set(k,[a,b,n,h,[]])
      rings.get(k)[4].push(...runs)
    }
  }
  for(const [,,,,runs] of rings.values()){
    runs.sort((a,b)=>b[0]-a[0])
    for(let i=1;i<runs.length;i++)if(runs[i][0]+runs[i][1]>=runs[i-1][0])return
  }
  return [lanes,[...rings.values()]]
}

function inspect(key,plan){
  if(!plan)return
  const s=get(key),x=s.x+600,z=s.z+600
  const t={...s,c:structuredClone(s.c),r:s.r.map(r=>r.slice()),segments:null,houses:null,lots:null,retaining:undefined}
  if(!fitLocalRoads(t,s.i,s.j,plan))return
  prior.tiles.clear()
  prior.tiles.set(key,s)
  world.tiles.clear()
  world.tiles.set(key,t)
  const ids=new Set(plan[0].map(a=>a[0]))
  const here=q=>ids.has(q.id)
  const stats={length:0,moved:0,adjusted:0,widths:0,walk:0,fronts:0,drives:0,paint:0,step:0,height:0}
  for(const [id,,width] of plan[0]){
    if(registered.has(id))return
    const r=s.r.find(q=>q[0]===id)
    if(r[2]!==width)stats.widths++
    for(const side of [1,-1]){
      const gap=footwayOffset(r,side)
      if(widthWalk(id*side)||Math.abs(gap-2.23)>.001||walkLines(id,r[7],s.x,s.z,side*(r[2]*.005+gap)))return
    }
  }
  function encroaches(x,z,limit=.16){
    const d=sealDistance(world,x,z,2)
    return d<limit&&d<sealDistance(prior,x,z,2)-.05
  }
  for(const [kind,u,v] of s.p)if([3,4,11,15,16,20,22,23,24,25,26,27,29,45,55].includes(kind)&&
      encroaches(s.x+u*.1,s.z+v*.1))return
  for(const [u,v] of s.s)if(encroaches(s.x+u*.1,s.z+v*.1))return
  for(const a of measuredStems(x,z,600))if(encroaches(a.x,a.z,.33))return
  for(const a of world.trees(x,z,600))if(a.h>=2.5&&encroaches(a.x,a.z,.23))return

  // Check the seal at the road and the public sidewalk, including the
  // small outward restoration used for mapped walks that run on a kerb.
  for(const r of world.segments(x,z,600)){
    if(!here(r))continue
    for(const {ax,az,bx,bz} of vergeLanes(r)){
      const len=Math.hypot(bx-ax,bz-az)
      if(len<.01||trunkInPath(ax,az,bx,bz,.75,world))return
      const tx=(bx-ax)/len,tz=(bz-az)/len
      const count=Math.ceil(len/.42)
      stats.walk+=len
      let last
      for(let i=0;i<=count;i++){
        const px=ax+(bx-ax)*i/count,pz=az+(bz-az)*i/count
        if(world.blocked(px,pz,.76))return
        const y=world.terrain(px,pz)
        if(Math.abs(world.terrain(px+.69*tz,pz-.69*tx)-world.terrain(px-.69*tz,pz+.69*tx))>.33*1.38)return
        if(i)stats.step=Math.max(stats.step,Math.abs(y-last))
        last=y
      }
    }
    const count=Math.ceil(r.len/.75)
    const same=q=>q.id===r.id
    for(let i=0;i<count;i++){
      const a=(i+.5)*r.len/count
      const px=r.ax+a*r.tx,pz=r.az+a*r.tz
      const hit=prior.roadAt(px,pz,2,same,true)
      if(!hit)return
      stats.length+=r.len/count
      if(hit.d>.30)stats.moved+=r.len/count
      if(hit.d>.05||hit.road.half!==r.half)stats.adjusted+=r.len/count
      stats.height=Math.max(stats.height,Math.abs(prior.terrain(hit.x,hit.z)-world.terrain(px,pz)))
      for(const sign of [1,-1]){
        const nx=r.tz*sign,nz=-r.tx*sign
        const x=px+nx*r.half,z=pz+nz*r.half
        const y=world.terrain(x-nx*.08,z-nz*.08)
        if(Math.abs(y-world.terrain(x-nx*1.08,z-nz*1.08))>.135||world.blocked(x,z,.55))return
        const other=prior.roadAt(x,z,2,e=>e.id!==r.id&&e.k<9)
        if(!other&&Math.abs(sealDistance(world,x,z,2))>.21)return
        const foot=world.roadAt(x,z,.11,f=>sidePath(f)&&Math.abs(f.tx*r.tx+f.tz*r.tz)>.83)
        if(foot&&encroaches(foot.x,foot.z,foot.road.half+.05)){
          const f=foot.road
          const p=streetFootway(f)&&walkingPoint(world,foot.x,foot.z,f.tx,f.tz,f.half)
          if(!p||sealDistance(world,p.x,p.z,2)<f.half+.01||
            Math.hypot(foot.x-p.x,foot.z-p.z)>.79||world.blocked(p.x,p.z,f.half))return
        }
      }
    }
  }
  if(stats.step>.115||stats.height>.082)return

  // The photographed paint is already in global coordinates. Keep it
  // still. Reject a larger offset or a lost frontage, bay or driveway.
  for(const {p} of centreStrokes(s.x,s.z))for(let i=2;i<p.length;i+=2){
    const steps=Math.ceil(Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1])*.05)
    for(let j=0;j<=steps;j++){
      const u=j/Math.max(steps,1)
      const a=s.x+(p[i-2]*(1-u)+p[i]*u)*.05,b=s.z+(p[i-1]*(1-u)+p[i+1]*u)*.05
      const old=prior.roadAt(a,b,1.65,here,true)
      if(!old)continue
      stats.paint++
      const next=world.roadAt(a,b,2,q=>q.id===old.road.id,true)
      if(!next||next.d>.45&&next.d>old.d+.15)return
    }
  }
  const guarded=new Set()
  for(const {id} of approachRecords(observations[key]))guarded.add(id)
  const before=new District(prior,s.x,s.z,1200,0,1),after=new District(world,s.x,s.z,1200,0,1)
  const revised=new Map([...world.houses(x,z,600)].map(m=>[m.id,m]))
  for(const m of prior.houses(x,z,600)){
    if(!prior.roadAt(m.x,m.z,33,here))continue
    const a=frontagePlan(before,m)
    if(!a||!here(a.road))continue
    stats.fronts++
    if(guarded.has(m.id))return
    const b=frontagePlan(after,revised.get(m.id))
    if(!b||a.foot&&!b.foot||a.drive&&!b.drive)return
    if(a.drive){
      stats.drives++
      if(!a.drive.joined&&!b.drive.joined&&sealDistance(prior,a.drive.bx,a.drive.bz)<.1&&
        sealDistance(world,b.drive.bx,b.drive.bz)>.1)return
    }
  }
  return stats
}

const total={},outputRows=[],audit=[]
for(const [key,rows] of Object.entries(drafts)){
  const accepted=[]
  let stats
  // Check each incremental combination. A second change on one ring
  // can conflict even if each separate change is safe.
  for(const row of rows){
    const report=inspect(key,combine([...accepted,row]))
    if(!report)continue
    stats=report
    accepted.push(row)
    audit.push(...(row[5]||[]))
  }
  if(!accepted.length)continue
  total.ways=(total.ways||0)+accepted.length
  for(const [k,v] of Object.entries(stats))total[k]=k==='step'||k==='height'?Math.max(v,total[k]||0):(total[k]||0)+v
  outputRows.push('  '+JSON.stringify(key)+':'+JSON.stringify(combine(accepted))+',')
}
if(!outputRows.length)throw Error('No compatible roads')
const text='// Generated by scripts/auckland/local-roads.mjs. © OpenStreetMap contributors, LINZ CC BY 4.0.\n'+
  'export default {\n'+outputRows.join('\n')+'\n}\n'
if(process.argv.includes('--check')){
  if(text!==readFileSync(output,'utf8'))throw Error('Road geometry needs regeneration')
}else writeFileSync(output,text)
const errors=audit.flatMap(([,a,b,x,y])=>[[Math.abs(a),Math.abs(a-x)],[Math.abs(b),Math.abs(b-y)]])
const mean=i=>errors.reduce((sum,q)=>sum+q[i],0)/errors.length
console.log({...total,sheets:outputRows.length,pairedTests:audit.length,initial:mean(0),revised:mean(1)})
