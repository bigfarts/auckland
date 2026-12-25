import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {probeRamps} from './apron-kerb.mjs'
import {District} from '../src/auckland/batch.js'
import {frontagePlan,accessPaths,blockedCrossing} from '../src/auckland/streetscape-access.js'
import {walkReading,walkSignature} from '../src/auckland/streetscape-entrance-walks.js'
import {driveSurvey} from '../src/auckland/streetscape-multiple-drive-data.js'
import {measuredDrives} from '../src/auckland/streetscape-multiple-drives.js'
import {frontageFixtures,boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {stepPlan,stoopHeight} from '../src/auckland/architecture-steps.js'
import {nearSegment} from '../src/auckland/world-math.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {finishFor} from '../src/auckland/access-surface.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {treesIn} from '../src/auckland/forest.js'

const {area,world}=district()
const sites=[
  [3846183,'-2_-7',380812267,.88068,6.63562,1],
  [4132390,'9_10',2964197767,-.28194,10.62902,0],
  [4132434,'9_10',3689825384,.70496,10.82276,1]
]
const output=[]
let probes=0,ramps=0,maxRise=0
for(const [id,key,stamp,u,v,steps] of sites){
  const [i,j]=key.split('_').map(Number)
  area(i*1200+600,j*1200+600,850)
  const m=[...world.houses(i*1200+600,j*1200+600,606)].find(m=>m.id===id)
  const plan=driveSurvey(m)
  assert(plan)
  const shuffled={...m,s:{...m.s,b:m.s.b.slice().reverse()}}
  assert.equal(driveSurvey(shuffled),plan)
  const duplicate={...m,s:{...m.s,b:[...m.s.b,m.r.slice()]}}
  assert(!driveSurvey(duplicate)&&!driveSurvey({...m,r:m.r.slice()}))
  for(const level of [0,1]){
    const size=level?120:60
    const b=new District(world,Math.floor(m.x-size*.5),Math.floor(m.z-size*.5),size,level,1)
    const q=frontagePlan(b,m),p=q.foot
    assert.equal(walkSignature(q),stamp)
    assert(walkReading({...q,m:shuffled})?.lawn&&!walkReading({...q,m:duplicate}))
    assert(!q.f.garage&&!q.yard&&p.lawnStart&&!p.joined)
    assert.equal(!!q.f.gardenFront,!!plan.garden)
    // A mismatched title, a measured yard, or a newly obstructed
    // second crossing must leave the inferred plan wholly unchanged.
    const old=plan.aprons?{ax:-2061.45898,az:-7477.23369,bx:-2072.76589,bz:-7466.51062,
      half:1.397,t:-11.18426,drive:true,side:true}:undefined
    const trial={...q,drive:old,paths:[],foot:{...p}}
    delete trial.foot.lawnStart
    assert.equal(walkSignature(trial),plan.before)
    for(const edit of [{x:q.x+.32},{yard:true},{m:duplicate},{}]){
      const test={...trial,paths:[],...edit}
      let calls=0
      measuredDrives(world,test,()=>++calls===2,()=>q.drive.t)
      assert.equal(calls,Object.keys(edit).length?0:2)
      assert(!test.paths.length&&test.drive===old)
    }
    const paths=accessPaths(b,5)
    const lanes=[q.drive,...q.paths.filter(a=>a.drive&&!a.joined&&a!==q.drive)]
    assert.equal(lanes.length,2)
    const local=(x,z)=>[(x-p.bx)*q.tx+(z-p.bz)*q.tz,(x-p.bx)*q.nx+(z-p.bz)*q.nz]
    const [a,h]=local(q.entry.x,q.entry.z)
    assert(Math.hypot(a-u,h-v)<.001)
    assert.equal(stepPlan(world,m,q.f).count,steps)
    assert(Math.abs(stoopHeight(world,m,q.entry.x,q.entry.z)-q.entry.y)<.05)
    ramps+=probeRamps(b,paths,lanes)
    const neighbours=paths.filter(a=>!q.paths.includes(a))
    const fences=boundaryRuns(b,4),fixtures=frontageFixtures(b,3)
    const dist=(x,z,r)=>Math.sqrt(nearSegment(x,z,r.ax,r.az,r.bx,r.bz))
    treesIn(b)
    const lines=[]
    for(const c of lanes){
      const {ax,az,bx,bz,half,kerbHalf}=c
      assert(paths.includes(c)&&!c.joined&&c.drive&&c.fullPaving&&!finishFor(c).strips)
      assert(!trunkInPath(ax,az,bx,bz,Math.max(kerbHalf,half)+.09,world))
      assert(!blockedCrossing(world,c))
      const len=Math.hypot(ax-bx,az-bz),n=Math.ceil(len/.175)
      for(const off of [-.88,0,.88]){
        let prior
        for(let k=0;k<=n;k++){
          const t=k/n,side=off*(half+(kerbHalf-half)*Math.min(1,t*len/c.kerbRun))
          const x=ax+(bx-ax)*t+side*(bz-az)/len
          const z=az+(bz-az)*t-side*(bx-ax)/len
          const msg=id+' '+local(x,z).map(r=>r.toFixed(3))
          assert(!world.blocked(x,z,.115),'Wall '+msg)
          assert(!fences.some(f=>dist(x,z,f)<.127),'Fence '+msg)
          assert(!fixtures.some(f=>Math.hypot(x-f.x,z-f.z)<f.r+.089),'Post '+msg)
          assert(!neighbours.some(f=>dist(x,z,f)<f.half+.082),'Neighbour '+msg)
          assert(!b.obstacles.some(([u,v,h,w])=>Math.hypot(u-x,v-z)<Math.min(h,w)+.108),'Tree '+msg)
          const y=groundAt(b,x,z)
          if(prior!=null)maxRise=Math.max(maxRise,Math.abs(y-prior))
          prior=y
          probes++
        }
      }
      lines.push([...local(ax,az),...local(bx,bz),half,kerbHalf])
    }
    const pads=q.paths.filter(a=>a.slab)
    assert.equal(pads.length,plan.aprons?.length??0)
    for(const [index,pad] of pads.entries()){
      assert(paths.includes(pad)&&pad.joined&&pad.enclosed&&!blockedCrossing(world,pad))
      const [a,end,c,d]=pad.slab
      const mix=([x,z],[u,v],t)=>[x+(u-x)*t,z+(v-z)*t]
      for(let k=0;k<=32;k++){
        const left=mix(a,end,k/32),right=mix(d,c,k/32)
        if(k>=4&&k<=29)assert(dist(...right,lanes[index])<lanes[index].half-.125)
        for(let j=0;j<=16;j++){
          const [x,z]=mix(left,right,j/16)
          assert(!world.blocked(x,z,.084)&&!fences.some(f=>dist(x,z,f)<.15))
          assert(!b.obstacles.some(([u,v,h,w])=>Math.hypot(u-x,v-z)<Math.min(h,w)+.108))
          probes++
        }
      }
    }
    if(!level)output.push({key,id,frame:[p.bx,p.bz,q.tx,q.tz,q.nx,q.nz],lines,aprons:plan.aprons})
  }
}
assert(maxRise<.13,"Rise "+maxRise)
if(process.argv.includes('--survey'))console.log(JSON.stringify(output))
else console.log({sites:output.length,probes,ramps,maxRise})
