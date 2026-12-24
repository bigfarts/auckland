// Measured parking strips and narrow crossings between a street and a
// separate public walk. No driveways are inferred behind the footpath.
// LINZ 121752 and Auckland 2024 Part 1, BA31 2735. Details and procedure
// in scripts/auckland/verge-pockets.md.
import {laneStamp} from './architecture-plan-stamp.js'
import {hash} from './world-math.js'

// Sheet, exact directed kerb in 2 cm units, road and walk signatures.
// Distances along the edge from the second vertex back to the first in
// centimetres. Depth includes overlap under the mapped footway. Finish
// 0 is a parallel parking strip, 1 concrete, 2 exposed aggregate.
// Each gap has an explicit planting record, 1 planted, 0 mown.
const records=[{
  sheet:[-7,-7],edge:[41593,57956,35353,54918],
  links:[[173394495,2617419283],[1509418321,1099003467]],
  strips:[
    [3051,4977,290,0],[5445,5888,292,2],[6219,6622,292,2],
    [6970,7363,294,2],[7736,8082,294,2],[8507,8860,295,2],
    [9279,9601,296,2],[9934,10348,297,2],[10752,11078,298,1],
    [11475,13289,368,0]
  ],
  planted:[1,1,1,0,1,1,0,1,1]
}]

function matches(tile,row){
  for(const [id,stamp] of row.links){
    const way=tile.r.find(r=>r[0]===id)
    if(!way||laneStamp(way)!==stamp)return false
  }
  const [a,c,u,v]=row.edge
  for(const rings of tile.c)for(const p of rings)for(let i=2;i<p.length;i+=2)
    if(p[i-2]===a&&p[i-1]===c&&p[i]===u&&p[i+1]===v)return true
  return false
}

function register(row){
  const [i,j]=row.sheet,[a,c,u,v]=row.edge
  const x=i*1200+u*.02,z=j*1200+v*.02
  const length=Math.hypot(a-u,c-v)
  const tx=(a-u)/length,tz=(c-v)/length
  const at=(d,w)=>[x+tx*d+tz*w,z+tz*d-tx*w]
  const slots=[],islands=[],valid=new WeakMap()
  let prior
  for(const [k,[l,r,d,finish]] of row.strips.entries()){
    const left=l*.01,right=r*.01,depth=d*.01
    const centre=(left+right)*.5,half=(right-left)*.5
    const [ax,az]=at(centre,depth),[bx,bz]=at(centre,-.095)
    slots.push({ax,az,bx,bz,half,left,right,depth,drive:!!finish,
      driveTone:finish||1,courtHouse:!finish})
    if(k)islands.push({l:prior,r:left,planted:row.planted[k-1]})
    prior=right
  }
  const [cx,cz]=at(length*.02,0)
  return {at,slots,islands,x,z,cx,cz,valid,row}
}

// Resolve a row once per survey tile. A new edition of either source
// invalidates the entire row, including the visible and physical cuts.
const sections=records.map(register)
export function pocketRows(b,pad=0){
  const r=b.size*.5+pad+5
  let found
  for(const q of sections){
    if(Math.min(q.x,q.cx)>b.cx+r||Math.max(q.x,q.cx)<b.cx-r||
       Math.min(q.z,q.cz)>b.cz+r||Math.max(q.z,q.cz)<b.cz-r)continue
    const tile=b.region?.at?.(q.x,q.z)
    if(!tile?.c||!tile?.r)continue
    if(!q.valid.has(tile))q.valid.set(tile,matches(tile,q.row))
    if(q.valid.get(tile))(found??=[]).push(q)
  }
  return found
}

// The dry pass also reserves the space for vegetation placement.
export function pocketMargins(b,pad,emit){
  const rows=pocketRows(b,pad)
  if(!rows)return
  for(const {at,slots} of rows)for(const {left:l,right:r,depth:d} of slots)
    emit(...at(l,d),...at(r,d),...at(r,0),...at(l,0))
}

// Use the existing terrain-following cutdown and its walking mesh. Split
// long bays into adjacent cuts so no individual ramp exceeds the usual
// profile width. Keep these out of access planning and parking inference.
export function pocketDrops(b,drives){
  const rows=pocketRows(b,10)
  if(!rows)return
  for(const {at,slots} of rows)for(const {left,right,half} of slots){
    const n=Math.ceil(half/2.95)
    const w=(half-.234)/n
    for(let i=0;i<n;i++){
      const centre=(left+right)*.5+(2*i+1-n)*w
      const [ax,az]=at(centre,1.34),[bx,bz]=at(centre,-.34)
      drives.push({ax,az,bx,bz,half:w-.135})
    }
  }
}

function edge(b,at,l,r,height){
  // Sweep a single chamfered concrete section around each radius.
  // The front of a bed meets the channel behind its sloping wings.
  let last
  const slab=(u,v,du,dv,cap)=>{
    const [x,z]=at(u,v),y=height(x,z)
    const point=(d,h)=>{
      const [px,pz]=at(u+du*d,v+dv*d)
      return [px,y+h,pz]
    }
    const strip=[point(.072,-.016),point(.072,.179),point(.059,.192),
      point(-.059,.192),point(-.072,.179),point(-.072,-.016)]
    const tint=0xafa99c
    if(last&&b.covers((last.x+x)*.5,(last.z+z)*.5)){
      const a=last.strip
      for(let k=1;k<strip.length;k++)
        b.face('kerb',tint,a[k-1],strip[k-1],strip[k],a[k])
    }
    if(cap&&b.covers(x,z)){
      const [a,c,d,e,f,g]=cap<0?[...strip].reverse():strip
      b.face('kerb',tint,a,c,f,g)
      b.face('kerb',tint,c,d,e,f)
    }
    last={x,z,strip}
  }
  const run=(u,v,dx,dz,du,dv)=>{
    const n=Math.ceil(Math.hypot(dx,dz)/.79)
    for(let k=1;k<n;k++)slab(u+dx*k/n,v+dz*k/n,du,dv)
  }
  slab(l+.077,2.48,-1,0,1)
  run(l+.077,2.48,0,-1.99,-1,0)
  for(const side of [-1,1]){
    const centre=side<0?l+.361:r-.361
    for(let k=0;k<=4;k++){
      const a=(side<0?k:4-k)*Math.PI/8
      const du=side*Math.cos(a),dv=-Math.sin(a)
      slab(centre+.284*du,.49+.284*dv,du,dv)
    }
    if(side<0)run(centre,.206,r-l-.722,0,0,-1)
  }
  run(r-.077,.49,0,1.99,1,0)
  slab(r-.077,2.48,1,0,-1)
}

export function pocketSurface(g,b,pad,detail,height,finish){
  const rows=pocketRows(b,pad)
  if(!rows)return
  for(const {at,slots,islands} of rows){
    for(const q of slots)finish(g,q,detail)
    for(const {l,r,planted} of islands){
      if(height)edge(b,at,l,r,height)
      if(!planted)continue
      g.beginPath()
      g.moveTo(...at(l+.091,.474))
      g.lineTo(...at(l+.262,.21))
      g.lineTo(...at(r-.262,.21))
      g.lineTo(...at(r-.091,.474))
      g.lineTo(...at(r-.091,2.48))
      g.lineTo(...at(l+.091,2.48))
      g.closePath()
      g.fillStyle='#005600'
      g.fill()
    }
  }
}

export function pocketPlanting(b){
  const rows=pocketRows(b)
  if(!rows||!b.crowns)return
  for(const {at,islands} of rows)for(const {l,r,planted} of islands){
    if(!planted)continue
    const n=4
    for(let side=0;side<3;side++)for(let i=0;i<(side===2?2:n);i++){
      const key=hash(l,r,side*173+i)
      const t=side===2?i:i/(n-1)
      const u=l+.565+(r-l-1.13)*t+((key&255)/255-.5)*.276
      const v=[.638,2.131,1.333][side]+(((key>>>8)&255)/255-.5)*.142
      const [x,z]=at(u,v)
      if(!b.covers(x,z))continue
      const size=.363+((key>>>16)&255)*.00063
      b.crowns.push({x:x-b.ox,z:z-b.oz,y:b.ground(x,z),key,form:'sedge',h:size,
        rx:size*.84,rz:size*.882,light:6.36+(key%6)*.28,dx:0,dz:0})
    }
  }
}
