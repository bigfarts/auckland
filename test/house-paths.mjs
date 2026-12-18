// node test/house-paths.mjs           Urban, hilly and suburban entrances.
// node test/house-paths.mjs --all     Also test a busy residential block
//                                    in every populated survey sheet.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {gardenPath} from '../src/auckland/streetscape-garden.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {nearSegment} from '../src/auckland/world.js'
import {frontageFences} from '../src/auckland/streetscape-fronts.js'

const {world,area,get,keys}=district()
const full=process.argv.includes('--all'),diag=process.argv.includes('--diag')
const count={blocks:0,entries:0,aprons:0,flights:0,steps:0,handrails:0,edged:0,triangles:0},failures={}
function issue(kind,q){
  const record=failures[kind]??={count:0,sites:[]}
  record.count++
  if(record.sites.length<(diag?14:2))record.sites.push([q.m.id,q.entry?.x,q.entry?.z])
}
function scan(x,z,size=172){
  area(x,z,size*.5+231)
  const b=new District(world,x-size*.5,z-size*.5,size,0,1)
  const steps=new GardenSteps()
  count.blocks++
  for(const m of world.houses(x,z,size*.5)){
    if(m.r[6]!==1&&m.r[6]!==2)continue
    const q=frontagePlan(b,m)
    if(!q?.entry||q.depth<=q.rim+.5)continue
    count.entries++
    const toe=q.entry
    let near=Infinity
    for(const p of q.paths){
      if(!p.drive)near=Math.min(near,nearSegment(toe.x,toe.z,p.ax,p.az,p.bx,p.bz))
      if(p.porch){
        assert.equal(p.entryPath,q.foot)
        count.aprons++
      }
    }
    if(near>.122**2)issue('step off path',q)
    const old=b.gardenSteps?.length||0,begin=b.batches.get('aggregate')?.i.length||0
    const metal=b.batches.get('metal')?.i.length||0
    gardenPath(b,q)
    const n=(b.batches.get('aggregate')?.i.length||0)-begin
    if((b.gardenSteps?.length||0)===old){
      if(n)count.edged++
      continue
    }
    const a=b.gardenSteps.at(-1)
    steps.rebuild([{gardenSteps:[a]}])
    count.flights++
    count.steps+=a.steps.length/2
    const {x,z,tx,tz}=a
    let last=0,height
    if(Math.abs(tx*tx+tz*tz-1)>.0001)issue('axis',q)
    for(let i=0;i<a.steps.length;i+=2){
      const d=a.steps[i],y=a.steps[i+1]
      if(!Number.isFinite(d+y)||d-last<.2289)issue('run',q)
      if(i&&Math.abs(y-height)>.26001)issue('rise',q)
      const t=(d+last)*.5,px=x+tx*t,pz=z+tz*t
      if(Math.abs(steps.at(px,pz)-y)>.0001)issue('walking floor',q)
      if(y<groundAt(b,px,pz)+.113)issue('buried tread',q)
      for(const side of [-1,1]){
        const edge=(a.half+.191)*side
        if(steps.at(px+tz*edge,pz-tx*edge)!==-Infinity)issue('width',q)
      }
      last=d
      height=y
    }
    if((b.batches.get('metal')?.i.length||0)>metal)count.handrails++
    steps.rebuild([])
    assert.equal(steps.at(x,z),-Infinity)
  }
  for(const g of b.batches.values()){
    count.triangles+=g.i.length/3
    for(const k of ['p','n','u','c'])assert(g[k].every(Number.isFinite))
    assert(g.i.every(i=>i>=0&&i<g.p.length/3))
    for(let i=0;i<g.n.length;i+=3)assert(Math.hypot(g.n[i],g.n[i+1],g.n[i+2])>.956)
  }
}

// Paired survey checks on narrow plots. Only route walks over the
// existing aprons where both the imagery and vegetation agree. The
// last two controls have similar geometry but inconclusive cover.
for(const [id,x,z,shared] of [
  [1018165,-2172.5,44568.5,true],[4192922,13120.5,17616.5,true],
  [3865168,-1485.5,-7433.5,true],[5207826,-5829.5,38528.5,true],
  [3716188,-6625.5,6738.5,true],[3936326,2471.5,6853.5,false],
  [4078920,12604,5156,false]
]){
  area(x,z,378)
  const b=new District(world,x-30,z-30,60,0,1)
  const m=[...world.houses(x,z,38,true)].find(m=>m.id===id)
  const q=frontagePlan(b,m),p=q.foot,g=q.drive
  assert.equal(p.joined,shared,'unexpected entrance state at '+id)
  if(!shared)continue
  const to=(x,z,e)=>Math.sqrt(nearSegment(x,z,e.ax,e.az,e.bx,e.bz))
  assert(g.drive&&!g.joined&&p.half>.51)
  assert.equal(g.landing.sign,-p.landing.sign,'landing turns away from porch at '+id)
  for(const leg of [p,g]){
    const {l,r,a,c}=leg.landing
    assert(l<r&&a>0&&c>0,'missing infill beside porch at '+id)
  }
  assert(to(x,z,p)>p.half+.724,'new turn conflicts with observed crown')
  assert(to(p.bx,p.bz,g)<g.half-p.half,'footpath does not enter drive')
  const toe=q.entry||{x:q.f.door.x,z:q.f.door.z}
  assert(q.paths.some(e=>e.porch&&e.entryPath===p&&to(toe.x,toe.z,e)<.01&&
    to(p.ax,p.az,e)<.01),'porch left behind')
  const fence=frontageFences(b,4)
  for(const e of [p,g])for(let i=0;i<=40;i++){
    const a=i/40,u=e.ax+a*(e.bx-e.ax),v=e.az+a*(e.bz-e.az)
    assert(!fence.some(w=>to(u,v,w)<.534),'barrier across approach at '+id)
    assert(!world.blocked(u,v,.339,m=>m.id!==id),'blocked approach at '+id)
  }
}

for(const [x,z] of [[-1266,345],[-1182,317],[-230,-174],[-169,2994],[-711,583],
  [-1445,2718],[-1243,2368],[-151,1058],[-327,1066],[1377,-9825],[-4213,-6633],
  [-8946,3513],[15943,4321],[5355,13342],[-24105,-2591],[7013,14117],[-2441,-8379],
  [-9211,-27311],[-13146,2673],[-1091,6047],[-23471,1456],[-4112,-6617],
  [-1668,4104],[-1542,762],[3812,-5614],[-3113,-4248],[312,4055],[-843,3387]])scan(x,z)

if(full)for(const key of keys){
  const sheet=get(key),bins=new Uint16Array(100)
  let best=-1
  for(const r of sheet.b){
    if(r[6]!==1&&r[6]!==2)continue
    const u=Math.floor(r[1][0]/1200),v=Math.floor(r[1][1]/1200)
    if(u<0||u>9||v<0||v>9)continue
    const idx=u+v*10
    bins[idx]++
    if(best<0||bins[idx]>bins[best])best=idx
  }
  if(best>=0&&bins[best]>2)scan(sheet.x+120*(best%10)+60,sheet.z+120*Math.floor(best/10)+60,120)
}
console.log(JSON.stringify({count,failures},null,diag?2:0))
assert.deepEqual(failures,{})
assert(count.entries>122&&count.edged>10&&count.flights>4&&count.steps>20&&count.aprons>0)

