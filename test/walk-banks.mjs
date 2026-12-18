// The inferred walks end on measured service-lane entrances. Both the
// raster and the street controller must retain the actual crossings and
// the route along the opposite side of each bank.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {toVilla} from '../src/auckland/archive.js'
import {nearSegment} from '../src/auckland/world.js'
import {Stream} from '../src/auckland/stream.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {footwayOffset,vergeLanes,vergeDepth} from '../src/auckland/streetscape-verge.js'
import {walkSection,strokeWalk} from '../src/auckland/streetscape-sections.js'

const {world,area}=district()
const stream=Object.assign(Object.create(Stream.prototype),{
  world,groups:new Map(),traffic:{used:false},trains:{},marina:{},mat:{},
  gardenSteps:{at:()=>-Infinity},obstacles:new Map()
})
const stats={segments:0,bank:0,steep:0,steps:0,step:0,metres:0}
function walk(path){
  for(let i=1;i<path.length;i++)assert(Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1])<.22)
  for(let i=0;i<2;i++){
    let h=null
    for(const [x,z] of path.reverse()){
      const [u,v]=toVilla(x,z)
      const y=stream.floor(u,v,h)
      assert(Number.isFinite(y)&&!stream.blocked(u,v,h),'obstacle '+[x,z])
      if(h!=null)stats.step=Math.max(stats.step,Math.abs(y-h))
      h=y
      stats.steps++
    }
  }
}

const intersects=(segments,x,z,d)=>segments.some(({ax,az,bx,bz})=>nearSegment(x,z,ax,az,bx,bz)<d*d)
for(const [road,lane,x,z,nx,nz,left,right] of [
  [-7634191,115609872,3520.171,-4272.325,.338877181,.940830620,-45.4,84.15],
  [31029889,1195987103,26254.597,3374.006,.448979726,-.893541944,-20.66,50.15]
]){
  area(x,z,315)
  const pos=(u,v)=>[x-nz*u+nx*v,z+nx*u+nz*v]
  const upper=r=>r.id===Math.abs(road)
  const painted=[],drawn=new Set(),lines=[]
  for(const r of world.segments(x,z,130))if(upper(r)){
    const sign=Math.sign(road),gap=footwayOffset(r,sign)
    const q=walkSection(r,sign,gap)
    lines.push(...vergeLanes(r))
    const p=r.r[7],k=r.vertex
    if(!drawn.has(p)){
      drawn.add(p)
      const g={moveTo:(ax,az)=>painted.push({ax,az}),lineTo:(bx,bz)=>Object.assign(painted.at(-1),{bx,bz})}
      assert(strokeWalk(g,r.id,p,r.bx-p[k]*.05,r.bz-p[k+1]*.05,sign*(r.half+gap)))
    }
    let last=0
    for(const cut of q.cuts){
      assert(cut.lo>=last&&cut.hi<=r.len+.001)
      last=cut.hi
      if(cut.lane===lane){
        stats.segments++
        stats.metres+=cut.hi-cut.lo
      }
    }
  }
  for(const u of [left-1.25,right+1.25]){
    const point=pos(u,0)
    assert(intersects(lines,...point,.22)&&intersects(painted,...point,.22))
  }
  for(let u=left+1;u<right-1;u+=.25){
    const point=pos(u,0)
    assert(!intersects(lines,...point,.849)&&!intersects(painted,...point,.849))
    const roadHit=world.roadAt(...pos(u,-6.5),.3,upper,true)
    const {road:r,x:a,z:b}=roadHit
    const kx=a+Math.sign(road)*r.tz*r.half,kz=b-Math.sign(road)*r.tx*r.half
    if(vergeDepth(world,kx,kz,r,Math.sign(road)))assert(world.roadAt(...point,7,r=>r.k===12,true))
    if(world.terrain(...pos(u,-.7))-world.terrain(...pos(u,.7))>.7)stats.steep++
    stats.bank++
  }
  const lower=[],other=[]
  for(let u=-9;u<32;u+=.2){
    const hit=world.roadAt(...pos(u,4),3,r=>r.id===lane,true)
    assert(hit)
    lower.push([hit.x,hit.z])
    if(road<0){
      const q=world.roadAt(...pos(u,-11.6),1,r=>r.id===1253453624,true)
      assert(q)
      other.push([q.x,q.z])
    }else{
      const q=pos(u,-13)
      assert(intersects(lines,...q,.2))
      other.push(q)
    }
  }
  walk(lower)
  walk(other)
  // Keep the surveyed crossing and its original kerb ramps in both directions.
  const order=road<0?[1253453626]:[1529331949,1529334032,1529331948]
  const crossing=[]
  for(const id of order){
    // Adjacent sheets may include a copy of the same short crossing.
    const parts=new Map()
    for(const r of world.segments(x,z,103))if(r.id===id)parts.set(r.vertex,r)
    const legs=[...parts.values()].sort((a,b)=>a.vertex-b.vertex)
    assert(legs.length)
    if(id===1529331948)legs.reverse()
    for(const r of legs){
      const n=Math.ceil(r.len/.18)
      for(let i=0;i<=n;i++){
        const t=id===1529331948?1-i/n:i/n
        crossing.push([r.ax+(r.bx-r.ax)*t,r.az+(r.bz-r.az)*t])
      }
    }
  }
  walk(crossing)
  if(road<0)continue
  const m=[...world.houses(x,z,83,true)].find(q=>q.id===4145962)
  const b=new District(world,60*Math.floor(m.x/60),60*Math.floor(m.z/60),60,0,1)
  const {foot:p,entry:e}=frontagePlan(b,m)
  assert(p.joined&&Math.hypot(p.ax-e.x,p.az-e.z)<.02)
  assert(world.roadAt(p.bx,p.bz,.1,r=>r.id===lane,true))
  walk(Array.from({length:41},(_,i)=>[p.ax+(p.bx-p.ax)*i/40,p.az+(p.bz-p.az)*i/40]))
}

// Bomb Point Drive has a lay-by at one end and the lower service
// lane's turn at the other. The footpath is across the main street.
{
  const x=-7279.421,z=-6918.168
  area(x,z,315)
  const lines=[],lane=574904080
  for(const r of world.segments(x,z,95))if(r.id===834188893){
    lines.push(...vergeLanes(r))
    for(const cut of walkSection(r,-1,footwayOffset(r,-1)).cuts){
      if(cut.lane===lane){
        stats.segments++
        stats.metres+=cut.hi-cut.lo
      }
    }
  }
  for(let u=-19;u<39;u+=.25){
    const a=x-.945811*u,b=z-.324718*u
    assert(!intersects(lines,a,b,.85))
    if(world.terrain(a+.227,b-.662)-world.terrain(a-.227,b+.662)>.7)stats.steep++
    stats.bank++
  }
  assert(intersects(lines,-7319.145,-6931.806,.21))
  assert(intersects(lines,-7237.689,-6900.029,.31))
  // Follow the entire public path and lower lane across this bank.
  for(const [id,start,stop] of [[1230448591,14,14],[lane,2,20]]){
    const path=[]
    const segments=[...world.segments(x,z,107)].filter(r=>r.id===id&&r.vertex>=start&&r.vertex<=stop)
    for(const r of segments.sort((a,b)=>a.vertex-b.vertex)){
      const n=Math.ceil(r.len/.183)
      for(let i=0;i<=n;i++)path.push([r.ax+r.tx*r.len*i/n,r.az+r.tz*r.len*i/n])
    }
    assert(path.length>380)
    walk(path)
  }
  const m=[...world.houses(x,z,41,true)].find(h=>h.id===3747353)
  const b=new District(world,60*Math.floor(m.x/60),60*Math.floor(m.z/60),60,0,1)
  const {foot,drive,entry}=frontagePlan(b,m)
  for(const p of [foot,drive]){
    assert(p.joined&&world.roadAt(p.bx,p.bz,.08,r=>r.id===lane,true))
    assert(Math.abs(world.terrain(p.ax,p.az)-world.terrain(p.bx,p.bz))<.5)
    // Start at the porch or one controller radius clear of the garage face.
    const a=p.drive?p.ax+.05*(p.bx-p.ax):entry.x,c=p.drive?p.az+.05*(p.bz-p.az):entry.z
    walk(Array.from({length:53},(_,i)=>[a+(p.bx-a)*i/52,c+(p.bz-c)*i/52]))
  }
}


console.log(stats)
assert(stats.steep>400&&stats.step<.16)
assert(stats.segments===15&&stats.metres>287.7&&stats.metres<287.9)
