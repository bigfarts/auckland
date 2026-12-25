import assert from 'node:assert/strict'
import {probeRamps} from './apron-kerb.mjs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontagePlan,accessPaths,blockedCrossing} from '../src/auckland/streetscape-access.js'
import {walkSignature} from '../src/auckland/streetscape-entrance-walks.js'
import {measuredLawnLink,lawnLinks} from '../src/auckland/streetscape-lawn-links.js'
import {frontageFixtures,boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {stepPlan,stoopHeight} from '../src/auckland/architecture-steps.js'
import {nearSegment} from '../src/auckland/world-math.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {finishFor} from '../src/auckland/access-surface.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {treesIn} from '../src/auckland/forest.js'

const {area,world}=district()
const sites=[[3909991,'0_-21'],[4053661,'9_9'],[4131408,'9_10'],[4161408,'9_11']]
const output=[]
let probes=0,ramps=0,maxRise=0,maxGap=0
for(const [id,key] of sites){
  const [i,j]=key.split('_').map(Number)
  area(i*1200+600,j*1200+600,850)
  const house=[...world.houses(i*1200+600,j*1200+600,606)].find(m=>m.id===id)
  const plan=lawnLinks.get(id)
  for(const level of [0,1]){
    const size=level?120:60
    const b=new District(world,Math.floor(house.x-size*.5),Math.floor(house.z-size*.5),size,level,1)
    const q=frontagePlan(b,house),p=q.foot
    assert.equal(walkSignature(q),plan.stamp)
    assert(p.lawnStart&&!p.joined&&!q.drive.joined)
    const paths=accessPaths(b,5)
    const legs=q.paths.filter(a=>a.entryPath===p)
    const lane=q.paths.find(a=>a.drive&&a!==q.drive)
    assert.equal(legs.length,plan.line.length-1)
    assert.equal(!!lane,!!plan.lane)
    if(lane)ramps+=probeRamps(b,paths,[lane])
    const links=lane?[lane,...legs]:legs
    const neighbours=paths.filter(a=>!q.paths.includes(a))
    const fences=boundaryRuns(b,4),fixtures=frontageFixtures(b,3)
    const step=stepPlan(world,house,q.f),entry=q.entry
    assert(Math.abs(stoopHeight(world,house,entry.x,entry.z)-entry.y)<.05)
    const dist=(x,z,r)=>Math.sqrt(nearSegment(x,z,r.ax,r.az,r.bx,r.bz))
    const toe=Math.min(...legs.map(r=>dist(entry.x,entry.z,r)))
    assert(toe<plan.half+.005,'Stair disconnected '+id+' '+toe)
    maxGap=Math.max(maxGap,toe)
    const target=lane||q.drive,end=legs.at(-1)
    assert(dist(end.bx,end.bz,target)<target.half-.07)
    treesIn(b)
    for(const a of links){
      assert(paths.includes(a))
      const {ax,az,bx,bz,half}=a
      assert(!trunkInPath(ax,az,bx,bz,half+.09,world))
      assert(!blockedCrossing(world,a))
      assert(!finishFor(a).strips)
      if(plan.oxide)assert.equal(finishFor(a).kind,2)
      if(!a.drive&&step.count>=3)for(const s of [-1,1]){
        const u=s*(step.width*.5-.065)
        const gap=dist(entry.x+step.e.nz*u,entry.z-step.e.nx*u,a)
        assert(gap>.322,'Rail clearance '+id+' '+gap)
      }
      const len=Math.hypot(ax-bx,az-bz),n=Math.ceil(len/.175)
      for(const off of [-.78,0,.78]){
        let prior
        for(let k=0;k<=n;k++){
          const x=ax+(bx-ax)*k/n+off*half*(bz-az)/len
          const z=az+(bz-az)*k/n-off*half*(bx-ax)/len
          assert(!world.blocked(x,z,.115))
          assert(!fences.some(f=>dist(x,z,f)<.127),'Fence '+id)
          assert(!fixtures.some(f=>Math.hypot(x-f.x,z-f.z)<f.r+.089),'Post '+id)
          assert(!neighbours.some(f=>dist(x,z,f)<f.half+.082),'Neighbour '+id)
          assert(!b.obstacles.some(([u,v,h,w])=>Math.hypot(u-x,v-z)<Math.min(h,w)+.108),'Tree '+id)
          const y=groundAt(b,x,z)
          if(prior!=null)maxRise=Math.max(maxRise,Math.abs(y-prior))
          prior=y
          probes++
        }
      }
    }
    // A stale registration or blocked final leg must leave no partial
    // driveway, altered surface or extra opening.
    for(const stale of [false,true]){
      const trial={...q,foot:{...p},drive:{...q.drive},paths:[],x:q.x+(stale?.52:0)}
      delete trial.drive.fullPaving
      delete trial.drive.oxide
      delete trial.foot.oxide
      measuredLawnLink(world,trial,(_w,a)=>!stale&&a.bx===end.bx)
      assert(!trial.paths.length&&!trial.drive.fullPaving&&!trial.drive.oxide&&!trial.foot.oxide)
    }
    if(level===0){
      const local=(x,z)=>[(x-p.bx)*q.tx+(z-p.bz)*q.tz,(x-p.bx)*q.nx+(z-p.bz)*q.nz]
      const {ax,az,bx,bz,half}=q.drive
      const drive=[...local(ax,az),...local(bx,bz),half]
      output.push({key,id,frame:[p.bx,p.bz,q.tx,q.tz,q.nx,q.nz],plan,drive})
    }
  }
}
assert.equal(output.length,lawnLinks.size)
assert(maxRise<.13,maxRise)
if(process.argv.includes('--survey'))console.log(JSON.stringify(output))
else console.log({sites:output.length,probes,ramps,maxRise,maxGap})
