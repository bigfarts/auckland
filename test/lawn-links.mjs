import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontagePlan,accessPaths,blockedCrossing} from '../src/auckland/streetscape-access.js'
import {walkSignature} from '../src/auckland/streetscape-entrance-walks.js'
import {measuredLawnLink,lawnLinks} from '../src/auckland/streetscape-lawn-links.js'
import {frontageFixtures,boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {stepPlan,stoopHeight} from '../src/auckland/architecture-steps.js'
import {nearSegment} from '../src/auckland/world-math.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {finishFor} from '../src/auckland/access-surface.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {roadLayers} from '../src/auckland/paving.js'
import {createKerbs} from '../src/auckland/streetscape-curbs.js'
import {treesIn} from '../src/auckland/forest.js'

const {area,world}=district()
const sites=[[3909991,'0_-21'],[4053661,'9_9'],[4131408,'9_10'],[4161408,'9_11']]
const output=[]
let probes=0,ramps=0,maxRise=0,maxGap=0
// Check the resulting kerb triangles on both shoulders of the
// previously missing lane, including the coarser neighbourhood mesh.
function ramp(b,paths,p){
  const {items,kerbs}=roadLayers(b)
  createKerbs(b,kerbs,new Uint8Array(512*512*4),512,items,paths,[],(x,z)=>groundAt(b,x,z))
  const {p:v,i:t}=b.batches.get('kerb')
  const dx=p.ax-p.bx,dz=p.az-p.bz,d=Math.hypot(dx,dz)
  for(const s of [-.72,0,.72]){
    const edge=u=>[p.bx+(u*dx+s*dz)/d,p.bz+(u*dz-s*dx)/d]
    let lo=0,hi=2
    assert(sealDistance(world,...edge(lo))<0&&sealDistance(world,...edge(hi))>0)
    for(let k=0;k<18;k++){
      const m=(lo+hi)*.5
      if(sealDistance(world,...edge(m))>0)hi=m
      else lo=m
    }
    const [x,z]=edge(lo)
    let y=-Infinity
    for(let k=0;k<t.length;k+=3){
      const a=t[k]*3,c=t[k+1]*3,r=t[k+2]*3
      const u=x-b.ox-v[a],w=z-b.oz-v[a+2]
      if(Math.abs(u)>3||Math.abs(w)>3)continue
      const cx=v[c]-v[a],cz=v[c+2]-v[a+2],rx=v[r]-v[a],rz=v[r+2]-v[a+2]
      const det=cx*rz-rx*cz
      if(Math.abs(det)<1e-10)continue
      const g=(u*rz-w*rx)/det,h=(cx*w-cz*u)/det
      if(Math.min(g,h,1-g-h)<-.000006)continue
      y=Math.max(y,g*v[c+1]+h*v[r+1]+(1-g-h)*v[a+1])
    }
    const lip=y-groundAt(b,x,z)
    assert(lip>.008&&lip<.041,'Ramp height '+lip)
    ramps++
  }
}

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
    if(lane)ramp(b,paths,lane)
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
