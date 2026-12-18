// node test/service-buildings.mjs [--all | --audit /path/to/service.json]
// For faster full-city tests use the --audit JSON from the survey generator.
// The default test probes a set of suburban entrances and opening sizes.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Ray,Vector3} from '../vendor/three/three.module.js'
import {withSeed} from '../src/mesh.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {hash} from '../src/auckland/world.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {civic} from '../src/auckland/architecture-civic.js'
import {residence} from '../src/auckland/architecture-residence.js'
import {insideArcade} from '../src/auckland/architecture-walk.js'
import {frontage,dwelling} from '../src/auckland/architecture-front.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {survey,junctions} from '../src/auckland/streetscape-survey.js'
import {signposts} from '../src/auckland/streetscape-signs.js'
import {utilities} from '../src/auckland/streetscape-power.js'
import {furniture} from '../src/auckland/streetscape-furniture.js'
import {boundaries} from '../src/auckland/streetscape-fronts.js'
import {facilityPlan,facilityPaths} from '../src/auckland/architecture-service-path.js'
import {roofColour} from '../src/auckland/homes.js'
import {streetParking} from '../src/auckland/parking.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {serviceRole,serviceSites} from '../src/auckland/architecture-service-plan.js'
import {serviceHeights} from '../src/auckland/architecture-service-heights.js'
import {applyOutbuilding} from '../src/auckland/architecture-service-use.js'

const {area,world,keys}=district()
const required=new Set([3838038,3911027,3886813,3853773,3905243,4035955,4149637,3835978,3712091])
const nurseryPaths=new Set([2665985,-1120301318,4123167,5364904,1176748,1176751,4844900])
const smoke=[[-1518697358,-153.6,2127.8],[3823715,-515.55,-7052.95],[3864783,-1653.01,-7323.81],
  [3823102,73.9,-6666.3],[3986789,3005.62,2719.4],[3989237,3037.71,2775.92],
  [3713842,-10646.2,-8908.51],[4038206,-3924.55,2168.45],[4143914,8662.85,17182.65],[5364904,11334.45,38849.68],
  [3892437,1620.8,-4121.05],[3842987,5529.1,-2968.95],
  [-1177094386,2365.12,-1130.55],[-455573404,94.7,191.7],[3965078,-2006.1,1020.58],
  [-340227651,1707.1,-10075.1],[3919304,481.9,-953.2],[-339843396,4762.62,-2769.05],
  [-1115395847,537.05,-1761.05],[4116206,13183.39,7039.82],[-1424375586,-8333.09,-26754.23]]
function read(layer,key){
  const url=new URL('../Auckland-data/'+layer+'/'+key+'.js',import.meta.url)
  return gunzipSync(Buffer.from(readFileSync(url,'utf8').split('"')[3],'base64'))
}
function sites(){
  const audit=process.argv.indexOf('--audit')
  if(audit>0)return JSON.parse(readFileSync(process.argv[audit+1],'utf8')).map(r=>[r[0],r[4],r[5]])
  if(!process.argv.includes('--all'))return smoke
  const found=[]
  for(const key of keys){
    const raw=read('sheets',key)
    const rows=JSON.parse(raw.subarray(-raw.readUInt32LE(16))).b
    const [i,j]=key.split('_').map(Number)
    for(const [id,q] of rows)if(serviceRole(id))found.push([id,1200*i+q[0]*.1,1200*j+q[1]*.1])
  }
  return found
}
function valid(b){
  let n=0
  for(const g of b.batches.values()){
    n+=g.i.length/3
    for(const a of Object.values(g))assert(a.every(Number.isFinite),'invalid mesh coordinates')
  }
  assert(n>0)
  return n
}
const ray=new Ray(new Vector3(),new Vector3(0,1,0))
const hit=new Vector3(),tri=[new Vector3(),new Vector3(),new Vector3()]
function headroom(b,x,z){
  const y=groundAt(b,x,z)+.142
  ray.origin.set(x-b.ox,y,z-b.oz)
  let h=Infinity
  for(const {p,i} of b.batches.values())for(let j=0;j<i.length;j+=3){
    for(let k=0;k<3;k++)tri[k].fromArray(p,i[j+k]*3)
    if(ray.intersectTriangle(...tri,false,hit))h=Math.min(h,hit.y-y)
  }
  return h
}
function postClear(x,z,[u,v,w,d,a]){
  const dx=x-u,dz=z-v,s=Math.sin(a),c=Math.cos(a)
  return Math.hypot(Math.max(0,Math.abs(dx*c-dz*s)-w),Math.max(0,Math.abs(dx*s+dz*c)-d))
}
const stats={enclosed:0,vehicleDoors:0,sideDoors:0,driveways:0,retainedBays:0,
  retainedDrives:0,retainedApproaches:0,open:0,cars:0,probes:0,headroom:Infinity,
  greenhouses:0,coveredArea:0,greenhousePeak:[0,0,0],
  facilities:0,stalls:0,linked:0,approachProbes:0,fittings:0,largestRise:0,
  service:0,retainedAprons:0,lowRoofs:0}
function service(m,b,outline,lines,plan){
  if(m.id===-1115395847)assert(plan?.foot&&plan.drive?.side,'missing side approach')
  if(plan?.drive)stats.retainedAprons++
  for(let level=0;level<3;level++){
    const row=new District(world,b.ox,b.oz,48,level,1)
    assert(civic(row,m,outline,lines,m.r[2]*.1))
    assert(valid(row)<[3300,870,120][level],'service exterior budget '+m.id)
    assert(!row.labels.length)
  }
  stats.service++
}
function facilities(m,b,outline,lines,plan){
  const id=m.id
  const q=facilityPlan(world,m,outline,lines)
  assert(q&&!plan?.drive,'lost a public entrance or created a misplaced driveway '+id)
  const {e,main,doors}=q
  assert(doors.length&&facilityPaths(world,m).length>=doors.length)
  assert(civic(b,m,outline,lines,m.r[2]*.1))
  assert(valid(b)<=2550,'pavilion triangle budget '+id)
  assert.equal(b.labels.filter(q=>q[0]==='WC').length,doors.length)
  // Assemble the street after the walls to test the real fixture,
  // parking and property-boundary reservations across each apron.
  const street=new District(world,b.ox,b.oz,48,0,1)
  const all=survey(street,31)
  all.nodes=junctions(street)
  for(const build of [signposts,utilities,furniture,boundaries])build(street,all)
  streetParking(street)
  stats.fittings+=street.obstacles.length
  function walk(ax,az,bx,bz,near){
    const count=Math.max(1,Math.ceil(Math.hypot(ax-bx,az-bz)/.118))
    let prior
    for(let i=0;i<=count;i++){
      const f=i/count,x=ax+f*(bx-ax),z=az+f*(bz-az),y=groundAt(b,x,z)+.132
      if(i)stats.largestRise=Math.max(stats.largestRise,Math.abs(y-prior))
      prior=y
      assert(!world.blocked(x,z,.221),'building blocks approach to '+id)
      for(const p of street.obstacles)assert(postClear(x,z,p)>.221,'fixture blocks approach to '+id)
      for(const [uid,,cx,,cz,yaw] of street.cars){
        const s=Math.sin(yaw),c=Math.cos(yaw)
        const a=Math.abs((x-cx)*c-(z-cz)*s),d=Math.abs((x-cx)*s+(z-cz)*c)
        assert(a>1.232||d>2.652,'parked car '+uid+' blocks approach to '+id)
      }
      if(near)assert(headroom(b,x,z)>1.95,'low canopy '+id)
      stats.approachProbes++
    }
  }
  for(const p of doors)for(const j of [-.19,0,.19]){
    const x=p.x+e.nz*j,z=p.z-e.nx*j
    walk(x+.308*e.nx,z+.308*e.nz,x+1.055*e.nx,z+1.055*e.nz,true)
  }
  if(doors.length>1){
    const a=doors[0],d=doors.at(-1),s=Math.max(.43,main.link.run*.5)
    walk(a.x+s*e.nx,a.z+s*e.nz,d.x+s*e.nx,d.z+s*e.nz,false)
  }
  const {distance,endX,endZ}=main.link
  // A few park sites open directly onto grass without a mapped path.
  if(Number.isFinite(distance)){
    if(distance>1.02)walk(main.x+.443*e.nx,main.z+.443*e.nz,endX,endZ,false)
    stats.linked++
  }
  stats.facilities++
  stats.stalls+=doors.length
}
function glazing(m,b,outline,lines,plan){
  const id=m.id,low=m.r[2]*.1,crest=low+m.r[4]*.1
  if(nurseryPaths.has(id))assert(plan?.foot||plan?.drive,'missing nursery path '+id)
  const surveyed=lines.reduce((s,e)=>s+(e.u-e.x)*(e.z+e.v)*.5,0)
  for(let level=0;level<3;level++){
    const row=new District(world,b.ox,b.oz,48,level,1)
    assert(civic(row,m,outline,lines,low))
    const count=valid(row)
    stats.greenhousePeak[level]=Math.max(stats.greenhousePeak[level],count)
    assert(count<=[4500,3600,810][level],'glasshouse triangle budget '+id)
    const {p,i,u}=row.batches.get('growPane')
    let top=-Infinity,cover=0,entry=0,side=0
    for(let j=0;j<i.length;j+=3){
      const a=i[j]*3,k=i[j+1]*3,t=i[j+2]*3
      const v=u[i[j]*2+1]
      if(v< -21){entry++;continue}
      if(v< -1){side++;continue}
      const area=.5*((p[k+2]-p[a+2])*(p[t]-p[a])-(p[k]-p[a])*(p[t+2]-p[a+2]))
      assert(area>=-.00001,'inverted panel '+id)
      cover+=area
      top=Math.max(top,p[a+1],p[k+1],p[t+1])
    }
    assert(side>=lines.length*2)
    // A partly open vent can tilt its free edge just above the ridge.
    assert(top>=crest-.01&&top<crest+(level?.01:.389),'incorrect roof datum '+id)
    if(level<2)assert(entry>=2,'missing door '+id)
    // Level 2 omits raised ventilation panes, leaving just the envelope.
    if(level===2){
      assert(Math.abs(cover-surveyed)<.035,'roof coverage '+id)
      stats.coveredArea+=Math.round(cover)
    }
  }
  stats.greenhouses++
}
function continuity(b,m,lines,f,plan){
  const old={...m,r:m.r.slice()}
  old.r[6]=1
  const source=new District(world,b.ox,b.oz,48,0,1)
  const layout=frontage(source,old,lines)
  const prior=frontagePlan(source,old)
  if(layout.garage){
    assert(f.garage,'lost vehicle bay '+m.id)
    stats.retainedBays++
  }
  if(prior?.drive){
    assert(plan?.drive,'lost driveway '+m.id)
    stats.retainedDrives++
  }
  if(prior?.foot){
    const g=f.garage||f.service
    const lane=world.roadAt(g.x+g.nx*1.8,g.z+g.nz*1.8,3,r=>r.k===21)
    assert(plan?.drive||plan?.foot||lane&&lane.d<=lane.road.half,'lost foot approach '+m.id)
    stats.retainedApproaches++
  }
}
function covered(m,b,lines,f){
  const id=m.id
  assert(b.obstacles.length>=4,'missing posts '+id)
  const e=f.front,i=lines.indexOf(e),rear=lines[(i+2)%4]
  assert(i>=0)
  for(let k=0;k<=25;k++){
    const t=k/25
    for(let j=-3;j<=3;j++){
      const u=(f.garage?.t||0)+j*.308
      const x=(e.cx+e.nz*u)*(1-t)+(rear.cx-rear.nz*u)*t
      const z=(e.cz-e.nx*u)*(1-t)+(rear.cz+rear.nx*u)*t
      assert(insideArcade(m,x,z,.22,world),'solid carport '+id)
      for(const post of b.obstacles)assert(postClear(x,z,post)>.205,'obstructed bay '+id)
      const h=headroom(b,x,z)
      assert(h>1.782&&h<6,'headroom '+h+' at '+id)
      stats.headroom=Math.min(stats.headroom,h)
      stats.probes++
    }
  }
  streetParking(b)
  for(const [uid,,x,,z,yaw] of b.cars){
    const s=Math.sin(yaw),c=Math.cos(yaw)
    for(const [u,v] of b.obstacles){
      const a=Math.abs((u-x)*c-(v-z)*s),d=Math.abs((u-x)*s+(v-z)*c)
      assert(a>1.058||d>2.57,'car '+uid+' overlaps post at '+id)
    }
    stats.cars++
  }
  stats.open++
}
const checks=sites().sort((a,b)=>Math.floor(a[1]/1200)-Math.floor(b[1]/1200)||a[2]-b[2])
if(checks!==smoke)assert.deepEqual(new Set(checks.map(q=>q[0])),new Set([...serviceSites()].map(q=>q[0])))
const tested=new Set()
for(const [id,x,z] of checks){
  const role=serviceRole(id)
  assert(['shed','garage','carport','greenhouse','toilets','service'].includes(role))
  area(x,z,99)
  const m=[...world.houses(x,z,41,true)].find(m=>m.id===id)
  assert(m,'missing survey '+id)
  const {r,s}=m,key=s.i+'_'+s.j
  if(!tested.has(key)){
    // Main thread and worker differ in their final terrain/roof patches.
    // The visual role must be the same for both planning paths.
    const raw=read('sheets',key)
    for(const row of unpackSheet(raw).b){
      if(serviceRole(row[0]))assert.equal(row[6],9)
      const h=serviceHeights.get(row[0])
      if(h)assert.deepEqual(row.slice(3,5),h.slice(3))
    }
    tested.add(key)
  }
  assert.equal(r[6],9)
  if(serviceHeights.has(id)){
    const h=serviceHeights.get(id)
    assert.deepEqual(r.slice(3,5),h.slice(3))
    assert.equal(r[8],h[3]===h[4]?0:2)
    assert(!r[12]?.length)
    stats.lowRoofs++
  }
  assert(!dwelling(r))
  const outline=corners(r[1],s),lines=edges(outline)
  const b=new District(world,Math.floor((m.x-22)/8)*8,Math.floor((m.z-22)/8)*8,48,0,1)
  const low=r[2]*.1
  const f=frontage(b,m,lines),plan=frontagePlan(b,m)
  assert.equal(f.period,'shed')
  assert(!f.door,'domestic door on '+id)
  if(required.has(id))assert(plan?.drive,'missing driveway '+id)
  if(plan?.drive)stats.driveways++
  if(role==='service')service(m,b,outline,lines,plan)
  else if(role==='toilets')facilities(m,b,outline,lines,plan)
  else if(role==='greenhouse')glazing(m,b,outline,lines,plan)
  else if(role==='carport'){
    assert(civic(b,m,outline,lines,low))
    assert(valid(b)<=1540,'carport triangle budget')
    covered(m,b,lines,f)
  }else{
    assert(!civic(b,m,outline,lines,low))
    withSeed(hash(m.x,m.z,id),()=>residence(b,m,outline,lines,low,null,roofColour(r[5])))
    valid(b)
    stats.enclosed++
    assert(f.garage||f.service,'no reachable door '+id)
    continuity(b,m,lines,f,plan)
    if(f.garage)stats.vehicleDoors++
    if(f.service)stats.sideDoors++
    // The same address may later acquire a named use or a new upper room.
    for(const fix of [{7:2},{9:'Occupied premises'},{10:[[99]]},{13:[[6]]}]){
      const changed=Object.assign(r.slice(),{6:1},fix)
      applyOutbuilding(changed)
      assert.equal(changed[6],1)
    }
  }
}
assert(stats.largestRise<.052,'steep apron '+stats.largestRise)
if(checks!==smoke){
  assert(stats.linked>=180,'dropped connecting paths')
  assert(stats.retainedAprons>=14,'lost service aprons')
  assert.equal(stats.lowRoofs,serviceHeights.size)
}
console.log(stats)
