// Replay the actual doors next to curved bare kerbs. A nominal
// straight offset used to stop 367 to 785 mm short of the seal.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {walkingPose} from '../src/auckland/arrival.js'
import {District} from '../src/auckland/batch.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {noSidewalk} from '../src/auckland/streetscape-tags.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
const {world,area}=district()
const sites=[
  [3719439,-312405203,-8859.575,10286.90],
  [3718686,-1233085060,-8937.478,10502.233],
  [3666606,1459442139,-9652.445,7490.929],
  [3789421,24447586,-2525.993,-16588.273],
  [3868509,-634064851,862.798,-24669.068],
  [3979946,27207993,9542.925,5732.662],
  [3960414,-26831102,2757.707,1112.429],
  [3960421,-26831102,2760.910,1121.031]
]
let contacts=0,peak=0
for(const [id,token,x,z] of sites){
  area(x,z,222)
  const m=[...world.houses(x,z,50)].find(m=>m.id===id)
  assert(m,id)
  const b=new District(world,Math.floor(m.x/60)*60,Math.floor(m.z/60)*60,60,0,1)
  const q=frontagePlan(b,m)
  assert(q&&q.foot&&!q.foot.drive&&!q.foot.joined&&!q.shared&&!q.path,id)
  const {road,foot:p}=q
  const sign=Math.sign(q.nx*road.tz-q.nz*road.tx)
  assert.equal(road.id*sign,token)
  assert(noSidewalk(road.id,sign))
  const gap=sealDistance(world,p.bx,p.bz,1)
  assert(gap>=.133&&gap<=.1371,[id,gap])
  assert(!trunkInPath(p.ax,p.az,p.bx,p.bz,p.half+.05,world),id)
  const street=world.roadAt(p.bx,p.bz,1.1,r=>r.k>=3&&r.k<=8&&!(r.flags&6))
  assert(street&&street.road.name===road.name,id)
  peak=Math.max(peak,gap)
  contacts++
}
// The raw mapped centre of the surviving Ladies Mile sidewalk is
// almost on the asphalt. Spawn over its widened walking strip.
area(860.72,-24669.54,250)
const [u,v]=walkingPose(world,860.72217,-24669.54053,false,'Ladies Mile')
const hit=world.roadAt(u,v,4,r=>r.id===634064851)
assert(hit&&hit.side>0&&sealDistance(world,u,v,2)>.8)
assert(world.roadAt(u,v,1.25,r=>r.id===881897283,true))
console.log('Footway to curved kerb',{contacts,peak})
