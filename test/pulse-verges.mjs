// Exercise actual placements with each client footprint. A replacement
// tree or stale road must take precedence over a supplementary measurement.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {clearWalk} from '../scripts/auckland/pulse-clearance.mjs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {bermRoot,pulseCandidate} from '../src/auckland/vegetation-berm.js'
import {pulseCrowns} from '../src/auckland/vegetation-verge-pulses.js'
import {PlantingSite,correctedTrees} from '../src/auckland/vegetation-sites.js'
import {treePacket,stride} from '../src/auckland/vegetation-packet.js'
import {fittedTree} from '../src/auckland/forest.js'
import {touchesFurniture} from '../src/auckland/vegetation-furniture.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {vergeDepth} from '../src/auckland/streetscape-verge.js'
import {walking} from '../scripts/auckland/inner-step-walk.mjs'
import {nearSegment} from '../src/auckland/world.js'

const reference=process.argv.find(s=>s.startsWith('--prior='))?.slice(8)
const prior=reference?JSON.parse(readFileSync(reference,'utf8').split('export const pulseCrowns=')[1]):{}
for(const [id,rows] of Object.entries(prior)){
  assert.deepEqual(pulseCrowns[id].slice(0,rows.length),rows,'Changed earlier registration '+id)
}
const {world,get,sheet}=district()
const walk=walking(world)
let trees=0,maxShift=0,maxGrade=0,minRoad=Infinity,minWalk=Infinity,walked=0,rise=0
const roads=new Set()
let minEntrance=Infinity,minDrive=Infinity
for(const [id,rows] of Object.entries(pulseCrowns)){
  const skip=prior[id]?.length??0
  if(skip===rows.length)continue
  sheet(id)
  const tile=get(id)
  for(const row of rows.slice(skip)){
    const t=pulseCandidate(tile,row),{x,z,h,key}=t
    const a=60*Math.floor(x/60),b=60*Math.floor(z/60)
    const label=id+' '+x+' '+z
    const current=new District(world,a,b,60,0,1)
    const site=new PlantingSite(current)
    const records=[...correctedTrees(current)]
    const hits=records.filter(q=>q.berm&&q.key===key)
    assert.equal(hits.length,1,label)
    const q=hits[0]
    assert.equal(q.h,h)
    const move=Math.hypot(q.x-x,q.z-z)
    const grade=Math.abs(q.y-t.datum)
    assert(move<=Math.min(.60,.46*t.r)+.0001&&grade<=.23,label)
    maxShift=Math.max(maxShift,move)
    maxGrade=Math.max(maxGrade,grade)
    for(const [level,pad] of [[1,0],[2,7]]){
      const block=new District(world,a,b,60,level,1)
      const adjacent=[...correctedTrees(block,pad)].filter(v=>v.berm&&v.key===key)
      assert.equal(adjacent.length,1,label)
      assert.deepEqual(adjacent[0],q,label)
    }
    assert(site.clear(q.x,q.z,.48,.96)&&!site.paved(q.x,q.z),label)
    assert(!touchesFurniture(site,q.x,q.z,.707))
    // Keep the gate and driveway clear at their widest point. Extend the
    // splayed kerb width back to the house for this conservative check.
    for(const p of site.paths){
      const d=Math.sqrt(nearSegment(q.x,q.z,p.ax,p.az,p.bx,p.bz))
      const free=d-Math.max(p.half,p.kerbHalf??0)
      if(p.drive){
        assert(free>.20,label+' crosses a driveway flare')
        minDrive=Math.min(minDrive,free)
      }else{
        assert(free>.48,label+' crosses an entrance')
        minEntrance=Math.min(minEntrance,free)
      }
    }
    assert(bermRoot(site,t))
    assert(!bermRoot(site,{...t,stamp:t.stamp+1}))
    assert(!bermRoot(site,{...t,datum:t.datum+1}))
    site.reserve(q)
    assert(!bermRoot(site,t))
    const p=fittedTree(new PlantingSite(current),q)
    const [{data}]=treePacket([{...p,x:p.x-a,z:p.z-b}],1)
    assert(data.length===stride&&data.every(Number.isFinite))
    assert(Math.hypot(data[12]+a-q.x,data[14]+b-q.z)<.001)
    const road=sealDistance(world,q.x,q.z,4)
    const near=world.roadAt(q.x,q.z,4,r=>r.id===t.roadID)
    const {road:r}=near
    const sign=Math.sign(near.side),nx=r.tz*sign,nz=-r.tx*sign
    const cx=near.x+nx*r.half,cz=near.z+nz*r.half
    const path=vergeDepth(world,cx,cz,r,sign)
    const gap=Math.hypot(q.x-cx-path*nx,q.z-cz-path*nz)
    assert(road>.52&&gap>1.04,label)
    minRoad=Math.min(minRoad,road)
    minWalk=Math.min(minWalk,gap)
    if(reference){
      assert(clearWalk(site,q,cx+nx*path,cz+nz*path,nx,nz),label+' crosses walking height')
      assert(site.clearOfWalls(x,z,t.r+.43),label+' too close to a building')
      assert(gap>=1.09&&road>=.55,label+' too close to a road or path')
    }
    if(process.argv.includes('--walk')){
      const result=walk((_,d)=>[cx+nx*path+r.tx*(d-1.69),cz+nz*path+r.tz*(d-1.69)],2.99)
      assert(!result.blocked&&result.worst<.212,label)
      walked+=result.probes
      rise=Math.max(rise,result.worst)
    }
    roads.add(r.id)
    trees++
  }
}
assert(trees>0)
console.log({trees,roads:roads.size,maxShift,maxGrade,minRoad,minWalk,minEntrance,minDrive,walked,rise})
