// node test/attached-paths.mjs [--all] [--diag]
// Check townhouse sills, shared lanes and walking surfaces against
// the same grades and parcel data that the worker receives.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {attachedCandidate,attachedPlan} from '../src/auckland/architecture-attached.js'
import {accessPaths,frontagePlan} from '../src/auckland/streetscape-access.js'
import {attachedSteps,terraceLips} from '../src/auckland/streetscape-attached.js'
import {patioPlan} from '../src/auckland/streetscape-row-gardens.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {groundAt,groundStep} from '../src/auckland/streetscape-height.js'
import {streetParking} from '../src/auckland/parking.js'
import {streetPanel} from '../src/auckland/streetscape-curbs.js'
import {ngaohoBays} from '../src/auckland/streetscape-ngaoho.js'
import {rainGardenEdge,ngaohoAisle} from '../src/auckland/streetscape-lanes.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {nearSegment} from '../src/auckland/world.js'
import {vergeLanes} from '../src/auckland/streetscape-verge.js'

const {area,world,get,keys}=district()
const full=process.argv.includes('--all'),diag=process.argv.includes('--diag')
const count={rows:0,doors:0,garages:0,matched:0,partial:0,steps:0,links:0,patios:0,gates:0,probes:0,lanes:0,road:0}
const seen=new Set(),failures={}
const round=n=>Math.round(n*1000)/1000
function failure(reason,m,q,p){
  const f=failures[reason]??={n:0,sites:[]}
  f.n++
  if(f.sites.length<(diag?6:1))f.sites.push([m.id,q.index,p?.drive?'drive':'walk',
    round(p?.ax??q.e.cx),round(p?.az??q.e.cz),p?.way])
}

function aisleCheck(){
  area(2380,-760,331)
  const ways=new Set()
  for(const s of world.tiles.values())for(const [id,k,width,,,,,p] of s.r){
    if(!ngaohoAisle(id))continue
    assert.equal(k,9)
    const points=p.map((n,i)=>n+(i%2?s.z:s.x)*20)
    if(ways.has(id))continue
    ways.add(id)
    for(let i=2;i<points.length;i+=2){
      const a=points[i-2]*.05,c=points[i-1]*.05,u=points[i]*.05,v=points[i+1]*.05
      assert(!trunkInPath(a,c,u,v,width*.005,world))
      const n=Math.ceil(Math.hypot(u-a,v-c)/.125)
      for(let j=0;j<=n;j++){
        const x=a+(u-a)*j/n,z=c+(v-c)*j/n
        assert(!world.blocked(x,z,width*.005+.145))
        count.lanes++
      }
    }
  }
  assert.equal(ways.size,3)
}
function laybyCheck(){
  // Both sides of the survey join at x=2400 have to give the same
  // signed seal distance. Neither parking stall consumes a traffic lane.
  const centres=[]
  const d=Math.hypot(24.25,32.7),tx=24.25/d,tz=32.7/d
  const point=(u,v)=>[2391.45+u*tx-v*tz,-809.8+u*tz+v*tx]
  const count0=count.road
  for(let t=17.94;t<32.49;t+=.064){
    const a=point(t,3.96)
    assert(sealDistance(world,...a)<-1.089)
    assert(Math.abs(sealDistance(world,...point(t,5.117)))<.017)
    count.road+=2
  }
  for(const [x,z] of [[2396.5,-794.5],[2408.36,-778.51],[2404,-800.34],[2416.06,-784.2]])
    assert(sealDistance(world,x,z,2.45)>1.51)
  for(const level of [0,1])for(const ox of [2280,2400]){
    const b=new District(world,ox,-840,120,level,1)
    if(!level){
      streetParking(b)
      for(const car of b.cars){
        const x=car[2],z=car[4]
        const u=(x-2391.45)*tx+(z+809.8)*tz,v=(z+809.8)*tx-(x-2391.45)*tz
        if(u<17.94||u>32.49||v<2.86||v>5.15)continue
        assert(Math.abs(v-3.961)<.052)
        for(const s of [-2.446,2.446])for(const r of [-.971,.971])
          assert(sealDistance(world,...point(u+s,v+r))<-.119)
        centres.push(u)
      }
    }
    const height=(x,z)=>groundAt(b,x,z),step=groundStep(b)
    ngaohoBays(b,(quad,col,h)=>streetPanel(b,height,step,quad,col,h))
    const m=b.batches.get('kerb')
    const vertex=i=>[b.ox+m.p[i*3],m.p[i*3+1],b.oz+m.p[i*3+2]]
    for(let j=0;j<m.i.length;j+=3){
      const [a,c,d]=m.i.slice(j,j+3).map(vertex)
      assert(m.n[m.i[j]*3+1]>.966)
      for(let i=0;i<=4;i++)for(let l=0;l<=4-i;l++){
        const [x,y,z]=a.map((v,k)=>v+((c[k]-v)*i+(d[k]-v)*l)*.25)
        const delta=y-height(x,z)
        assert(delta>.0032&&delta<.0048)
        assert(sealDistance(world,x,z)<.018)
        count.road++
      }
    }
  }
  assert.equal(centres.length,2)
  assert(Math.abs(centres[0]-centres[1])>6)
  assert(count.road-count0>12200)
}
function gardenCheck(){
  area(-10417,2278.45)
  const r=[...world.segments(-10417,2278.45,60)].find(q=>q.id===35129612&&q.vertex===10)
  assert(Math.abs(r.half-2.55)<.01)
  let raised=0
  for(let t=.05;t<r.len-.05;t+=.024)for(const side of [1,-1]){
    const u=r.ax+r.tx*t+side*r.tz*r.half,v=r.az+r.tz*t-side*r.tx*r.half
    assert(Math.abs(sealDistance(world,u,v))<.018)
    if(rainGardenEdge(u,v)){
      assert.equal(side,-1)
      raised++
    }
    count.road++
  }
  assert(raised>1400&&raised<1480)
}

function threshold(m,q,b,p,drive){
  const o=drive?q.garage:q.door
  const {cx,cz,nx,nz}=q.e
  const x=cx+o.x*nz,z=cz-o.x*nx
  if(drive)count.garages++
  else count.doors++
  if(!p){failure('no sill',m,q,p);return}
  if(p.way)count.matched++
  else count.partial++
  assert(Math.hypot(p.ax-x,p.az-z)<1e-6)
  assert(p.half>.333&&p.half<2.52)
  assert(!trunkInPath(x,z,p.bx,p.bz,p.half,world))
  const dx=p.bx-x,dz=p.bz-z,length=Math.hypot(dx,dz)
  assert(length>.131)
  const n=Math.ceil(length/.488)
  for(let j=1;j<=n;j++){
    const u=x+j*dx/n,v=z+j*dz/n
    if(world.blocked(u,v,.028)){
      failure('crossed wall',m,q,p)
      break
    }
    count.probes++
  }
  if(p.way){
    let near=Infinity
    for(const r of world.segments(p.bx,p.bz,6)){
      if(r.id!==p.way)continue
      for(const a of [r,...vergeLanes(r)]){
        near=Math.min(near,Math.sqrt(nearSegment(p.bx,p.bz,a.ax,a.az,a.bx,a.bz))-a.half)
      }
    }
    if(near>.088)failure('missed end',m,q,p)
  }
  if(!drive){
    const old=b.gardenSteps?.length??0
    attachedSteps(b,[p])
    if((b.gardenSteps?.length||0)>old){
      const step=b.gardenSteps.at(-1)
      const walk=new GardenSteps()
      walk.rebuild([{gardenSteps:[step]}])
      assert(Math.abs(step.steps[1]-q.y+.017)<1e-5)
      let last=0
      for(let j=0;j<step.steps.length;j+=2){
        const d=step.steps[j],h=step.steps[j+1]
        const v=(last+d)*.5
        assert(d>last&&Number.isFinite(h))
        const a=x+nx*v,c=z+nz*v
        assert(Math.abs(walk.at(a,c)-h)<1e-5)
        if(h<groundAt(b,a,c)+.121)failure('step buried',m,q,p)
        last=d
        count.steps++
      }
      assert(last<q.limit&&last<p.gap)
    }
  }
}
function scan(m){
  if(seen.has(m.id))return
  const faces=attachedPlan(world,m)
  if(!faces)return
  seen.add(m.id)
  count.rows++
  const b=new District(world,m.x-92,m.z-92,184,0,1)
  const links=accessPaths(b,2).filter(p=>p.row===m.id)
  assert(!frontagePlan(b,m))
  for(const q of faces){
    if(!q.front)continue
    for(const drive of [false,true]){
      if(!(drive?q.garage:q.door))continue
      const p=links.find(p=>p.unit===q&&p.drive===drive)
      threshold(m,q,b,p,drive)
    }
  }
  for(const patio of patioPlan(world,m)){
    const {q,opening,gate,depth,slide}=patio
    const {nx,nz,cx,cz}=q.e
    const matching=links.filter(p=>p.patio===patio)
    const launch=matching.find(p=>p.slot),entry=matching.find(p=>p.gate)
    count.patios++
    if(!launch){failure('blocked patio',m,q,entry);continue}
    if(!entry){failure('blocked gate',m,q,launch);continue}
    assert(Math.hypot(launch.ax-cx-slide.x*nz,launch.az-cz+slide.x*nx)<1e-5)
    assert(Math.abs(launch.half-(slide.r-slide.l)*.5)<=.141||launch.half>=.493)
    assert(launch.gap<=1.296)
    const x=cx+gate*nz+depth*nx,z=cz-gate*nx+depth*nz
    assert(nearSegment(x,z,entry.ax,entry.az,entry.bx,entry.bz)<1e-6)
    assert(Math.abs(entry.half*2+.08-opening)<1e-6)
    for(const p of matching){
      assert(!trunkInPath(p.ax,p.az,p.bx,p.bz,p.half,world))
      if(p.way){
        assert(p.walk&&Math.hypot(x-p.ax,z-p.az)<1e-5)
        count.gates++
      }
    }
    attachedSteps(b,[launch])
  }
  // The high-resolution rolling mask has a much smaller footprint
  // than a housing block. Its cut still includes the far end unit.
  for(const p of [links[0],links.at(-1)]){
    if(!p)continue
    const close=new District(world,p.ax-24,p.az-24,48,1,1)
    assert(accessPaths(close,2).includes(p))
  }
  for(const quad of terraceLips(b,links)){
    assert.equal(quad.length,4)
    assert(quad.flat().every(Number.isFinite))
    count.links++
  }
  for(const batch of b.batches.values()){
    for(const key of ['p','n','u','c'])assert(batch[key].every(Number.isFinite))
  }
}

gardenCheck()
aisleCheck()
laybyCheck()
for(const m of world.houses(2380,-760,94))scan(m)
if(full)for(const key of keys){
  const s=get(key)
  if(!s.b.some(attachedCandidate))continue
  area(s.x+600,s.z+600,834)
  for(const m of world.houses(s.x+600,s.z+600,600))
    if(attachedCandidate(m.r))scan(m)
}
console.log(JSON.stringify({count,failures}))
assert(count.rows>=5&&count.doors>=52&&count.garages>29&&count.links>50&&count.steps>3&&count.patios>=24&&count.gates>=24)
assert.deepEqual(failures,{})
