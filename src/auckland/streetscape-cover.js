import {tram,tramCanopy} from './architecture-tram-plan.js'
import {bandSite} from './architecture-bandstands-plan.js'
import {within} from './world.js'
import {corners,edges} from './roofs.js'
import {retailWalk} from './architecture-walk.js'

// A clear building footprint does not guarantee a clear panel at 3 m.
// Include the overhanging edge of the public shop gallery as well as
// separately surveyed awnings. Recessed glass uses its actual setback.
const canopies=new WeakMap()
const publicWay=r=>r.k>=3&&r.k<=10&&!(r.flags&6)
function fasciaEdges(w,m){
  if(canopies.has(m))return canopies.get(m)
  const k=m.r[6]
  const list=[]
  if(m.id===tram.id&&bandSite(m.r)===tram)list.push(tramCanopy)
  else if(m.id===4022101){
    const walls=edges(corners(m.r[1],m.s)),front=walls[5]
    const l=-41.1,r=front.w*.5+.301,d=(l+r)*.5
    list.push({...front,cx:front.cx+d*front.nz,cz:front.cz-d*front.nx,w:r-l,projected:2.921,under:59.612})
    list.push({...walls[0],projected:2.184,under:60.267})
  }else if(k===11)list.push({path:m.r[1],x:m.s.x,z:m.s.z})
  else if(k===4||k===5||k===3&&w.zone(m.x,m.z)===1){
    const shop=retailWalk(m,w)
    const walls=shop.lines||edges(corners(m.r[1],m.s))
    for(const [i,e] of walls.entries()){
      if(e.w<2.58)continue
      // The longer west-side shopfront verandas have measured roof
      // elevations. Leave room below them for the short flag at 8413.
      if(m.id===4023991&&(i===12||i===14)||m.id===4023993&&i===10){
        list.push({...e,projected:i===14?3.714:i===10?2.706:2.497,under:59.246})
        continue
      }
      const {cx,cz,nx,nz}=e
      const road=w.roadAt(cx+nx*2,cz+nz*2,16,publicWay)
      if(!road)continue
      const out=(road.x-cx)*nx+(road.z-cz)*nz
      const projected=Math.min(k===4?2.58:1.169,out-road.road.half-.51)
      if(projected>.59)list.push({...e,projected})
    }
  }
  if(m.a>m.s.x+25&&m.c<m.s.x+1175&&m.b>m.s.z+25&&m.d<m.s.z+1175)canopies.set(m,list)
  return list
}
export function galleryClearance(ctx,x,z){
  if(!ctx.canopies){
    const {b,w}=ctx
    ctx.canopies=[]
    for(const m of w.houses(b.cx,b.cz,b.size*.5+41,true)){
      if(m.id!==tram.id&&![3,4,5,11].includes(m.r[6]))continue
      ctx.canopies.push(...fasciaEdges(w,m))
    }
  }
  let max=Infinity
  for(const a of ctx.canopies){
    if(a.path){
      if(within(a.path,x-a.x,z-a.z,.1))return -Infinity
      continue
    }
    const dx=x-a.cx,dz=z-a.cz
    if(Math.abs(dx*a.nz-dz*a.nx)>a.w*.5+.114)continue
    const normal=dx*a.nx+dz*a.nz
    if(normal>-.102&&normal<a.projected+.154)max=Math.min(max,a.under??-Infinity)
  }
  return max
}

export function underCanopy(ctx,x,z){return galleryClearance(ctx,x,z)<Infinity}
