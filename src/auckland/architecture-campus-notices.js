// Campus-wide names are often repeated on every wing, including utility
// buildings. Require a plausible public entrance before repeating one.
import {schoolName} from './architecture-schools.js'
import {entries} from './architecture-survey-arcade.js'
import {line} from './architecture-shop-parts.js'

function sharedName(world,m){
  for(const h of world.houses(m.x,m.z,92)){
    if(h.id!==m.id&&h.r[9]===m.r[9])return true
  }
  return false
}

export function campusSign(world,m,p,front,annex){
  const title=p.name
  if(!front||!title||title.length>=54)return
  const hall=p.hall&&/\b(?:gym(?:nasium)?|sports|hall|auditorium|aquatic|swimming)\b/i.test(title)
  if(!schoolName(m.r[9])&&!hall)return {title}
  const hints=entries(m.id,front.e,true)
  const approach=front.visible&&front.normal<23
  if(!hall&&!hints.length&&(!approach||!front.direct)&&sharedName(world,m))return
  if(annex)return {title}
  return {title,hints,approach,role:hall?'hall':p.infant||/primary|puna reo|k[ōo]hanga/iu.test(title)?'junior':'school'}
}

// A tagged entry or mapped walk must line up with this particular
// doorway. A path at the far end of a long wall does not qualify.
function publicDoor(world,e,u,sign){
  if(sign.hints.some(q=>Math.abs(q.u-e.w*.5-u)<1.04))return true
  if(!sign.approach&&sign.role!=='hall')return false
  const {nx,nz}=e,x=e.cx+nz*u,z=e.cz-nx*u
  const path=world.roadAt(x+nx*.75,z+nz*.75,5.1,k=>k.k>=10&&k.k<=14&&!(k.flags&6))
  if(!path||path.d>5.1)return false
  const a=path.x-x,b=path.z-z
  return a*nx+b*nz>1&&Math.abs(a*nz-b*nx)<2.1
}

export function campusNotices(b,e,u,x,y,sign,seed){
  if(!sign?.role||!publicDoor(b.region,e,u,sign))return
  if(b.level)return x
  // Anodised case, folded rain cap, two hinges and the latch. Papers
  // share one small non-emissive face on the block's lettering atlas.
  b.box(x,y,.091,.932,.612,.109,0x777974,'metal',.594)
  b.box(x,y+.302,.113,.958,.029,.162,0x969791,'metal')
  line(b,x,y,.147,.902,.562,0x3e4240)
  b.label({role:sign.role,seed},x,y,.151,.872,.542,0xe6e5de,0x525653,'notice')
  for(const h of [-.171,.172])line(b,x-.455,y+h,.15,.021,.075,0xa7a8a0)
  b.box(x+.454,y-.067,.152,.021,.046,.023,0x444944,'metal')
  return x
}
