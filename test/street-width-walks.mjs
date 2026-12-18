// Walk both directions on each retained mapped path and verge. Check
// controller heights on the rendered chord, including both sides of the
// survey seams. The centreline alone misses drift onto the cut bank.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {toVilla} from '../src/auckland/archive.js'
import {Stream} from '../src/auckland/stream.js'
import {District} from '../src/auckland/batch.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {vergeLanes} from '../src/auckland/streetscape-verge.js'
import {walkingPoint,streetFootway} from '../src/auckland/streetscape-walkway.js'

const {world,area}=district()
const app=Object.assign(Object.create(Stream.prototype),{
  world,groups:new Map(),traffic:{used:false},trains:{},marina:{},
  gardenSteps:{at:()=>-Infinity},obstacles:new Map()
})
const widths=new Map([
  // Full seal in metres, remaining inferred sidewalk bits and sample radius.
  [7639009,[6.08,768,7.17]],[11023324,[7.43,512,7.17]],[31513315,[5.45,512,7.17]],
  [149988939,[5.58,512,7.55]],[819224504,[5.58,0,7.55]]
])
const match=r=>widths.has(r.id)
const seen=new Set()
const stats={length:0,mapped:0,verge:0,probes:0,steep:0,maxStep:0,entrances:0}

function walk(sheet,r,lane,explicit){
  const {ax,az,bx,bz,half}=lane
  const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)
  if(len<.1||half>1.22)return
  const n=explicit?Math.ceil(len/4.72):1,panels=[]
  for(let i=0;i<=n;i++){
    const x=ax+dx*i/n,z=az+dz*i/n
    const p=explicit&&walkingPoint(world,x,z,r.tx,r.tz,half)
    panels.push(p||{x,z})
  }
  const count=Math.max(2,Math.ceil(len/.317))
  const route=[]
  for(let i=0;i<=count;i++){
    const t=i/count,u=ax+dx*t,v=az+dz*t
    if(world.at(u,v)!==sheet){route.push(null);continue}
    if(explicit){
      const h=world.roadAt(u,v,8,e=>match(e)&&Math.abs(e.tx*r.tx+e.tz*r.tz)>.88,true)
      if(!h||h.d>widths.get(h.road.id)[2]){route.push(null);continue}
    }
    const k=Math.min(n-1,Math.floor(n*t)),f=n*t-k
    const p=panels[k],q=panels[k+1]
    const tx=q.x-p.x,tz=q.z-p.z,x=p.x+tx*f,z=p.z+tz*f
    route.push(toVilla(x,z))
    if(!i)continue
    const offset=.714/Math.hypot(tx,tz)
    const a=world.terrain(x+tz*offset,z-tx*offset)
    const b=world.terrain(x-tz*offset,z+tx*offset)
    if(Math.abs(a-b)>1.428*.45)stats.steep+=len/count
    stats[explicit?'mapped':'verge']+=len/count
    assert(!trunkInPath(x,z,x,z,.775,world),'Tree '+[r.id,x,z])
  }
  for(const order of [route,route.slice().reverse()]){
    let prior=null
    for(const p of order){
      if(!p){prior=null;continue}
      const y=app.floor(p[0],p[1],prior)
      assert(Number.isFinite(y)&&!app.blocked(p[0],p[1],y),'Obstruction '+[r.id,...p])
      if(prior!=null)stats.maxStep=Math.max(stats.maxStep,Math.abs(y-prior))
      prior=y
      stats.probes++
    }
  }
}

for(const key of ['-1_0','0_0','-2_-5','-2_-6','-3_-9','-8_7']){
  const [i,j]=key.split('_').map(Number),x=i*1200+600,z=j*1200+600
  area(x,z,633)
  const sheet=world.tiles.get(key)
  for(const r of world.segments(x,z,600)){
    const u=(r.ax+r.bx)*.5,v=(r.az+r.bz)*.5
    if(match(r)){
      if(!sheet.r.includes(r.r))continue
      const [width,bits]=widths.get(r.id)
      assert(Math.abs(r.half*2-width)<.001)
      assert.equal(r.flags&768,bits)
      seen.add(r.id)
      if(world.at(u,v)===sheet)stats.length+=r.len
      for(const lane of vergeLanes(r))walk(sheet,r,lane,false)
    }else if(streetFootway(r)&&world.roadAt(u,v,r.len*.5+8,match,true)&&sheet.r.includes(r.r)){
      walk(sheet,r,r,true)
    }
  }
}
assert.equal(seen.size,widths.size)
assert(Math.abs(stats.length-1461.237)<.01)
assert(stats.mapped>1750&&stats.verge>1080&&stats.steep<16)
assert(stats.maxStep<.17)

// One short widening into the fork on Scenic Drive. The opposite
// edge and the narrow seal beyond the fork must stay intact.
const l=Math.hypot(13.4,44.25),tx=-13.4/l,tz=44.25/l
const gap=(t,v)=>sealDistance(world,-8724.75+t*tx+v*tz,8935.25+t*tz-v*tx,4)
for(const t of [0,4,7]){
  assert(gap(t,-3.54)<-.4)
  assert(gap(t,3.54)>.66)
}
assert(gap(26,-3.54)>.66)

// Short return gates at curved chords, and a deep set-back door
// retained when a measured kerb replaces the previous broad seal.
for(const [id,x,z] of [
  [3887360,-2273,-6109],[3887169,-2317,-5976],[3887179,-2325,-5993],[3906163,-3132,-9911]
]){
  area(x,z,100)
  const m=[...world.houses(x,z,35)].find(a=>a.id===id)
  const b=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,0,1)
  const q=frontagePlan(b,m)
  assert(q?.foot)
  const {ax,az,bx,bz,half}=q.foot
  assert(!trunkInPath(ax,az,bx,bz,half,world))
  assert(sealDistance(world,bx,bz,4)>.27)
  const h=world.roadAt(bx,bz,3.13,streetFootway,true)
  assert(h)
  const p=walkingPoint(world,h.x,h.z,h.road.tx,h.road.tz,h.road.half)||h
  assert(Math.hypot(bx-p.x,bz-p.z)<.24,'Disconnected entrance '+id)
  stats.entrances++
}
console.log('Surveyed road widths',stats)
