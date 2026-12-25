// node test/corner-yard.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {height,skyline,raw} from './terrace-rays.mjs'
import {outlook} from '../src/auckland/outlook-build.js'
import {fittedPages} from '../src/auckland/architecture-tint-volumes-data.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {treesIn} from '../src/auckland/forest.js'
import {accessPaths,frontagePlan} from '../src/auckland/streetscape-access.js'
import {finishFor} from '../src/auckland/access-surface.js'
import {surveyedYard} from '../src/auckland/streetscape-yard-survey.js'
import {terraceWalks} from '../src/auckland/streetscape-terrace-walks.js'
import {frontageFixtures,boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {roadLayers} from '../src/auckland/paving.js'
import {kerbOutline} from '../src/auckland/streetscape-curbs.js'
import {toVilla} from '../src/auckland/archive.js'
import {Stream} from '../src/auckland/stream.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'

const id=-157243307433,key='-7_-7'
const {world,area,get}=district()
const {sections:{base:[x,z,c,s]},owner}=fittedPages[key].plans.find(r=>r.id===id)
const xy=(u,w)=>[x+c*u+s*w,z+s*u-c*w]
const at=(u,w,a,d)=>Math.hypot(x+c*u+s*w-a,z+s*u-c*w-d)<.046
area(x,z,166)
const m=world.houses(x,z,4,true).find(q=>q.id===id)
const block=level=>new District(world,x-19,z-25,58,level,1)
const b=block(0),p=frontagePlan(b,m),f=p.f
assert(p.yard&&p.foot.maskOnly&&!f.garage&&!p.yard.gates.length)
assert.equal(p.road.id,173394495)
assert(at(2.58,-4.76,f.door.x,f.door.z))
const d=p.drive
assert(at(4.03,-9.61,d.ax,d.az)&&d.half>2.9&&sealDistance(world,d.bx,d.bz,2)<-.12)
assert(roadLayers(b,3).kerbs.some(({x,z,rings})=>rings.some((path,j)=>
  kerbOutline(b,x,z,path,!!j,[d],[]).events.some(e=>e.w>d.half))))
assert(at(3.84,-4.84,p.paths[1].ax,p.paths[1].az))
assert.equal(finishFor(p.paths[1]).kind,1)
const paths=accessPaths(b,3)
assert(p.paths.every(a=>paths.includes(a)&&a.observed))
assert.equal(p.paths.filter(a=>!a.joined).length,1)
const screens=boundaryRuns(b,2)
for(const w of p.yard.walls){
  assert(w.kind==='timber'&&w.col<0x504040&&w.boards.flush)
  assert(screens.some(a=>a.ax===w.ax&&a.bz===w.bz&&a.kind===w.kind))
}
assert(frontageFixtures(b,3).some(t=>t.kind==='letterbox'&&at(1.018,-9.234,t.x,t.z)))
const moved=structuredClone(m.r)
moved[1][0]++
assert(!surveyedYard(world,{...m,r:moved},f))
assert(!surveyedYard(world,m,{...f,door:{...f.door,x:f.door.x+.17}}))
assert(!surveyedYard(world,m,{...f,garage:f.door}))
for(const way of [173394495,1409918850,1230448710]){
  const r=m.s.r.map(row=>row[0]===way?structuredClone(row):row)
  r.find(row=>row[0]===way)[7][1]++
  assert(!surveyedYard(world,{...m,s:{...m.s,r}},f))
}

// Overlap copies keep all junctions in place. Reject revised road nodes.
for(const j of [-7,-6]){
  const walk=get('-7_'+j).r.find(r=>r[0]===1409918850)
  const absolute=a=>a.map((v,i)=>i%2&&j===-6?v+24000:v)
  const rawWay=[18563,24001,18160,23817,16870,23176]
  const edited=absolute(walk[7])
  assert.deepEqual([...edited.slice(0,4),...edited.slice(-2)],rawWay)
  const check=structuredClone(walk)
  terraceWalks([check],-7,j)
  assert.deepEqual(check,walk)
  check[7]=absolute(rawWay)
  check[7][3]++
  terraceWalks([check],-7,j)
  assert.equal(check[7].length,6)
}
const walk=u=>-10.36-.019*u
for(let u=-5;u<=60;u+=.25){
  const edge=world.roadAt(...xy(u,walk(u)),1,r=>r.id===1409918850,true)
  assert(edge&&edge.d<.053)
}

const packed=skyline(outlook(raw('outlook',key)).city,m.s,owner)
let rays=0
for(const level of [0,1,2]){
  const local=new District(world,m.x-.01,m.z-.01,.02,level,1)
  homes(local)
  const data=local.finish()
  const mesh=data.parts.filter(p=>p.id==='archIron')
  if(level<2){
    // Brick on the low return must retain the registered 79 mm
    // vertical course through the same datum as the front wall.
    let count=0
    for(const part of data.parts)if(part.id==='homeBrick'){
      for(let i=0;i<part.p.length;i+=3){
        const dx=local.ox+part.p[i]-x,dz=local.oz+part.p[i+2]-z
        if(dx*c+dz*s<6.11)continue
        const v=part.u[i/3*2+1]
        assert(Math.abs(v-2080-(part.p[i+1]-16.5)*.086/.079)<.001)
        count++
      }
    }
    assert(count>=20)
  }
  for(const u of [5.63,6.24,6.58])for(let w=-4;w<=2;w+=.25){
    const [a,d]=xy(u,w),expected=16.5+3.264-.074*w
    assert(Math.abs(height(mesh,a-local.ox,d-local.oz)-expected)<.014)
    assert(Math.abs(height(packed,a,d)-expected)<.044)
    rays++
  }
  const out=level?block(level):b
  homes(out)
  streetscape(out)
  if(level<2)treesIn(out)
  for(const part of out.finish().parts){
    for(const values of [part.p,part.c,part.n,part.u])assert(values.every(Number.isFinite))
    assert(part.i.every(i=>i>=0&&3*i<part.p.length))
  }
  if(level<2){
    for(const [u,w] of [[-1.98,-12.34],[-5.15,-8.52],[-1.155,-8.5],[1.09,-7.33],[7.55,-8.7]]){
      assert(out.crowns.some(t=>at(u,w,t.x+out.ox,t.z+out.oz)),'Missing plant '+[level,u,w])
    }
  }
}

// The footway continues beyond the corner block. Include the two
// adjoining lots, their trees and all street furniture in the probe.
const next=new District(world,x+39,z-8,49,0,1)
homes(next)
streetscape(next)
treesIn(next)
const neighbours=[[b,-958298217,6],[next,-958298218,4]]
for(const [tile,id,count] of neighbours){
  const house=world.houses(tile.cx,tile.cz,47,true).find(m=>m.id===id)
  const plan=frontagePlan(tile,house),aprons=plan.paths.filter(p=>!p.joined)
  assert.equal(aprons.length,count)
  assert(plan.foot.maskOnly)
  assert.equal(!!plan.f.garage,id===-958298217)
  const stale={...plan.f,garage:plan.f.garage?null:plan.f.door}
  assert(!surveyedYard(world,house,stale))
  const paths=accessPaths(tile,12),kerbs=roadLayers(tile,7).kerbs
  for(const strip of aprons){
    assert(paths.includes(strip)&&strip.drive&&strip.observed&&strip.half<2.4)
    assert.equal(finishFor(strip).kind,0)
    assert(sealDistance(world,strip.bx,strip.bz,2)<-.12)
    assert(kerbs.some(({x,z,rings})=>rings.some((path,j)=>
      kerbOutline(tile,x,z,path,!!j,[strip],[]).events.some(e=>e.w>strip.half))))
  }
  const inside=plan.paths.filter(p=>p.drive&&p.joined)
  assert(inside.length===5&&inside.every(p=>finishFor(p).kind===1))
}
const plants=[b,next].flatMap(t=>t.crowns.map(p=>[t.ox+p.x,t.oz+p.z,p.form]))
for(const [u,w] of [[-1.98,-12.34],[37.93,-13.15],[58.18,-13.34]]){
  assert(plants.some(([a,d,t])=>t==='verge'&&at(u,w,a,d)),[u,w].join(','))
}
for(const [a,d] of plants){
  const u=(a-x)*c+(d-z)*s,w=(a-x)*s-(d-z)*c
  if((u>12.52&&u<28.8||u>39.12&&u<55.23)&&w< -5.18&&w> -13.9){
    assert.fail('Plant in parking court '+[u,w])
  }
}
const camera={position:{}}
const solids=[...b.obstacles,...next.obstacles].map(([x,z,w,d,a])=>({x,z,w,d,c:Math.cos(a),s:Math.sin(a)}))
const app=Object.assign(Object.create(Stream.prototype),{
  world,view:{camera},marina:{},traffic:{used:false},trains:{},groups:new Map(),
  gardenSteps:new GardenSteps(),obstacles:{get:()=>solids}
})
app.gardenSteps.rebuild([b.finish(),next.finish()])
const routes=[
  [[4.03,-14.78],[4.03,-6.24],[5.95,-5.62],[5.95,3.35]],
  [[7.57,3.57],[7.57,-6.31],[5.96,-6.31]],
  [[-9.04,6.8],[-6.86,-9],[-6.49,-9.93],[-5.4,-10.26],[60,-11.52],[65.13,-11.08]]
]
for(const u of [13.2,15.83,17.52,19.82,22.42,24.83,26.215,27.24,28.39,39.91,
  41.67,44.12,46.91,48.16,51.27,53.08,54.51])routes.push([[u,-14.95],[u,-5.37]])
for(const offset of [-.182,0,.182]){
  routes.push([[2.58+offset,-14.79],[2.58+offset,-5.078]])
  routes.push([[-5.29,walk(-5.29)+2*offset],[59.97,walk(59.97)+2*offset]])
}
let points=0,maxRise=0
for(const path of routes)for(const route of [path,path.slice().reverse()]){
  let prior
  for(let i=1;i<route.length;i++){
    const [a,d]=route[i-1],[e,g]=route[i]
    const n=Math.ceil(Math.hypot(e-a,g-d)/.059)
    for(let j=0;j<=n;j++){
      const u=a+(e-a)*j/n,w=d+(g-d)*j/n
      const [px,pz]=toVilla(...xy(u,w)),h=app.floor(px,pz,prior)
      if(prior!=null){
        maxRise=Math.max(maxRise,Math.abs(h-prior))
        assert(!app.blocked(px,pz,prior),'Blocked path '+[u,w])
      }
      camera.position.x=px
      camera.position.z=pz
      prior=h
      points++
    }
  }
}
assert(app.blocked(...toVilla(...xy(6.98,-1)).slice(0,2)))
assert(maxRise<.211)
console.log('Corner yard and covered passage',{points,maxRise,rays})
