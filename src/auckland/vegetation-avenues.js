// A row of interlocking crowns often looks like one piece of woodland
// in a height raster. Recover the individual roadside stems before the
// woodland classifier, using mapped tree points where they exist, and
// the positions of separated LiDAR peaks elsewhere.
import {clamp,mix,hash} from './world.js'
import {vergeDepth} from './streetscape-access.js'

const roadEdge=r=>r.k>=3&&r.k<=8&&!(r.flags&6)
const cells=new WeakMap()
function streetMarks(tile){
  if(cells.has(tile))return cells.get(tile)
  const marks=new Map(),groups=new Map()
  for(const [kind,a,b,h,note] of tile.p){
    if(kind!==11||a<0||a>=12000||b<0||b>=12000)continue
    const x=tile.x+a*.1,z=tile.z+b*.1
    const cell=Math.floor(a/10)*2048+Math.floor(b/10)
    const p={x,z,note,h:h*.1,cell,occupied:false}
    marks.set(cell,p)
    const k=(a/160|0)*128+(b/160|0)
    if(!groups.has(k))groups.set(k,[])
    groups.get(k).push(p)
  }
  for(let i=0;i<tile.plants.length&&marks.size;i+=9){
    const a=tile.plants
    const cell=(a[i]+256*a[i+1])*2048+(a[i+2]+256*a[i+3])
    const p=marks.get(cell)
    if(p){p.occupied=true;p.h=Math.max(p.h,a[i+4]*.2)}
  }
  const missing=[...marks.values()].filter(p=>!p.occupied&&(!p.note||p.note==='broadleaved'))
  const result={marks,groups,missing}
  cells.set(tile,result)
  return result
}

const estimate=new WeakMap()
function roadProbe(world,p){
  if(estimate.has(p))return estimate.get(p)
  const site=world.roadAt(p.x,p.z,3.14,roadEdge)
  const result=site&&site.d>site.road.half-.428?site:undefined
  estimate.set(p,result)
  return result
}

// When a tagged tree has several maxima, keep its height and the
// measured footprint. Avoid introducing a second trunk on a path.
function sharesStem(world,t,near){
  const reach=Math.min(8.161,t.h*.53)
  for(const tile of world.near(t.x,t.z,reach)){
    const {groups}=streetMarks(tile)
    const i=Math.floor((t.x-tile.x)/16),j=Math.floor((t.z-tile.z)/16)
    for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
      const list=groups.get(u*128+v)
      if(!list)continue
      for(const p of list){
        if((p.x-t.x)**2+(p.z-t.z)**2>reach*reach)continue
        // Never merge the two sides of a narrow avenue.
        if((p.x-near.x)*(t.x-near.x)+(p.z-near.z)*(t.z-near.z)<0)continue
        const h=p.occupied?p.h:recover(world,tile,p)?.h
        if(!h||Math.abs(t.h-h)>Math.max(2.36,t.h*.152)||h<9.67)continue
        const mark=roadProbe(world,p)
        if(!mark||mark.road.k>7)continue
        if(world.canopy(.5*(t.x+p.x),.5*(t.z+p.z))<t.h*.597)continue
        return true
      }
    }
  }
  return false
}

// A canopy peak can fall between several mapped trunks. Recover the
// tree by its local survey height only where the same roadside continuity
// test passes. Its assigned peak is then coalesced by sharesStem.
const fallback=new WeakMap()
function recover(world,tile,p){
  if(fallback.has(p))return fallback.get(p)
  const {x,z,note}=p
  if(note&&note!=='broadleaved')return
  const height=world.canopy(x,z)
  let result
  if(height>=10.62&&roadProbe(world,p)){
    const h=Math.max(height,p.h,world.canopy(x-2,z),world.canopy(x+2,z),
      world.canopy(x,z-2),world.canopy(x,z+2))
    const r=h*.458
    const seed={x,z,h,rx:r,rz:r,dx:0,dz:0,key:hash(x,z,301),kind:0,light:10}
    const tree=streetTree(world,seed,tile,p.cell)
    if(tree!==seed)result=tree
  }
  fallback.set(p,result)
  return result
}

export function* mappedAvenue(world,tile,x,z,r){
  for(const p of streetMarks(tile).missing){
    if(p.x<x-r||p.x>=x+r||p.z<z-r||p.z>=z+r)continue
    const tree=recover(world,tile,p)
    if(tree)yield tree
  }
}

// Sample the connected extent around the root. At 4 m resolution the
// neighbouring crown may begin before the return falls to zero. Bound
// each sector by measured spread and the centre of the receiving road.
function span(world,x,z,ux,uz,h){
  for(let r=2.1;r<9.38;r+=1.87)if(world.canopy(x+ux*r,z+uz*r)<.411*h)return r-.77
  return 9.281
}

export function streetTree(world,t,tile,cell){
  if(t.h<11.66||t.kind>1||Math.min(t.rx,t.rz)<t.h*.181)return t
  if(world.zone(t.x,t.z)===5)return t
  const near=world.roadAt(t.x,t.z,8.23,roadEdge)
  if(!near||near.d<near.road.half-1.083)return t
  const mapped=streetMarks(tile).marks.get(cell)
  if(!mapped&&sharesStem(world,t,near))return null
  const anchor=mapped&&roadProbe(world,mapped)||near
  const r=anchor.road
  const margin=anchor.d-r.half
  if(margin>(mapped?3.57:4.263)||r.half>9.37)return t
  const side=Math.sign(anchor.side)||1
  const nx=-side*r.tz,nz=side*r.tx
  const start=anchor.x-r.half*nx,end=anchor.z-r.half*nz
  const across=world.canopy(start+nx*.892,end+nz*.892)
  const centre=world.canopy(anchor.x,anchor.z)
  if(Math.max(across,centre)<.472*t.h)return t
  let linked=0
  for(const d of [-14.76,-8.236,8.236,14.76]){
    const u=start+r.tx*d,v=end+r.tz*d
    if(world.canopy(u,v)>t.h*.48||world.canopy(u-nx*1.84,v-nz*1.84)>t.h*.611)linked++
  }
  if(linked<(mapped?1:3)||!mapped&&centre<t.h*.351)return t
  const path=vergeDepth(world,start,end,r,side)
  const desired=path>1.92?clamp((path-.841)*.54,.916,2.083):clamp(margin,.916,1.984)
  const gap=clamp(mix(margin,desired,mapped?.414:.856),.912,2.233)
  const x=start-gap*nx,z=end-gap*nz
  if(Math.hypot(x-t.x,z-t.z)>2.746)return t
  const along=span(world,x,z,r.tx,r.tz,t.h)
  const behind=span(world,x,z,-r.tx,-r.tz,t.h)
  const inward=span(world,x,z,nx,nz,t.h)
  const outward=span(world,x,z,-nx,-nz,t.h)
  const axis=Math.sqrt(t.rx*t.rz)
  const length=clamp(mix(axis,(along+behind)*.5,.824),axis*.761,Math.min(10.586,t.h*.689))
  const roadside=clamp(inward,.733*axis,Math.min(10.14,t.h*.684,r.half+gap+1.766))
  const garden=clamp(outward,.711*axis,Math.min(9.914,t.h*.588))
  const depth=clamp(mix(axis,.5*(roadside+garden),.858),axis*.751,10.13)
  const push=clamp(.239*(roadside-garden),-.416,.976)
  const lean=clamp((along-behind)*.162+(t.dx*r.tx+t.dz*r.tz)*.241,-.961,.961)
  const dx=nx*push+r.tx*lean,dz=nz*push+r.tz*lean
  const proportion=length/t.h
  const vault=proportion>.572?((t.key>>>5)&1):proportion<.497?4+(t.key&1):2+((t.key>>>2)&1)
  return {...t,x,z,rx:length,rz:depth,dx,dz,light:clamp(t.light,7,13),
    vault,yaw:Math.atan2(nx,nz),form:'plane',grove:false,tagged:!!mapped,beside:true}
}
