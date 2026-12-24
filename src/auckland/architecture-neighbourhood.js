// Small shops, public-facing studios and dairies on the original
// residential survey. Keep the measured eaves, tenant positions and
// continuous public pavement on both sides of each tenancy.
import {shade} from '../mesh.js'
import {clamp,noise} from './world.js'
import {corners,edges,houseWall,roof,fascia} from './roofs.js'
import {recoverRoof} from './architecture-recovery.js'
import {commercialUse} from './architecture-retail-use.js'
import {retailWalk} from './architecture-walk.js'
import {shopPlan} from './architecture-shop-plan.js'
import {containerCafe} from './architecture-shop-court.js'
import {postOffice} from './architecture-shop-post.js'
import {parkCafe} from './architecture-shop-park.js'
import {thresholdSite} from './architecture-shop-entry.js'
import {serviceDoor} from './architecture-garages.js'
import {storeys} from './architecture-arcades.js'
import {ledge,rib} from './architecture-trims.js'
import {cutWall,bead} from './architecture-panelling.js'
import {shadeEave,footing} from './architecture-recess.js'
import {recessedWindow} from './architecture-casements.js'
import {roomCoordinates} from './architecture-rooms.js'
import {adjoiningShells,coveredSills,clearOpening} from './architecture-opening-clearance.js'
import {elevation} from './architecture-elevation.js'

const clay=[0xa4634b,0x945348,0xba9064,0xb68b67,0x7d5949]
const lime=[0xd3cab9,0xe5dfcd,0xcac4b8,0xddd9cd,0xe8e7de,0xc2c8c6,0xd0c6b1,0xb4b8b1]
const siding=[0xa4afa7,0xe1dfd2,0xc3c9c7,0xd3c8ae,0xe9e6dd,0xc6c2b5,0x647679,0x6c776a]
const white=0xede8dd
const aluminium=[0x303233,0x50514e,0x282928,0x615345,0xa19c8c,0x4f5d5d]
const dairy=[
  [0x234991,0xfdf9ef],[0xf4eee1,0x17355f],[0x204478,0xf8ecc9],
  [0x9b332f,0xeee9dc],[0x254a46,0xf1ebd5],[0xf2e9d7,0x802320]
]
const counter=[
  [0x344240,0xe7dfd2],[0x1f2c2b,0xf5efdd],[0x513b2b,0xfff4e7],
  [0xe5e0d6,0x282722],[0x41585a,0xe3dfd1],[0xf1e9d3,0x553e36]
]
const choose=(items,n)=>items[n%items.length]

function scheme(p,r,use){
  const salt=p.salt,role=use[0],corner=role==='corner'
  const cottage=r[8]&&role==='cafe'&&r[7]===1&&salt%3!==2
  const material=use[2]==='brick'?'archBrick':use[2]==='wood'?'siding':
    use[2]==='plaster'?'plaster':cottage?'siding':salt%4===1?'archBrick':'plaster'
  const brick=material==='archBrick'
  const trim=cottage||corner&&salt%3===1?white:choose(aluminium,salt>>2)
  const body=choose(brick?clay:material==='siding'?siding:lime,salt>>1)
  return {...p,role,kind:4,material,body,trim,frame:trim,brick,period:brick?'brick':'bevel',
    eraStyle:cottage?'postwar':'',characterRow:!!(p.family===7||p.family===8),podium:brick?8:4}
}

function front(b,m,p,f,grade,foot){
  const {l,r,width,units,low,cap,clear,shift}=f
  const centre=(l+r)*.5
  const high=Math.max(...units.map(q=>q.grade))-low+.149
  const room=cap-high
  const row=units.map((q,i)=>{
    const id=(p.salt>>1)+i
    const sign=p.role==='corner'&&!/^Four Square|^Woolworths/i.test(q.label?.name)?
      choose(dairy,id):p.role==='cafe'&&!/starbucks|coffee club/i.test(q.label?.name)?
        choose(counter,id):null
    return {...q,t:q.t-centre,sign}
  })
  const depth=Math.min(clear,shift>.317?shift+.036:p.role==='corner'?2.319:
    p.role==='service'?1.461:p.material==='siding'?.784:1.578+.089*(p.salt%7))
  const thickness=clamp((room-2.118)*.68,.246,.541)
  const a={retail:true,units:row,street:true,clear,depth,frame:p.frame,
    thickness,head:Math.min(cap-thickness-.038,high+2.693)}
  // Some of the cover lies in the original plan, some outside it.
  // Offset the wall and collision path together, then restore the
  // observed drip line and deck elevation relative to that wall.
  if(f.observed){
    a.depth=f.observed.depth
    if(a.depth){
      a.thickness=.238
      a.head=f.observed.deck-.154
    }
  }
  b.at(centre,0,0,0,()=>storeys(b,{w:width},p,a,low,foot,cap))
  if(b.level<2){
    for(const u of [l,r])rib(b,u,foot,cap,.133,.228,p.body)
    if(f.upper)ledge(b,l,r,cap+.033,.137,.299,p.trim)
  }
  footing(b,grade,l,r,.174,.274,.436)
}

function flank(b,m,p,f,l,r,bottom,high,grade,rows,entry=false){
  const width=r-l,h=high-bottom
  if(width<.018||h<.018)return
  const {e,publicSide,low}=f
  const street=entry||publicSide
  if(b.level===2){
    const form=width<1.981||h<2.266||!rows?10:p.brick?8:4
    elevation(b,l,bottom,r,high,0,form,p.salt,p.body,Math.max(1,rows))
    return
  }
  const cuts=[]
  let access=null
  const n=clamp(Math.round(width/(street?3.257:4.438)),1,11)
  const pitch=width/n,storey=h/Math.max(1,rows)
  for(let i=0;i<n&&rows;i++){
    const x=l+pitch*(i+.5)
    if(pitch<1.367)break
    const y=grade(x,.118)+.158
    const seed=noise(e.cx+x,e.cz,p.seed+i*13)
    const base=Math.max(y,bottom+.047)
    if(!entry&&!street&&!access&&seed<.178&&width>3.094&&high-y>2.483){
      const site=thresholdSite(b,m,e,x,.513)
      if(site&&site.grade-low<y+.102){
        const a=site.grade-low+.14
        access={l:x-.478,r:x+.478,a,c:a+2.127,t:x,w:.912}
        cuts.push(access)
        continue
      }
    }
    for(let j=0;j<rows;j++){
      if(!j&&!entry&&!street&&seed<.519)continue
      const k=j?bottom+j*storey:base
      const head=Math.min(high-.247,bottom+storey*(j+1)-.387,k+2.481)
      const sill=k+(j||entry?.751:street?.883:1.383)
      if(head-sill<.527)continue
      const width=Math.min(pitch-.698,street?2.219:1.504)
      const slot=f.sills?clearOpening(f.sills,x,width,sill):{x,w:width}
      if(!slot)continue
      const {x:u,w}=slot
      const win={l:u-.5*w,r:u+.5*w,a:sill,c:head,x:u,y:.5*(sill+head),
        w,h:head-sill,seed,step:pitch,storey,base:k}
      cuts.push(win)
    }
  }
  cutWall(b,e,p,l,r,bottom,high,street&&!b.level,false,cuts)
  for(const win of cuts){
    if(win===access){
      serviceDoor(b,p,access,access.a,2.108,access)
      continue
    }
    const from=b.batches.get('housePane')?.u.length??0
    if(!b.level)recessedWindow(b,p,win)
    else{
      const {l,r,a,c}=win
      b.face('housePane',0x556465,[l,a,.017],[r,a,.017],[r,c,.017],[l,c,.017],[0,0,1,0,1,1,0,1])
      bead(b,l-.027,r+.027,a-.052,a,.023,.109,p.frame)
    }
    roomCoordinates(b,from,p,win)
  }
}

function face(b,m,p,f,foot,grade){
  const {e,units,wall,cap,upper}=f
  const left=-.5*e.w,right=.5*e.w
  if(units){
    for(const [l,r]of [[left,f.l],[f.r,right]]){
      flank(b,m,p,f,l,r,foot,cap,grade,r-l>2.219?1:0,true)
    }
    front(b,m,p,f,grade,foot)
    if(upper)flank(b,m,p,f,left,right,cap,wall,grade,upper,true)
  }else{
    const rows=clamp(m.r[7],1,Math.max(1,Math.floor((wall-foot)/2.326)))
    flank(b,m,p,f,left,right,foot,wall,grade,rows)
  }
  shadeEave(b,p,e,foot,foot,wall,p.material==='siding',grade)
  if(b.level||e.w<2.451||wall<foot+.516)return
  const u=right-.094,y=grade(u,.146)+.084
  if(y+.341<wall){
    const tint=shade(p.trim,.873)
    b.pipe([u,y,.099],[u,wall-.069,.099],.042,tint,'paint',.042,6,false)
    const count=Math.ceil((wall-y)/1.866)
    for(let j=0;j<count;j++){
      const v=y+(wall-y)*(j+.5)/count
      b.pipe([u,v,.099],[u,v+.029,.099],.052,p.trim,'paint',.052,6,false)
    }
  }
}

function gradeFloor(e,grade,wall){
  let bottom=wall-.601
  const n=Math.max(2,Math.ceil(e.w/1.583))
  for(let i=0;i<=n;i++){
    const x=e.w*(i/n-.5)
    bottom=Math.min(bottom,grade(x,.273)-.479,grade(x,-.084)-.369)
  }
  return bottom
}

export function neighbourhoodShop(b,m,outline,lines,low,under,colour,p){
  const data=commercialUse(m.r)
  if(!data||under!=null||p.special)return null
  if(m.id===-1091483656)return containerCafe(b,low,data)
  if(m.id===3686992)return postOffice(b,m,lines,low,data)
  if(m.id===3985002)return parkCafe(b,m,lines,low,data)
  const r=recoverRoof(m.r),walk=retailWalk(m,b.region)
  if(walk.cover)return null
  const sides=walk.lines||lines
  const sign=scheme(p,r,data)
  const inner=(r[11]||[]).map(h=>corners(h,m.s))
  const wall=houseWall(r,outline,lines)
  const skin=roof(b,outline,inner,lines,low+wall,low+r[4]*.1,r[8],colour,b.level<2,'roof',r[12])
  const faces=shopPlan(b,m,sign,lines,sides,low,skin,data)
  const neighbours=b.level<2&&adjoiningShells(b.region,m,low)
  for(const f of faces){
    const {e,rim}=f
    if(neighbours)f.sills=coveredSills(neighbours,e)
    const {cx,cz,nx,nz}=e
    const grade=(x,z)=>b.ground(cx+x*nz+nx*z,cz-x*nx+nz*z)-low
    const floor=gradeFloor(e,grade,f.wall)
    const end=low+f.wall
    b.at(cx,low,cz,e.yaw,()=>face(b,m,sign,f,floor,grade))
    if(walk.lines&&f.shift>.001){
      // At the ends of an inset one junction can remain on the exact
      // survey vertex. Close a triangular soffit in that case.
      const a=[rim.x,end,rim.z],c=[rim.u,end,rim.v]
      const d=[e.x,end,e.z],k=[e.u,end,e.v]
      const colour=shade(sign.body,.643)
      const triangle=(u,v,w)=>{
        if(Math.abs((v[0]-u[0])*(w[2]-u[2])-(v[2]-u[2])*(w[0]-u[0]))>1e-6)
          b.face('paint',colour,u,v,w)
      }
      triangle(a,d,k)
      triangle(a,k,c)
    }
    fascia(b,rim,end,skin,sign.body,sign.trim,b.level<2,!skin.style,
      sign.brick?'archBrick':'plaster',f.shift>.18?.076:.183)
  }
  for(const path of inner){
    for(const e of edges(path.reverse())){
      const y=low+wall
      const bottom=Math.min(b.ground(e.x,e.z),b.ground(e.u,e.v))-.31
      b.at(e.cx,0,e.cz,e.yaw,()=>{
        const w=e.w*.5
        b.face('plaster',sign.body,[-w,bottom,0],[w,bottom,0],[w,y,0],[-w,y,0])
      })
    }
  }
  return {wall,faces}
}
