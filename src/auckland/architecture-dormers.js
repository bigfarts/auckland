// Local x runs across the upstand and negative z points up the parent
// slope. The measured gable meets that slope at two sloping valleys.
import {roomCoordinates} from './architecture-rooms.js'
import {dormerPlans,dormerOverhang,supportedDormer} from './architecture-dormer-plan.js'
import {fold,flashing} from './architecture-crimp.js'
import {infillPaint} from './architecture-home-colour.js'
import {bead,lining,gableCourse} from './architecture-panelling.js'

// The survey fixes the roof. The short eave, cladding and single
// recessed opening below it are estimates. Retain a solid panel where
// a sill and head flashing cannot clear both the roof and the rake.
function cheeks(b,p,q,body){
  const {half,pitch,grade,peak,base}=q
  const H=peak-base,w=half-(b.level>=2?0:.115),z=b.level>=2?0:-dormerOverhang
  const at=x=>H-pitch*Math.abs(x)
  const E=at(w),y=-z*grade
  const lapped=p.material==='siding'
  const material=b.level===2?'far':lapped?'siding':'batten'
  const course=lapped&&gableCourse(p)
  const uv=(x,y)=>lapped?[course.first+y/course.span,x/2.4]:[x,y]
  const panel=(l,r,a,c,d)=>b.face(material,body,
    [l,a,z],[r,a,z],[r,c,z],[l,d,z],
    [...uv(l,a),...uv(r,a),...uv(r,c),...uv(l,d)],[.726,.726,.67,.67])
  for(const side of [-1,1]){
    const x=w*side,Q=[x,E,-E/grade],R=[x,E,z]
    const [m,n]=side>0?[Q,R]:[R,Q]
    b.face(material,body,[x,y,z],m,n,null,
      [...uv(z,y),...uv(m[2],E),...uv(n[2],E)],[.571,.68,.78])
  }
  const width=Math.min(.729,w*.694)
  const sill=y+.199,head=Math.min(y+1.603,at(width)-.24)
  if(head-sill<.692||width<.36||b.level===2){
    panel(-w,0,y,H,E)
    panel(0,w,y,E,H)
    return
  }
  const lip=at(width),l=-width,r=width
  panel(-w,l,y,lip,E)
  panel(r,w,y,E,lip)
  panel(l,r,y,sill,sill)
  panel(l,0,head,H,lip)
  panel(0,r,head,lip,H)
  const back=z-.063,front=z+.036
  lining(b,l,r,sill,head,back,z,p.trim)
  const from=b.batches.get('housePane')?.u.length??0
  b.face('housePane',0x566979,[l,sill,back],[r,sill,back],[r,head,back],[l,head,back],
    [0,0,1,0,1,1,0,1],[.736,.736,.974,.974])
  roomCoordinates(b,from,p,{x:q.x,y:q.z})
  const edge=p.old?p.trim:p.frame
  for(const x of [l,r])bead(b,x-.046,x+.046,sill,head,z,front,edge,.78,'stile')
  for(const h of [sill,head])bead(b,l-.054,r+.054,h-.047,h+.047,z,front,edge,.78,'rail')
  if(width>.491)bead(b,-.025,.025,sill,head,back,back+.036,edge,.78,'stile')
  if(!b.level){
    bead(b,l-.09,r+.09,sill-.067,sill-.022,z,front+.06,p.trim)
    bead(b,l-.067,r+.067,head+.048,head+.069,z,front+.046,p.trim)
  }
}

function cap(b,q,skin,tint,trim){
  const {peak,eave,base,half,tail,tip,pitch,grade}=q
  const H=peak-base,E=eave-base
  const tile=skin==='panTiles',scale=tile?1:.615
  const stretch=Math.hypot(1,pitch)
  const A=[0,H,0],D=[0,H,-tip]
  // Keep the same tile overlap and rib direction as a measured ridge.
  // Both flanks descend away from the crest along negative texture V.
  const cover=(side,a,c,d,e)=>{
    const uv=([x,,z])=>[side*z/scale,-side*x*stretch/scale]
    b.face(tile?'panTiles':'archIron',tint,a,c,d,e,[...uv(a),...uv(c),...uv(d),...uv(e)])
  }
  const h=(x,z)=>Math.max(-z*grade,H-pitch*Math.abs(x))
  const metal=b.level<2&&flashing(tint,tile,1.038)
  const fascia=(l,r)=>b.face('paint',trim,
    [l[0],l[1]-.112,l[2]],[r[0],r[1]-.112,r[2]],r,l,null,[.587,.587,.882,.882])
  for(const side of [-1,1]){
    const x=side*half,B=[x,E,0],C=[x,E,-tail]
    if(side>0)cover(side,A,B,C,D)
    else cover(side,A,D,C,B)
    if(b.level>=2)continue
    const [l,r]=side>0?[A,B]:[B,A]
    fascia(l,r)
    const rear=[x,E,-(E-.112)/grade]
    if(side>0)fascia(B,C)
    else fascia(C,B)
    const under=([u,v],t)=>[u,v-.112,t]
    b.face('paint',trim,under(l,0),under(l,-.155),under(r,-.155),under(r,0),
      null,[.612,.293,.293,.612])
    const top=E-.112,a=Math.min(x,x-.118*side),d=Math.max(x,x-.118*side)
    b.face('paint',trim,[a,top,-.155],[a,top,rear[2]],[d,top,rear[2]],[d,top,-.155],
      null,[.413,.476,.476,.413])
    if(!b.level)fold(b,C,D,false,metal,h)
  }
  if(b.level<2)fold(b,A,D,tile,metal,h)
}

export function raisedEnds(b,m,p,skin){
  const group=dormerPlans(m)
  if(!group)return
  const body=p.brick?infillPaint(p):p.body
  const valid=[]
  for(const q of group){
    if(!supportedDormer(q,skin))continue
    // Rounding a stored offset to a centimetre can move the contact
    // slightly. Use the actual seating elevation for both valleys.
    q.base=skin(q.x,q.z)
    q.tail=(q.eave-q.base)/q.grade
    q.tip=(q.peak-q.base)/q.grade
    valid.push(q)
    b.at(q.x,q.base,q.z,Math.atan2(-q.c,-q.d),()=>{
      cheeks(b,p,q,body)
      cap(b,q,skin.skin,skin.colour,p.trim)
    })
  }
  return valid
}
