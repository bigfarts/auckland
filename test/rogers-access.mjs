// node test/rogers-access.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {backLanes} from '../src/auckland/streetscape-back-lanes.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {finishFor} from '../src/auckland/access-surface.js'
import {homes} from '../src/auckland/homes.js'
import {stepPlan,stoopHeight} from '../src/auckland/architecture-steps.js'
import {accessPaths,frontagePlan} from '../src/auckland/streetscape-access.js'
import {nearSegment,within} from '../src/auckland/world-math.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {roadLayers} from '../src/auckland/paving.js'
import {kerbOutline} from '../src/auckland/streetscape-curbs.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {walking} from '../scripts/auckland/inner-step-walk.mjs'

const {world,area,get}=district(),s=get('10_15')
area(12716,19041,183)
const c=.9369802048,h=-.3493824492
const xy=(u,t)=>[12731.75+c*u+h*t,19053+h*u-c*t]
const paths=backLanes(world,s).filter(p=>p.backLane===4174433)
const mouths=paths.filter(p=>!p.joined)
assert.equal(paths.length,8)
assert.equal(mouths.length,1)
const [mouth]=mouths
assert(sealDistance(world,mouth.bx,mouth.bz,1)<-.12)
assert(world.roadAt(mouth.bx,mouth.bz,1,r=>r.id===150718748))
// The private tyre strips meet at the solid public crossing beside
// the neighbour's driveway. Preserve the divider inside the property.
const paired=sheet=>backLanes(world,sheet).filter(p=>p.backLane===4173994)
const pair=paired(s),[bay,tracks,crossing]=pair
assert.equal(paired({...s,b:s.b.filter(r=>r[0]!==4173994)}).length,0)
assert.equal(paired({...s,parcels:null}).length,0)
assert(bay.slab&&bay.joined&&tracks.joined&&!crossing.joined)
assert(!tracks.enclosed&&finishFor(tracks).strips&&!finishFor(crossing).strips)
assert.equal(tracks.grassCentre[2],.474)
assert(sealDistance(world,crossing.bx,crossing.bz,1)<-.12)
const wd=(u,d)=>xy(u,d+.0334*u)
function paved(u,t,surfaces=paths){
  const [x,z]=xy(u,t)
  return surfaces.some(p=>{
    if(p.slab&&!within(p.slab.flat(),x,z))return false
    const a=p.bx-p.ax,b=p.bz-p.az,l=Math.hypot(a,b)
    const d=((x-p.ax)*a+(z-p.az)*b)/l
    return d>=-(p.slab?p.half:.17)&&d<=l+(p.slab?p.half:.05)&&
      Math.abs((x-p.ax)*b-(z-p.az)*a)<l*p.half
  })
}

for(const tier of [0,1]){
  const b=new District(world,12657,18979,122,tier,1)
  const all=accessPaths(b),walls=boundaryRuns(b)
  const m=[...world.houses(12733,19056,6,true)].find(o=>o.id===4174433)
  const {garage:g}=frontage(b,m)
  assert(Math.hypot(g.x-12731.75,g.z-19053)<.01&&g.w>4.88)
  for(let u=-2.4;u<=2.41;u+=.12)assert(paved(u,.085),'Shutter '+u)
  assert(paved(7.52,10.84)&&paved(7.91,17.28))
  assert(!paved(0,21.2)&&!paved(0,23.3),'Unexpected exit on Toro Lane')
  assert(!paved(9.6,15)&&!paved(-5.1,9),'Neighbouring lawn')
  for(const e of paths)assert(all.includes(e)&&e.observed&&e.drive&&e.fullPaving)
  const {kerbs}=roadLayers(b,3)
  const hits=kerbs.flatMap(({x,z,rings})=>rings.flatMap((ring,j)=>
    kerbOutline(b,x,z,ring,!!j,mouths,[]).events))
  assert.equal(hits.length,1)
  const joined=kerbs.flatMap(({x,z,rings})=>rings.flatMap((ring,j)=>
    kerbOutline(b,x,z,ring,!!j,[mouth,crossing],[]).events))
  assert.equal(joined.length,2)
  assert(Math.abs(joined[1].d-joined[0].d)<joined[0].w+joined[1].w)
  for(const p of pair)assert(all.includes(p))
  for(let u=-50.5;u< -27.6;u+=.12){
    const [x,z]=wd(u,13.81)
    assert(!world.blocked(x,z,1))
    assert(!walls.some(e=>nearSegment(x,z,e.ax,e.az,e.bx,e.bz)<1.04**2))
    for(const d of [13.18,14.42])assert(paved(u,d+.0334*u,pair))
  }
  assert(walls.some(e=>nearSegment(...wd(-44.61,10.4),e.ax,e.az,e.bx,e.bz)<.12**2))
  // Preserve both dividers. The northern drive serves another property.
  for(const u of [-38,-25]){
    const t=.0334*u
    for(const y of [15.36,19.03])assert(walls.some(e=>
      nearSegment(...xy(u,t+y),e.ax,e.az,e.bx,e.bz)<.097**2))
    assert(!paved(u,t+20.87)&&world.roadAt(...xy(u,t+20.87),.15,r=>r.id===1567833441))
  }
  for(let u=-50;u<=2;u+=.22){
    const t=17.16+.0349*u
    const [x,z]=xy(u,t)
    assert(paved(u,t)&&!world.blocked(x,z,1.17),'Turn at '+u)
    assert(!walls.some(e=>nearSegment(x,z,e.ax,e.az,e.bx,e.bz)<1.17**2))
  }
}

const active=sheet=>backLanes(world,sheet).some(p=>p.backLane===4174433)
assert(!active({...s,parcels:null}))
for(const id of [4174433,4174434])assert(!active({...s,b:s.b.filter(r=>r[0]!==id)}))
for(const id of [150718748,1567833441,647126142])assert(!active({...s,r:s.r.filter(r=>r[0]!==id)}))
assert(active({...s,b:[...s.b].reverse()}))

const walk=walking(world)
let worst=0,probes=0
for(const [u,t,v,d] of [
  [7.48,10.61,7.38,17.35],[.85,15.8,7.38,17.35],
  ...[-.8,0,.8].flatMap(j=>[[j,0,j,17.16+j],[2,17.23+j,-51.31,15.37+j]])
]){
  const span=Math.hypot(u-v,t-d)
  const at=a=>[u+(v-u)*a/span,t+(d-t)*a/span]
  assert(!trunkInPath(...xy(u,t),...xy(v,d),.32,world))
  for(let i=.35;i<span;i+=.083){
    const [w,y]=at(i)
    assert(paved(w,y)||sealDistance(world,...xy(w,y))<0,'Gap at '+[w,y])
  }
  const r=walk((_,a)=>xy(...at(a)),span)
  assert(!r.blocked&&r.worst<.16,JSON.stringify([u,t,v,d,r]))
  probes+=r.probes
  worst=Math.max(worst,r.worst)
}
for(const d of [13.18,13.81,14.42]){
  const r=walk((_,v)=>wd(-27.5-v,d),23.76)
  assert(!r.blocked&&r.worst<.16)
  probes+=r.probes
  worst=Math.max(worst,r.worst)
}
const at=(u,v)=>[0,1].map(k=>{
  const [a,b,c,d]=bay.slab
  return (1-v)*((1-u)*a[k]+u*b[k])+v*((1-u)*d[k]+u*c[k])
})
for(let i=0;i<=30;i++)for(let j=0;j<=40;j++)
  assert(!world.blocked(...at(i/30,j/40),.09))
for(const t of [.18,.5,.82]){
  const [x,z]=at(t,0),[a,b]=at(t,1.21),span=Math.hypot(a-x,b-z)
  assert(!trunkInPath(x,z,a,b,.83,world))
  const r=walk((_,d)=>at(t,d*1.21/span),span)
  assert(!r.blocked&&r.worst<.03)
  probes+=r.probes
  worst=Math.max(worst,r.worst)
}
// Check the actual concrete, the loaded toe and the truncated side
// of the flight beside the projecting wing. The step centre differs
// from the door centre. Keep the Toro Lane verge intact.
const home=[...world.houses(12740,19047,16,true)].find(o=>o.id===4174434)
const missing=frontage({region:world},{...home,s:{...home.s,parcels:null}})
assert(!missing.courtLanding&&Math.abs(missing.door.x-12739.208)<.005)
for(const tier of [0,1]){
  const b=new District(world,home.x-.01,home.z-.01,.02,tier,1)
  const f=frontage(b,home),e=f.front
  const pt=(u,v)=>[e.cx+u*e.nz+v*e.nx,e.cz-u*e.nx+v*e.nz]
  const p=stepPlan(world,home,f)
  assert(f.door.inferred&&!f.door.observed&&p.heel)
  assert(Math.hypot(f.door.x-12735.91848,f.door.z-19042.0797)<.005)
  assert(!frontagePlan(b,home)?.paths?.length)
  assert.equal(p.count,4)
  assert(Math.abs(p.base+p.y-31.436)<.002&&Math.abs(p.width-4.412)<.002)
  assert(Math.abs(stoopHeight(world,home,...pt(2.2,-.45))-31.436)<.002)
  homes(b)
  const mesh=b.finish()
  for(let step=1;step<=p.count;step++){
    const y=p.base+p.y-step*p.rise
    const end=p.depth+step*p.run
    let left=Infinity,right=-Infinity
    for(const {p:v,n} of mesh.parts){
      for(let i=0;i<v.length;i+=3){
        if(n[i+1]<112||Math.abs(v[i+1]-y)>.003)continue
        const dx=mesh.x+v[i]-e.cx,dz=mesh.z+v[i+2]-e.cz
        const u=dx*e.nz-dz*e.nx,d=dx*e.nx+dz*e.nz
        if(d<end-p.run-.045||d>end+.045)continue
        left=Math.min(left,u)
        right=Math.max(right,u)
      }
    }
    assert(left<-1&&right>3.34)
    for(const u of [-.61,2.74])assert(Math.abs(stoopHeight(world,home,...pt(u,end-.17))-y)<.002)
  }
  if(tier)continue
  for(const u of [-.6,p.x,.97,1.466,2.2,2.899]){
    // At the eastern edge turn toward the driveway after clearing
    // the last step. The apron tapers beside the garden bed.
    const route=(_,d)=>pt(Math.max(u,Math.min(0,(d-2.06)*.81-.63)),d)
    for(let d=1.89;d<6.1;d+=.08){
      const [x,z]=route(0,d),a=x-12731.75,v=z-19053
      assert(paved(a*c+v*h,a*h-v*c),JSON.stringify([u,d]))
    }
    const r=walk(route,6.1)
    assert(!r.blocked&&r.worst<.17,JSON.stringify([u,r]))
    probes+=r.probes
    worst=Math.max(worst,r.worst)
  }
}
console.log({probes,worst})
