// The west terrace is physically higher than the pool deck. Return via
// the open lower portico without jumping up into the gallery above it.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {District} from '../src/auckland/batch.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {civic} from '../src/auckland/architecture-civic.js'
import {bathPoint,bathLocal} from '../src/auckland/terrain-taurarua.js'
import {baths,basins,bathLights,bathLevel,bathBlocked} from '../src/auckland/architecture-public-baths-plan.js'

const {area,world}=district()
area(baths.x,baths.z,235)
const stream=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},gardenSteps:{at:()=>-Infinity,rebuild(){}},
  view:{camera:{position:{x:0,z:0}}},obstacles:new Map(),ready:[],stats:{compile:0},reindex:true,groups:new Map()})
const buildings=[...world.houses(baths.x,baths.z,115,true)].filter(m=>m.id===baths.id||m.id===3947403)
assert.equal(buildings.length,2)
const rays=[],ground=[],triangles=[]
function areaOf(ring){
  let a=0
  for(let i=0,j=ring.length-1;i<ring.length;j=i++)
    a+=ring[j][0]*ring[i][1]-ring[j][1]*ring[i][0]
  return Math.abs(.5*a)
}
const areaWater=basins.reduce((s,r)=>s+areaOf(r),0)
for(let level=0;level<4;level++){
  const blocks=[]
  let amount=0,count=0
  for(const m of buildings){
    const b=new District(world,60*Math.floor(m.x/60),60*Math.floor(m.z/60),60,level,1)
    const ring=corners(m.r[1],m.s)
    assert(civic(b,m,ring,edges(ring),m.r[2]*.1))
    if(!level)stream.groups.set(b,{solids:b.obstacles})
    if(m.id===baths.id){
      const batch=b.batches.get('cityPool')
      assert(batch&&b.batches.get('civicMosaic'))
      assert.equal(batch.i.length,basins.reduce((s,r)=>s+r.length-2,0)*3)
      for(let i=0;i<batch.i.length;i+=3){
        const points=[]
        for(let k=0;k<3;k++){
          const j=batch.i[i+k]*3
          assert(batch.n[j+1]>.999)
          points.push([batch.p[j],batch.p[j+2]])
        }
        amount+=areaOf(points)
      }
      ground.push(b)
    }
    for(const g of b.batches.values()){
      count+=g.i.length/3
      assert(g.c.every(Number.isFinite))
    }
    blocks.push(b)
  }
  assert(Math.abs(amount-areaWater)<.02)
  assert(count<[48300,18200,9730,9730][level])
  triangles.push(count)
  rays.push(districtHeights(blocks))
}
stream.apply(1)
const round=x=>Math.round(x*1000)/1000
const routes=[
  [[62.16,-6.273],[62.16,-1.573]],
  [[11.627,-1.584],[12.204,.415],[4.185,.523],[4.185,45.056],
    [68.219,45.083],[68.199,9.618],[64.24,6.446],[61.818,1.626],
    [55.266,1.344],[54.635,.604],[12.234,.431],[12.009,-1.592],[53.4,-1.4]],
  [[65.47,34.107],[73.495,34.174]],[[65.549,15.49],[73.48,15.511]],
  [[65.39,8.228],[70.517,8.228]],[[12.752,-1.605],[51.867,-1.497]]
]
let steps=0,peak=0,support=0,checks=0,earth=-Infinity
for(const vertices of routes)for(const path of [vertices,[...vertices].reverse()]){
  let prior=bathLevel(...path[0])-home.alt
  for(let i=1;i<path.length;i++){
    const [u,v]=path[i-1],[t,p]=path[i]
    const n=Math.ceil(Math.hypot(t-u,p-v)*11)
    for(let j=0;j<=n;j++){
      const a=u+(t-u)*j/n,d=v+(p-v)*j/n
      const [x,,z]=bathPoint(a,d),q=toVilla(x,z).slice(0,2)
      const y=stream.floor(...q,prior),h=y+home.alt
      assert(!stream.blocked(...q,prior),'Blocked at '+[a,d,h])
      peak=Math.max(peak,Math.abs(y-prior))
      prior=y
      assert(Math.abs(h-bathLevel(a,d))<.005,'Incorrect level '+[a,d,h])
      steps++
      if(path===vertices&&j%5===2)for(const [k,cast] of rays.entries()){
        let gap=Infinity
        cast(x,z,(type,r)=>{
          gap=Math.min(gap,Math.abs(h-r))
          assert(r<h+.046||r>h+1.972,'Obstruction '+[a,d,h,r,type,k])
        })
        support=Math.max(support,gap)
        assert(gap<.012,'Missing deck '+[a,d,h,k,gap])
        earth=Math.max(earth,groundAt(ground[k],x,z)+.132-h)
        checks++
      }
    }
  }
}
assert(peak<.146)
assert(earth<.012)
for(const basin of basins)for(const [t,p] of basin){
  const [x,,z]=bathPoint(t,p)
  assert(bathBlocked(x,z,.22,1.896),'Unprotected pool edge '+[t,p])
  for(const b of ground)assert(groundAt(b,x,z)+.132<1.784)
}
for(const [u,v,y] of bathLights){
  const [x,,z]=bathPoint(u,v)
  for(const cast of rays){
    let found=false
    cast(x,z,(type,h)=>{if(type==='archLantern'&&Math.abs(h-y)<.027)found=true})
    assert(found,'Missing lamp at '+bathLocal(x,z))
  }
}
console.log({steps,checks,peak:round(peak),support:round(support),earth:round(earth),area:round(areaWater),triangles})
