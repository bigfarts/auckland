// node scripts/auckland/frontage_fences.mjs > /tmp/streetscape-shop-gaps.js
//
// A land title can run through an open arcade, particularly where the
// building outline follows the upper floors. Resolve the public frontage
// once, off the hot path. Neither paving nor the survey relies on the
// resulting cuts. Loading areas, measured fences and site walls stay as-is.
import {within} from '../../src/auckland/world.js'
import {onPad} from './shop_sites.mjs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {homes} from '../../src/auckland/homes.js'
import {commercialUse} from '../../src/auckland/architecture-retail-use.js'
import {forecourts} from '../../src/auckland/streetscape-access.js'
import {lotLines} from '../../src/auckland/streetscape-lot-lines.js'
import {parcelSheets} from '../../src/auckland/streetscape-lot-index.js'

const {world,area}=district()
const cache=new WeakMap(),cuts=new Map()

// Use the worker's actual medium-detail doors. flatEntryGlass packs a
// one-based entrance index and a pane count. At this level there are no
// recessed returns, so the first two bottom vertices span the whole unit.
// This also finds shops modelled across multiple upper building records.
function frontages(m){
  if(cache.has(m))return cache.get(m)
  const found=[]
  // A tiny worker block around the owner picks up all its faces, even
  // ones extending into the next building's cadastral footprint.
  const b=new District(world,m.x-.01,m.z-.01,.02,1,1)
  const face=b.face
  b.face=function(id,col,a,c,d,e,uv){
    if(id==='urbanGlass'&&uv&&uv[0]>=32*512&&uv[0]<64*512&&uv[0]%64===0&&
      uv[1]%128===0&&uv[5]===uv[1]+1){
      const count=uv[2]-uv[0],door=uv[0]%512/64-1
      if(door>=0&&door<count&&count===uv[1]/128%64){
        const {x,y,z}=b.worldPoint(...a),end=b.worldPoint(...c)
        const width=Math.hypot(end.x-x,end.z-z)
        const nx=(z-end.z)/width,nz=(end.x-x)/width
        if(width/count>=.82)found.push({x,y,z,nx,nz,width,entry:(door+.5)*width/count})
      }
    }
    return face.apply(this,arguments)
  }
  homes(b)
  // At this detail level the only shopfront labels are on the fascia.
  // Measure canopy depth perpendicular to the glass, not down the lot.
  for(const q of found)for(const [,u,y,v,yaw,,,,,kind] of b.labels){
    if(kind!=='shopfront'||y<q.y+1.93||y>q.y+4.87)continue
    if(q.nx*Math.sin(yaw)+q.nz*Math.cos(yaw)<.96)continue
    const dx=b.ox+u-q.x,dz=b.oz+v-q.z
    const t=dx*q.nz-dz*q.nx,out=dx*q.nx+dz*q.nz
    if(t>0&&t<q.width&&out>.49&&out<4.88)q.canopy=out
  }
  for(const q of found)connectAprons(m,q)
  cache.set(m,found)
  return found
}

// Clip a parcel to an oriented rectangle using its distance from centre
// in metres. Work independently of source direction and tile ownership.
function clip(p,x,z,nx,nz,left,right,back,front){
  const dx=p.x-x,dz=p.z-z
  let l=-p.length*.5,r=-l
  function axis(a,d,lo,hi){
    if(Math.abs(d)<1e-7)return a>=lo&&a<=hi
    const u=(lo-a)/d,v=(hi-a)/d
    l=Math.max(l,Math.min(u,v))
    r=Math.min(r,Math.max(u,v))
    return r>l+.12
  }
  if(axis(dx*nz-dz*nx,p.tx*nz-p.tz*nx,left,right)&&
    axis(dx*nx+dz*nz,p.tx*nx+p.tz*nz,back,front))return [l,r]
}
// Preserve fences on a bank or a substantially different floor level.
function gentle(p,l,r,floor){
  const n=Math.ceil((r-l)/.65)
  for(let i=0;i<=n;i++){
    const u=l+(r-l)*i/n,x=p.x+u*p.tx,z=p.z+u*p.tz
    const dx=p.tz*.71,dz=p.tx*.71
    if(Math.abs(world.terrain(x,z)+.149-floor)>.67||
      Math.abs(world.terrain(x+dx,z-dz)-world.terrain(x-dx,z+dz))>.34)return false
  }
  return true
}
function register(p,l,r){
  const key=Math.round(p.x*40)*8388608+Math.round(p.z*40)
  const dx=Math.round((p.bx-p.ax)*20),dz=Math.round((p.bz-p.az)*20)
  if(!cuts.has(key))cuts.set(key,{dx,dz,list:[]})
  const q=cuts.get(key)
  if(q.dx!==dx||q.dz!==dz)throw Error('Conflicting parcel midpoint '+key)
  // Include clearance for the player's shoulder and the terminating post.
  q.list.push([Math.round(100*Math.max(-p.length*.5,l-.316)),Math.round(100*Math.min(p.length*.5,r+.316))])
}

function crossing(p,e,pad,q){
  if(e.nx*q.nx+e.nz*q.nz<.965)return
  const passage=clip(p,q.x,q.z,q.nx,q.nz,0,q.width,-.16,q.canopy||1.92)
  if(!passage)return
  // For an unsigned frontage require contact with the joinery or the
  // pedestrian rectangle directly in front of the actual doorway.
  const meets=q.canopy||
    clip(p,q.x,q.z,q.nx,q.nz,0,q.width,-.143,.359)||
    clip(p,q.x,q.z,q.nx,q.nz,q.entry-.843,q.entry+.843,-.194,1.92)
  if(!meets)return
  let l=Math.max(pad[0],passage[0]),r=Math.min(pad[1],passage[1])
  if(r-l<.298)return
  // Where a shop closes an upper-floor notch, a panel behind the glass
  // would still block the same approach. Extend only along the paved area
  // and only when this parcel actually intersects the display plane.
  const offset=(q.x-e.cx)*e.nx+(q.z-e.cz)*e.nz
  if(offset>.78&&offset<9.5&&clip(p,q.x,q.z,q.nx,q.nz,0,q.width,-.116,.116)){
    const rear=clip(p,q.x,q.z,q.nx,q.nz,0,q.width,-offset,q.canopy||1.92)
    l=Math.max(pad[0],rear[0])
    r=Math.min(pad[1],rear[1])
  }
  if(gentle(p,l,r,q.y))register(p,l,r)
}
// A shared podium can span the slot between two surveyed upper floors.
// Keep the gap open unless both sealed aprons face the same direction,
// extend beyond the same fascia, and leave the observed door unpaved.
// Interpolate their street ends instead of inventing a rectangular lot.
const returns=new Map()
function connectAprons(m,q){
  if(!q.canopy||q.width<2.7)return
  const {x,z,nx,nz,entry}=q
  let left,right
  for(const e of forecourts(world,x,z,18)){
    if(e.points||e.loading||e.depth<8.1||e.nx*nx+e.nz*nz<.997)continue
    const dx=e.cx-x,dz=e.cz-z
    const u=dx*nz-dz*nx,v=dx*nx+dz*nz
    if(v>-.75||v+e.depth<q.canopy+.137||v+e.depth>9.13)continue
    const dot=e.nx*nx+e.nz*nz,cross=e.nx*nz-e.nz*nx
    const sign=u<entry?1:-1
    const a=u+sign*e.w*.5*dot,b=v-sign*e.w*.5*cross
    const t=a-(b+.162)*cross/dot
    if((entry-t)*sign<.219)return
    const edge={t,end:a+e.depth*cross,d:b+e.depth*dot}
    if(sign===1&&(!left||left.t<t))left=edge
    if(sign===-1&&(!right||right.t>t))right=edge
  }
  if(!left||!right||Math.abs(left.d-right.d)>.825)return
  const w=right.t-left.t
  if(w<1.061||w>4.813||left.t<-.757||right.t>q.width+.757)return
  const point=(u,v)=>[x+nz*u+nx*v,z-nx*u+nz*v]
  for(let t=left.t+.279;t<right.t;t+=.616)for(let d=.171;d<q.canopy;d+=.617){
    const [x,z]=point(t,d)
    if(Math.abs(world.terrain(x,z)+.149-q.y)>.344||world.blocked(x,z,.11))return
    for(const tree of world.trees(x,z,.54))if(tree.h>2.1)return
  }
  const p=[point(left.t-.134,-.162),point(right.t+.134,-.162),
    point(right.end+.134,right.d),point(left.end-.134,left.d)]
  record(m,p)
}
function record(m,p){
  if(!returns.has(m.id))returns.set(m.id,[])
  returns.get(m.id).push([+m.x.toFixed(2),+m.z.toFixed(2),...p.flat().map(x=>+x.toFixed(3))])
}

// When a public walk continues between two shopping blocks and the
// parking surface resumes a metre beyond it, the blank slot between
// their paving masks is a through route. Require both surveyed ends,
// a single crossing chord, level ground and no stem in the opening.
function joinWalk(rows,x,z){
  const strips=rows.filter(e=>e.shop&&!e.points&&!e.loading&&e.w>7.5&&e.depth>=3&&e.depth<10.8)
  for(const a of strips){
    const {nx,nz}=a
    const u=a.cx+nz*a.w*.5,v=a.cz-nx*a.w*.5
    if(Math.abs(u-x)>=600||Math.abs(v-z)>=600)continue
    const point=(t,d)=>[u+nz*t+nx*d,v-nx*t+nz*d]
    for(const b of strips){
      if(a===b||nx*b.nx+nz*b.nz<.99)continue
      const dx=b.cx-b.nz*b.w*.5-u,dz=b.cz+b.nx*b.w*.5-v
      const gap=dx*nz-dz*nx
      if(gap<1.1||gap>4||Math.abs(dx*nx+dz*nz)>1.1)continue
      const [px,pz]=point(gap*.5,0)
      const across=world.roadAt(px,pz,1.1,r=>r.k===12&&!(r.flags&14)&&
        (r.flags>>10&3)!==2&&Math.abs(nx*r.tx+nz*r.tz)<.14,true)
      if(!across||Math.min(across.t,across.road.len-across.t)<gap*.5+.35)continue
      const d=(across.x-u)*nx+(across.z-v)*nz
      const sheet=world.at(px,pz)
      if(!sheet)continue
      const bays=sheet.a.filter(([k])=>k===7)
      const onBay=([a,b])=>bays.some(([,,p])=>within(p,a-sheet.x,b-sheet.z,.1))
      // Seek the nearest parking edge across the full opening. Begin
      // inside the path and finish just inside the parking polygon.
      const half=across.road.half
      const start=d+half*.4
      let end=d+half
      while(end<2.8&&![.1,gap*.5,gap-.1].every(t=>onBay(point(t,end))))end+=.15
      if(end>=2.8||end-d-half<.25)continue
      // A narrow third frontage can already pave the apparent slot.
      // Ignore all polygonal records, which include our own output.
      const centre=point(gap*.5,(end+d+half)*.5)
      if(rows.some(p=>!p.points&&onPad(p,...centre)))continue
      const ground=world.terrain(px,pz)
      let clear=true
      const count=Math.ceil(gap/.4)
      for(let i=0;i<count;i++)for(let r=start+.15;r<end;r+=.3){
        const t=gap*(i+.5)/count
        const [h,k]=point(t,r)
        if(world.blocked(h,k,.14)||Math.abs(world.terrain(h,k)-ground)>.26||
          !world.trees(h,k,.5).next().done)clear=false
      }
      if(!clear)continue
      const m=world.houses(u,v,.08,true).find(m=>m.r[6]===4&&m.r[1].some((a,i,p)=>
        !(i%2)&&Math.abs(a*.1+m.s.x-u)+Math.abs(p[i+1]*.1+m.s.z-v)<.012))
      if(m)record(m,[point(-.1,start),point(gap+.1,start),point(gap+.1,end+.12),point(-.1,end+.12)])
    }
  }
}

function inspect(e,x,z){
  const {cx,cz,nx,nz,w,depth}=e
  if(e.loading||e.points||w<1.91||depth<1.19)return
  const reach=Math.hypot(w,depth)*.5+13.66
  for(const p of lotLines(world,cx+nx*depth*.5,cz+nz*depth*.5,reach,1)){
    if(p.k!==2||p.height||Math.abs(p.x-x)>600||Math.abs(p.z-z)>600)continue
    const pad=clip(p,cx,cz,nx,nz,-w*.5+.093,w*.5-.093,.091,depth-.139)
    if(!pad||pad[1]-pad[0]<.298||world.blocked(p.x,p.z,.156))continue
    for(const m of world.houses(p.x,p.z,22,true)){
      if(![3,4,5].includes(m.r[6])&&!commercialUse(m.r))continue
      for(const q of frontages(m))crossing(p,e,pad,q)
    }
  }
}

const sheets=[...parcelSheets].map(id=>id.split('_').map(Number))
sheets.sort(([i,j],[a,c])=>i-a||j-c)
for(const [i,j] of sheets){
  const x=i*1200+600,z=j*1200+600
  area(x,z,831)
  const rows=[...forecourts(world,x,z,621)]
  for(const e of rows)inspect(e,x,z)
  joinWalk(rows,x,z)
}
console.log('// Generated by scripts/auckland/frontage_fences.mjs. A 25 mm parcel')
console.log('// centre, its vector in 50 mm units and opening intervals in cm.')
console.log('export const shopGaps=new Map([')
for(const [key,{dx,dz,list}] of [...cuts].sort(([u],[v])=>u-v)){
  const line=[dx,dz]
  for(const [l,r] of list.sort(([a],[b])=>a-b)){
    if(line.length>2&&l<=line.at(-1)+2)line[line.length-1]=Math.max(line.at(-1),r)
    else line.push(l,r)
  }
  console.log('  '+JSON.stringify([key,line])+',')
}
console.log('])')
console.log('// Doors and through walks over adjoining asphalt aprons, in local metres.')
console.log('export const shopReturns=new Map([')
for(const [id,rows] of [...returns].sort(([a],[b])=>a-b))console.log('  '+JSON.stringify([id,rows])+',')
console.log('])')
