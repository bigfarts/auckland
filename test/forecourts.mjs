// node test/forecourts.mjs [--all] [--diag]
// On every commercial approach, check each parking rectangle against
// the whole width of nearby aisles, footpaths, roads and loaded buildings.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
import {forecourtBays,forecourts,vergeLanes,vehicleAccess,usableRoad} from '../src/auckland/streetscape-access.js'
import {nearSegment} from '../src/auckland/world.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {courtAt} from '../src/auckland/streetscape-courts.js'
import {restoredWalks} from '../src/auckland/streetscape-walkway.js'

const {world,get,area,keys}=district()
const full=process.argv.includes('--all'),diag=process.argv.includes('--diag')
const samples=['-1_-1','-1_0','-1_1','0_-1','0_0','0_1','0_2','1_-1','1_0','1_1',
  '1_5','2_5','3_1','-2_-3','-2_-7','-2_-8','12_9','-11_1','-8_5','-7_-4',
  '-2_-4','5_7','2_10','15_2','10_15','16_14','0_13','19_11','0_-7']
const stats={sheets:0,bays:0,samples:0,aprons:0,arcades:0,joins:0,walks:0}
const failures={},examples={},occupied=new Map()
function issue(kind,q){
  failures[kind]=(failures[kind]||0)+1
  const rows=examples[kind]??=[]
  if(rows.length<(diag?9:2))rows.push([q.id,+q.x.toFixed(3),+q.z.toFixed(3)])
}

function overlap(q,p){
  const x=q.x-p.x,z=q.z-p.z
  const c=Math.abs(q.tx*p.tx+q.tz*p.tz),s=Math.abs(q.tx*p.tz-q.tz*p.tx)
  for(const {tx,tz} of [q,p]){
    if(Math.abs(x*tx+z*tz)>2.478*(1+c)+1.275*s||
      Math.abs(x*tz-z*tx)>1.275*(1+c)+2.478*s)return false
  }
  return true
}
function near(q,r){
  const {x,z,tx,tz}=q,side=1.289,reach=2.491,d=r.half
  const a=(r.ax-x)*tx+(r.az-z)*tz,b=(r.bx-x)*tx+(r.bz-z)*tz
  const u=(r.az-z)*tx-(r.ax-x)*tz,v=(r.bz-z)*tx-(r.bx-x)*tz
  if(Math.min(u,v)>side+d||Math.max(u,v)<-side-d||
    Math.min(a,b)>reach+d||Math.max(a,b)<-reach-d)return false
  return Math.abs(a*v-b*u)<side*Math.abs(a-b)+reach*Math.abs(u-v)+Math.hypot(a-b,u-v)*d
}
function check(q){
  stats.bays++
  const conflicts=new Set(),id=Math.floor(q.x/6)*65536+Math.floor(q.z/6)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    for(const p of occupied.get(id+i*65536+j)||[])if(overlap(q,p))conflicts.add('overlap')
  }
  if(!occupied.has(id))occupied.set(id,[])
  occupied.get(id).push(q)
  assert(Math.abs(q.tx*q.tx+q.tz*q.tz-1)<.0001)
  for(const r of world.segments(q.x,q.z)){
    if(r.flags&6||nearSegment(q.x,q.z,r.ax,r.az,r.bx,r.bz)>(r.half+7.371)**2)continue
    if(vehicleAccess(r)&&near(q,r))conflicts.add('drive')
    if((r.k>=10&&r.k<=14||r.k===17)&&near(q,r))conflicts.add('path')
    if(usableRoad(r)&&r.flags&768&&vergeLanes(r).some(a=>near(q,a)))conflicts.add('verge')
    if(r.k===12&&restoredWalks(world,r).some(a=>near(q,a)))conflicts.add('restored')
  }
  for(const u of [-1.1,0,1.1])for(const v of [-2.34,0,2.34]){
    const x=q.x+q.tx*v-q.tz*u,z=q.z+q.tz*v+q.tx*u
    stats.samples++
    if(world.blocked(x,z,.093))conflicts.add('blocked')
    if(sealDistance(world,x,z,.44)<-.044)conflicts.add('road')
    if(courtAt(world,x,z,-.412))conflicts.add('sport')
  }
  for(const name of conflicts)issue(name,q)
}
for(const key of full?keys:samples){
  const s=get(key)
  if(!s||!s.b.some(r=>r[6]>=3&&r[6]<=6||r[6]===10||r[6]===11))continue
  const x=s.x+600,z=s.z+600
  area(x,z,735)
  if(++stats.sheets%200===0&&diag)console.log(stats.sheets,stats.bays,failures)
  for(const e of forecourts(world,x,z,600)){
    if(e.points){
      assert(e.points.flat().every(Number.isFinite))
      if(e.service)stats.joins++
      else if(e.footway)stats.walks++
      else stats.arcades++
    }else{
      assert(Number.isFinite(e.cx+e.cz+e.w+e.nx+e.nz+e.depth)&&e.w>0&&e.depth>0)
      stats.aprons++
    }
  }
  for(const p of forecourtBays(world,x,z,600))check(p)
}
console.log(JSON.stringify({stats,failures,examples}))
assert.deepEqual(failures,{})
assert(stats.bays>351&&stats.aprons>3417&&stats.joins>155&&stats.walks>260)

// Reeves Road's planted side bank had inferred 20–23 m shop aprons
// extending all the way across three measured crowns and the path.
area(10838,6537,225)
const bank=new PlantingSite(new District(world,10800,6480,120,0,1))
for(const [x,z] of [[10848.568,6521.899],[10845.164,6527.457],[10833.557,6542.035]]){
  for(const dx of [-.42,0,.42])for(const dz of [-.42,0,.42]){
    assert(!bank.paved(x+dx,z+dz),'false Reeves Road apron over tree bed')
  }
}
assert(bank.paved(10851.591,6532.235),'missing pedestrian apron at the corner')
