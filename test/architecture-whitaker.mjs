import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {commercial} from '../src/auckland/architecture-commercial.js'
import {
  west,east,north,mart,wall,lip,walkWidth,empire,columbia,plantings,service,
  whitakerFloor,whitakerBlocked
} from '../src/auckland/architecture-whitaker-plan.js'

const {world,area}=district()
area(1439,124,206)
const sites=[...world.houses(1439,124,100)].filter(m=>[west,east,north,mart].includes(m.id))
assert.equal(sites.length,4)
const triangles=[0,0,0]
for(const m of sites){
  const {r,s}=m
  const ring=corners(r[1],s),lines=edges(ring)
  for(let level=0;level<3;level++){
    const b=new District(world,1440,120,60,level,1)
    commercial(b,m,ring,lines,r[2]*.1,null,r[5])
    const data=b.finish()
    assert(data.parts.length)
    for(const {p,i,u} of data.parts){
      assert(p.every(Number.isFinite)&&u.every(Number.isFinite))
      assert(i.every(k=>k<p.length/3))
      triangles[level]+=i.length/3
    }
    if(level===0&&m.id===east)assert(data.labels.some(l=>l[0]==='Empire'))
    if(level===0&&m.id===north)assert(data.labels.some(l=>l[0]==='COLUMBIA'))
  }
}

// Isolate static geometry while calling the real player floor and
// collision code in both directions. All three doors share public landings.
const app=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
  gardenSteps:{at(){return -Infinity}}
})
const point=(p,u,v)=>[p.x+p.c*u+p.s*v,p.z-p.s*u+p.c*v]
let samples=0,riser=0
function walk(p,count,at,from,to){
  for(const backwards of [false,true]){
    let last=null
    for(let k=0;k<=count;k++){
      const t=(backwards?count-k:k)/count
      const [u,v]=at(t),[x,z]=point(p,u,v)
      const [a,c]=toVilla(x,z)
      const h=app.floor(a,c,last)
      assert(!app.blocked(a,c,last),'Blocked at '+[x,z])
      if(last!=null)riser=Math.max(riser,Math.abs(last-h))
      if(t===0)assert(Math.abs(h+home.alt-from)<.063)
      if(t===1)assert(Math.abs(h+home.alt-to)<.063)
      last=h
      samples++
    }
  }
}
for(const p of [empire,columbia]){
  const offsets=p===empire?[1.26,2,3,4,4.85,5.8,6.5,7.68]:[2.86,3.7,4.88]
  for(const u of offsets)walk(p,166,t=>[u,.433+(p.end+walkWidth-.531)*(1-t)],p.high,p.low)
}
for(const v of [.25,.57,.88])walk(columbia,140,t=>[9.41+7.42*t,v],columbia.high,service.high)
for(const end of [-2,-4.8,-6.3])walk(columbia,120,t=>{
  const u=3.318+(end-3.318)*t
  return [u,wall(columbia,u)+1.298]
},columbia.low,columbia.low)
assert(riser<.175)

// Check the actual triangles used by the 1 m ground job below the two
// seating cuts, including the seam with the 2 m mesh. No paving should
// project through a stair or reach the sealed turning lane.
const b=new District(world,1380,120,60,0,1)
let penetration=-Infinity,kerb=Infinity
for(const p of [empire,columbia]){
  for(let u=p.from-walkWidth+.015;u<p.to+walkWidth;u+=.127){
    const limit=lip(p,u)+walkWidth
    kerb=Math.min(kerb,sealDistance(world,...point(p,u,limit),2))
    for(let v=wall(p,u)+.12;v<limit;v+=.149){
      const q=point(p,u,v)
      if(world.blocked(...q,.148)||whitakerBlocked(...q,.12))continue
      const step=whitakerFloor(...q)
      if(step==null)continue
      penetration=Math.max(penetration,groundAt(b,...q)+.132-step)
    }
  }
}
for(const [l,r,a,c] of plantings){
  assert(whitakerBlocked(...point(empire,(l+r)/2,(a+c)/2),.21))
}
assert(penetration<.025&&kerb>.16)
console.log('Whitaker Place',{triangles,samples,riser,penetration,kerb})
