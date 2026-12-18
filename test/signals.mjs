import {district} from './district.mjs'
import {trackNear} from '../src/auckland/streetscape-track-grade.js'
import {signalColumns} from '../src/auckland/traffic-lights.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {streetNodes} from '../src/auckland/intersection.js'
import {vehicleAccess} from '../src/auckland/streetscape-access.js'
import {roadLevel} from '../src/auckland/junctions.js'
import {within} from '../src/auckland/world.js'
import assert from 'node:assert/strict'
const all=process.argv.includes('--all')
const {world,keys,get,sheet}=district()
const list=all?keys:['-1_-1','-1_2','-1_0','0_-1','1_-1','0_0','0_1','1_0','2_1','-3_1','1_-6','2_-5','-5_4','10_13','9_12','4_5']
const problems={},counts={},poles=[]
function issue(kind,p){
  counts[kind]=(counts[kind]||0)+1
  if(!problems[kind])problems[kind]=[]
  if(problems[kind].length<4)problems[kind].push([p.x.toFixed(1),p.z.toFixed(1),p.e?.name].join(' '))
}
let count=0,runs=0,checked=0,attempted=0,reassigned=0,none=0,did=0
for(const key of list){
  const s=get(key)
  if(!s||!s.p.some(([k,,,h,name])=>k===1||k===2&&name==='traffic_signals'))continue
  const b=sheet(key)
  runs++
  const sites=[...signalColumns(b,36)]
  for(const j of streetNodes(b)){
    if(!j.gate)continue
    let need=0,placed=0
    for(const e of j.in){
      if(e.internal||e.flags&6)continue
      need++
      attempted++
      if(sites.some(p=>p.e===e))placed++
      else if(sites.some(p=>p.phase===j.offset+(e.axis?24:0)&&p.e.tx*e.tx+p.e.tz*e.tz>.89&&
        Math.hypot(p.x-j.x,p.z-j.z)<25)){placed++;reassigned++}
    }
    if(need&&!placed){
      none++
      if(process.argv.includes('--diag')&&none<=24)console.log('no signal',need,j.x,j.z,j.in[0]?.name)
    }
    did+=placed
  }
  for(const p of sites){
    if(!b.covers(p.x,p.z))continue
    const {x,z,j,e,arm}=p
    count++
    if(sealDistance(world,x,z)<.26)issue('kerb',p)
    if(world.blocked(x,z,.23))issue('facade',p)
    if(world.roadAt(x,z,.23,vehicleAccess))issue('driveway',p)
    if(world.roadAt(x,z,.15,r=>!(r.flags&6)&&r.k===11))issue('cycleway',p)
    if(world.roadAt(x,z,.47,r=>!(r.flags&6)&&(r.k>=12&&r.k<=14||r.k===17),true))issue('footway',p)
    if(world.roadAt(x,z,.68,r=>!(r.flags&6)&&r.k===17,true))issue('crossing',p)
    const y=b.ground(x,z)
    if(trackNear(world,x,z,2.25,y))issue('rail',p)
    if(Math.abs(roadLevel(world,j.x,j.z,e)-y)>2.8)issue('height',p)
    if(world.motorways.obscures(x,z,y,arm?7.03:4.16,.35))issue('motorway',p)
    if(poles.some(q=>(q.x-x)**2+(q.z-z)**2<.89**2))issue('duplicate',p)
    poles.push({x,z})
    if(poles.length>256)poles.shift()
    for(let v=0;v<=Math.abs(arm)+.09;v+=.83)
      if(world.blocked(x-v*p.side*e.tz,z+v*p.side*e.tx,.113)){issue('signalThroughWall',p);break}
  }
  // Validate the accelerated kerb test against the complete paths,
  // independently of the placement algorithm.
  for(let i=0;i<12;i++){
    const x=i*930.123%1200,z=(i*613.39+123.5)%1200
    const d=sealDistance(world,s.x+x,s.z+z)
    if(Math.abs(d)<.002)continue
    const inside=s.c.flat().filter(path=>within(path,x,z,.02)).length%2===1
    assert.equal(d<0,inside,'kerb at '+[x+s.x,z+s.z])
    checked++
  }
}
console.log({runs,count,attempted,did,reassigned,none,checked,counts},problems)
assert.deepEqual(counts,{})
assert(did>attempted*.935)
