// The statue crosses a cell line. The post it replaces lies in the
// middle of the lawn rather than alongside an ordinary street lamp.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {artillery as mast,monumentPoint} from '../src/auckland/monument-sites.js'
import {streetMonuments} from '../src/auckland/streetscape-monuments.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {fittedFurniture} from '../src/auckland/streetscape-fittings.js'
import {treesIn} from '../src/auckland/forest.js'
import {standingPad} from '../src/auckland/streetscape-pads.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {blockedCourt} from '../src/auckland/architecture-signature.js'
import {outlook} from '../src/auckland/outlook-build.js'

const {world,area}=district()
area(1595,-721,163)
const {carriages,fountain}=mast
const parts=[...carriages,fountain,mast]
const point=(m,u,v)=>{
  const [x,,z]=monumentPoint(m,u,0,v)
  return [x,z]
}
const near=(x,z,m)=>Math.hypot(x-m.x,z-m.z)<(m===mast?7.18:2.71)
let walk=0,clearance=Infinity,contacts=0
for(const m of parts){
  assert(blockedCourt(m.x,m.z,.2))
  const w=m.w??m.foot,d=m.d??m.foot
  for(const s of [-1,1])for(const t of [-1,1]){
    assert(blockedCourt(...point(m,s*w,t*d),.22))
    for(let j=-10;j<=10;j++)for(const [u,v] of [[s*(w+.31),j*d/10],[j*w/10,t*(d+.31)]]){
      const p=point(m,u,v)
      assert(!world.blocked(...p,.22)&&!blockedCourt(...p,.22))
      walk++
    }
  }
}
for(const level of [0,1,2]){
  const b=new District(world,1560,-780,60,level,1)
  if(!level){
    const all=survey(b,25)
    assert(all.points.some(p=>p.k===40&&near(p.x,p.z,mast)))
    const fittings=fittedFurniture(b,all)
    assert(!fittings.some(({x,z,p})=>p.k===40&&near(x,z,mast)))
    const seat=fittings.find(({p})=>p.k===22&&Math.hypot(p.x-1608.6,p.z+725.6)<.08)
    assert(Math.hypot(seat.x-1609.45,seat.z+727.39)<.1)
    const pad=standingPad(world,seat)
    assert(pad.link)
    for(const t of [-1,0,1])for(const d of [-1,1]){
      const x=seat.x+t*seat.w*seat.tx+d*seat.d*seat.nx
      const z=seat.z+t*seat.w*seat.tz+d*seat.d*seat.nz
      const path=world.roadAt(x,z,5)
      assert(path.d>path.road.half+.36)
    }
    for(const u of [-pad.width,0,pad.width])for(const v of [pad.lo,0,pad.hi])
      assert(!blockedCourt(pad.x+pad.tx*u+pad.nx*v,pad.z+pad.tz*u+pad.nz*v,.41))
    const lawn=new District(world,1560,-780,60,level,1)
    treesIn(lawn)
    for(const t of lawn.crowns)
      if(t.form==='shrub'||t.form==='sedge')assert(!blockedCourt(t.x+1560,t.z-780,t.rx+.71))
  }
  streetMonuments(b)
  const mesh=b.finish()
  assert.equal(mesh.labels.length,level===2?0:3)
  for(const m of parts){
    let high=-Infinity
    for(const {p} of mesh.parts)for(let i=0;i<p.length;i+=3)
      if(near(p[i]+1560,p[i+2]-780,m))high=Math.max(high,p[i+1])
    assert(Math.abs(high-m.y-m.top)<.041,[level,m.x,high].join(' '))
    const w=m.w??m.foot,d=m.d??m.foot,base=m.y+(m.slab??.171)
    for(let i=-7;i<=7;i++)for(let j=-18;j<=18;j++){
      const y=groundAt(b,...point(m,i*w/7,j*d/18))+.132
      assert(y<base-.012&&y>base-.465,'base contact '+[m.x,y,base])
      clearance=Math.min(clearance,base-y)
    }
    if(!carriages.includes(m))continue
    for(const u of [-.482,.482])for(const v of [-1.717,1.717]){
      const [x,z]=point(m,u,v)
      let wheel=Infinity,track=-Infinity
      for(const {id,p} of mesh.parts)for(let i=0;i<p.length;i+=3){
        if(Math.hypot(p[i]+1560-x,p[i+2]-780-z)>.45)continue
        const y=p[i+1]
        if(id==='metal'&&y<base+.045)track=Math.max(track,y)
        if((id==='metal'||id==='patina')&&y>base+.032&&
          Math.hypot(p[i]+1560-x,p[i+2]-780-z)<.111)wheel=Math.min(wheel,y)
      }
      assert(Math.abs(track-base-.037)<.002&&Math.abs(wheel-track)<.002,
        'roller on rail '+[level,x,z,wheel,track])
      contacts++
    }
  }
  const other=new District(world,1560,-720,60,level,1)
  streetMonuments(other)
  assert(!other.finish().parts.length)
}

// Test the packed triangles of every child instance, including the thin
// horizontal fence rails, which are vulnerable to 1/32 m quantisation.
const bytes=gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/outlook/1_-1.js',import.meta.url),'utf8').split('"')[3],'base64'))
const {city:{position:p,index,owner}}=outlook(bytes,false)
const unpack=k=>[p[3*k]/32+1800,p[3*k+1]/32,p[3*k+2]/32-600]
const counts=parts.map(()=>0),heights=parts.map(()=>0)
for(let i=0;i<index.length;i+=3){
  const j=index[i]
  if(owner[2*j]!==26||owner[2*j+1]!==-13)continue
  const a=unpack(j)
  const site=parts.findIndex(m=>near(a[0],a[2],m)&&a[1]>m.y-.59)
  if(site<0)continue
  const b=unpack(index[i+1]),c=unpack(index[i+2])
  const [x,y,z]=a.map((v,k)=>v-b[k]),[s,t,u]=a.map((v,k)=>v-c[k])
  assert(Math.hypot(y*u-z*t,z*s-x*u,x*t-y*s)>0,'collapsed face')
  counts[site]++
  heights[site]=Math.max(heights[site],a[1],b[1],c[1])
}
for(let i=0;i<parts.length;i++){
  assert(counts[i]>48)
  assert(Math.abs(heights[i]-parts[i].y-parts[i].top)<.032)
}
console.log({walk,contacts,clearance,counts,heights})
