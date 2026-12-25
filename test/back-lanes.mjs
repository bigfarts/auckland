// node test/back-lanes.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {backLanes} from '../src/auckland/streetscape-back-lanes.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {nearSegment,within} from '../src/auckland/world-math.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {roadLayers} from '../src/auckland/paving.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {kerbOutline} from '../src/auckland/streetscape-curbs.js'
import {walking} from '../scripts/auckland/inner-step-walk.mjs'

const {world,area,get}=district(),s=get('-6_2')
area(-6432,3313,185)
const paths=backLanes(world,s),mouths=paths.filter(p=>!p.joined)
assert.equal(paths.length,9)
assert.equal(mouths.length,3)
const unit=Math.hypot(.9,.435),c=.9/unit,h=.435/unit
const xy=(u,v)=>[u*c-v*h-6433.25,u*h+v*c+3319.8]
function paved(x,z){
  return paths.some(p=>{
    if(p.slab&&!within(p.slab.flat(),x,z))return false
    const u=p.bx-p.ax,v=p.bz-p.az,L=Math.hypot(u,v)
    const t=((x-p.ax)*u+(z-p.az)*v)/L
    return t>=-(p.slab?p.half:.17)&&t<=L+(p.slab?p.half:.05)&&
      Math.abs((x-p.ax)*v-(z-p.az)*u)<L*p.half
  })
}
for(const tier of [0,1]){
  const b=new District(world,-6480,3280,96,tier,1)
  const all=accessPaths(b),fences=boundaryRuns(b)
  const fence=(...pos)=>fences.some(p=>nearSegment(...xy(...pos),p.ax,p.az,p.bx,p.bz)<.085**2)
  assert(fence(0,12)&&fence(3.04,5.7)&&fence(-3.39,-1.50))
  assert(!fence(3.04,7)&&!fence(3.04,17)&&!fence(0,24)&&!fence(3.04,24))
  assert(!paved(...xy(3.54,10.32)),'Keep the strip beside the green roof')
  for(const p of paths)assert(all.includes(p)&&p.fullPaving&&p.drive&&p.observed)
  const houses=[...world.houses(b.cx,b.cz,56,true)]
  for(const [id,nx,nz] of [[3704152,.9659,.2587],[3705725,-.4175,.9087]]){
    const m=houses.find(m=>m.id===id),g=frontage(b,m).garage
    assert(g&&Math.hypot(nx-g.nx,nz-g.nz)<.002&&g.w>3.5)
    for(let j=-4;j<=4;j++){
      const t=j*g.w*.12
      assert(paved(g.x+nx*.12+nz*t,g.z+nz*.12-nx*t),'Unpaved shutter')
    }
  }
  const {kerbs}=roadLayers(b,3)
  const hits=kerbs.flatMap(({x,z,rings})=>rings.flatMap((ring,j)=>
    kerbOutline(b,x,z,ring,!!j,mouths,[]).events))
  assert.equal(hits.length,3)
  hits.sort((a,b)=>a.d-b.d)
  for(let i=1;i<hits.length;i++)assert(hits[i].d-hits[i-1].d<hits[i].w+hits[i-1].w,
    'An upright kerb between adjacent strips')
  for(const p of mouths)assert(sealDistance(world,p.bx,p.bz,2)<-.12)
}

// Changes to the local way, a plan, a barrier or an owner invalidate
// the registration as a whole. A new roof colour or pitch is harmless.
const one=s.b.find(r=>r[0]===3704152),r=s.r.find(r=>r[0]===29171583)
const replace=field=>value=>backLanes(world,{...s,[field]:value}).length
assert.equal(replace('b')([...s.b,one]),0)
assert.equal(replace('b')(s.b.filter(r=>r[0]!==3705725)),0)
assert.equal(replace('b')(s.b.map(m=>m===one?[m[0],m[1],m[2]+1,...m.slice(3)]:m)),0)
assert.equal(replace('b')(s.b.map(m=>m===one?[...m.slice(0,4),m[4]+1,...m.slice(5)]:m)),9)
assert.equal(replace('r')(s.r.filter(q=>q!==r)),0)
assert.equal(replace('l')([...s.l,[4,0,0,[7600,9320,7640,9330]]]),0)
assert.equal(replace('b')([...s.b].reverse()),9)

const walk=walking(world)
let worst=0,probes=0
for(const [a,t,b,v] of [
  [-2.093,-7.318,1.53,-8.01],[1.53,-8.01,1.53,43],
  [6.22,14.48,6.29,19.1],[6.29,19.1,1.53,19.7],
  [.62,-5.42,.62,44],[2.41,-5.42,2.41,44],
  [-1.08,23,-1.08,43],[4.32,25.44,4.32,44]
]){
  const l=Math.hypot(b-a,v-t),u=(b-a)/l,w=(v-t)/l
  const point=(_,d)=>xy(a+u*d,t+w*d)
  assert(!trunkInPath(...xy(a,t),...xy(b,v),.48,world))
  for(let d=.39;d<=l;d+=.076){
    const [x,z]=point(0,d)
    assert(paved(x,z)||sealDistance(world,x,z)<0,'Gap at '+[x,z])
  }
  const out=walk(point,l)
  assert(!out.blocked&&out.worst<.15)
  probes+=out.probes
  worst=Math.max(worst,out.worst)
}
console.log({bays:2,probes,worst})
