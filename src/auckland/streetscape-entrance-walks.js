// Photo-derived access evidence is registered against the original
// approach. A revised footprint, driveway, walk or step invalidates it.
import {approachReader} from './streetscape-observations.js'
import sheets from './streetscape-entrance-data.js'
import lawns from './streetscape-entrance-lawns.js'
import joins from './streetscape-entrance-joins.js'
import {walkEnd} from './streetscape-walk-ends.js'
import {crossingStamp} from './streetscape-vehicle-survey.js'
import {trunkInPath} from './vegetation-measured.js'
import {vehicleAccess,usableRoad} from './streetscape-verge.js'
import {crossesCourt} from './streetscape-courts.js'

export function walkSignature(q){
  let hash=crossingStamp(q)
  const {foot:p,drive:g,entry:e,lot}=q
  for(const n of [p.ax,p.az,p.bx,p.bz,p.t,p.half,g?.bx,g?.bz,g?.landing?.l,g?.landing?.r,
      e?.x,e?.z,e?.width,e?.y,q.path,lot?.guide?.ax,lot?.guide?.az,lot?.guide?.bx,lot?.guide?.bz]){
    hash=Math.imul(hash^Math.round(n*100),16777619)
  }
  return hash>>>0
}

const observation=approachReader(sheets,lawns)

// The camera can measure a path but not the location of a hidden door.
// Use the same landing as the stair solver. Keep all recorded entrances.
export function walkFrame(q){
  const {m,road:r,foot:p,entry,f}=q
  if(m.r[6]!==1||!(r.flags&128)||r.flags&86||!q.path||q.observed||q.unit||
    !f.door||f.court||f.shutters||f.slab||f.units||q.lane||q.shared||q.terraces||
    !p||p.joined||p.observed||p.gateStation!=null||p.courtLink||p.half!==.548||entry?.turn)return
  const ax=entry?.x??p.ax,az=entry?.z??p.az
  const h=(ax-p.bx)*q.nx+(az-p.bz)*q.nz
  const a=(ax-p.bx)*q.tx+(az-p.bz)*q.tz
  if(h<3.92||h>22||Math.abs(a)>.526*h)return
  return {ax,az,h,a}
}

// Each observed path uses the existing walking and ground-mask
// machinery. The broad slabs end inside the parcel. Neither they nor
// a short return to a garage can cut another gate or lower the kerb.
function safe(w,q,p,blocked){
  const {ax,az,bx,bz,half}=p
  const len=Math.hypot(bx-ax,bz-az)
  if(len<.492||len>24||trunkInPath(ax,az,bx,bz,half+.115,w)||
    crossesCourt(w,p)||blocked(w,p))return false
  const count=Math.ceil(len/.52),h=w.terrain(ax,az)
  let prev=h
  for(let i=0;i<=count;i++){
    const u=i/count,x=ax+u*(bx-ax),z=az+u*(bz-az),v=w.terrain(x,z)
    if(Math.abs(v-prev)>.172||w.blocked(x,z,half+.083,m=>m.id!==q.m.id))return false
    if(i>0&&w.blocked(x,z,Math.min(half,.174)))return false
    if(w.roadAt(x,z,half+.15,r=>vehicleAccess(r)||usableRoad(r)&&r.id!==q.road.id,true))return false
    if(p.slab||p.joined){
      const station=(x-q.x)*q.tx+(z-q.z)*q.tz
      if(q.lot&&(station<q.lot.left+half+.12||station>q.lot.right-half-.12))return false
    }
    prev=v
  }
  return Math.abs(prev-h)<.146*len+.102
}

export function walkReading(q){
  if(!q.foot)return
  const pick=observation(q.m)
  if(pick&&pick.stamp===walkSignature(q))return pick
}

export function measuredWalk(w,q,blocked){
  const pick=walkReading(q)
  if(!pick){
    const end=walkEnd(w,q,walkSignature)
    if(end)q.foot.walkEnd=end
    return
  }
  if(!pick.lawn)return fitWalk(w,q,pick.code,blocked)
  const stop=lawnStart(q)
  if(stop!==undefined)q.foot.lawnStart=stop
}

// Leave the original path in the walking, gate and planting plans.
// End the inferred paving at the stair toe. Some paths start well
// behind it with the first metre under the porch or flight.
export function lawnStart(q){
  const {entry,foot:p,drive:g,lot}=q
  if(!entry||!walkFrame(q)||p.maskOnly||p.entranceWalk!=null||p.driveTone||
    p.landing||p.slot||g?.joined||g?.observed||g?.courtLane||g?.pad||
    lot?.guide?.trace||lot?.guide?.apron)return
  const x=p.bx-p.ax,z=p.bz-p.az,d=Math.hypot(x,z)
  const u=entry.x-p.ax,v=entry.z-p.az
  if(Math.abs(u*z-v*x)>.121*d)return
  const a=(u*x+v*z)/d
  if(a<-.035||d-a<5.076)return
  return a+.161
}

// A narrow unpainted strip can remain where a joined slab meets the
// back of a paved public margin. Keep the original crossing, walking
// line and planting exclusions. Only the ground finish spans this join.
export function gateJoin(q,panel){
  const {foot:p,drive:g,tx,tz,nx,nz}=q
  const U=(x,z)=>(x-p.bx)*tx+(z-p.bz)*tz
  const V=(x,z)=>(x-p.bx)*nx+(z-p.bz)*nz
  const xyz=(u,v)=>[p.bx+tx*u+nx*v,p.bz+tz*u+nz*v]
  const rim=q.rim+V(q.x,q.z),start=V(...panel.slab[0])
  if(start<=rim||start>rim+.49)return
  const near=V(g.bx,g.bz),far=V(g.ax,g.az)
  const slope=U(p.ax,p.az)/V(p.ax,p.az)
  const edge=v=>{
    const t=(v-near)/(far-near)
    const u=slope*v,d=U(g.bx,g.bz)*(1-t)+U(g.ax,g.az)*t
    const side=Math.sign(d-u)
    return [xyz(u+side*(p.half-.095),v),xyz(d-side*(g.half-.095),v)]
  }
  const [a,b]=edge(rim-.10),[d,c]=edge(start+.234)
  return [a,b,c,d]
}

export function fitWalk(w,q,code,blocked){
  const frame=walkFrame(q)
  if(!frame)return
  const {ax,az,a,h}=frame
  const {foot:p,drive:g,entry,x,z,tx,tz,nx,nz}=q
  const {bx:px,bz:pz}=p
  const xyz=(u,v)=>[px+tx*u+nx*v,pz+tz*u+nz*v]
  const U=(x,z)=>(x-px)*tx+(z-pz)*tz
  const V=(x,z)=>(x-px)*nx+(z-pz)*nz
  const rim=q.rim+V(x,z)
  const type=code&3,tone=(code&4)?2:1
  const i=code>>>3&127,k=code>>>10
  const G=g&&V(g.ax,g.az),B=g&&V(g.bx,g.bz)
  const driveAt=v=>U(g.ax,g.az)+(U(g.bx,g.bz)-U(g.ax,g.az))*(G-v)/(G-B)
  if(g?.joined||g?.grassCentre||g?.observed||g?.courtLane||p.landing||p.driveTone)return
  if(type===1){
    // Walk the last part straight on to the toe before turning, even
    // on an oblique frontage. A diagonal from the garage can run
    // straight through the return of a stair handrail.
    if(!g||!entry||g.landing||G-B<4.5||!i||q.paths.some(u=>u.entryPath===p))return
    const {front}=q.f
    if(front.nx*nx+front.nz*nz>-.959)return
    const d=h-i*.05,b=driveAt(d)-Math.sign(driveAt(d)-a)*(g.half-.31)
    if(d<rim+1.04||d>G-.095||Math.abs(b-a)>4.67)return
    const [bx,bz]=xyz(b,d)
    const u=ax+.746*front.nx,v=az+.746*front.nz
    if((bx-ax)*front.nx+(bz-az)*front.nz<.386)return
    const fill={half:p.half,drive:false,joined:true,driveTone:tone}
    const toe={...fill,ax,az,bx:u,bz:v,porch:true,entryPath:p}
    const arm={...fill,ax:u,az:v,bx,bz,t:g.t}
    if(!safe(w,q,toe,blocked)||!safe(w,q,arm,blocked))return
    q.paths.push(toe)
    Object.assign(p,arm)
  }else if(type===2||type===3){
    if(type===2&&(!g||G-B<3||g.landing))return
    const start=type===2?Math.max(rim+.38,1.35):Math.max(rim+.44,1.52)
    const end=type===2?Math.min(h-.157,G-.115):h-.157
    if(end<start+2.02)return
    const width=v=>{
      const u=a*v/h
      if(type===3)return [u-i*.225,u+k*.225]
      const gap=driveAt(v)-u
      const side=Math.sign(gap)
      return [u-side*.551,u+gap-side*(g.half-.078)].sort((a,b)=>a-b)
    }
    const [l,r]=width(start),[u,v]=width(end)
    if(Math.min(r-l,v-u)<1.11||Math.max(r-l,v-u)>5.35)return
    const [Ax,Az]=xyz((u+v)*.5,end),[bx,bz]=xyz((l+r)*.5,start)
    const quad=[xyz(l,start),xyz(r,start),xyz(v,end),xyz(u,end)]
    const half=Math.max(v-u,r-l)*.5
    const slab={ax:Ax,az:Az,bx,bz,half,drive:false,joined:true,porch:true,entryPath:p,
      driveTone:tone,slab:quad}
    if(!safe(w,q,slab,blocked))return
    if(type===2&&joins.get(q.m.id)===walkSignature(q))slab.gateFill=gateJoin(q,slab)
    p.driveTone=tone
    q.paths.push(slab)
  }else return
  p.entranceWalk=code
  return true
}
