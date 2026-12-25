import {pavilionSurvey} from './architecture-pavilion-plan.js'
import {northcroftBeds} from './architecture-northcroft.js'

// Covered walkways. The two transparent Northcroft shelters drain
// to a low central channel. Preserve the rail spacing and the three
// higher cross arms seen in both the aerial and the survey. The shape
// of the braces under each arm is inferred.
function glazedWalk(b,site,pt,base,rise,tint){
  const far=b.level===3,metal=site.metal
  const along=(u,v,h)=>pt(u,v,h-rise*v)
  const gutter=v=>rise-.151*(1-Math.abs(2*v-1))
  const line=(p,q,w,d,col=metal)=>b.line(...p,...q,w,d,col)
  const dark=0x485558
  const panel=(l,r,a,d,col,solid=false)=>{
    const p=along(0,l,a),q=along(1,l,a),s=along(1,r,d),t=along(0,r,d)
    const material=solid?'metal':'screenGlass'
    b.face(material,col,p,q,s,t)
    if(!far)b.face(material,col,t,s,q,p)
  }
  for(let j=0;j<=5;j++){
    const v=j/5,h=gutter(v)
    line(along(0,v,h-.05),along(1,v,h-.05),.122,.104)
    if(j===5)continue
    if(j===2){
      panel(v,.6,.006,.006,dark,true)
      for(const edge of [.4,.6])panel(edge,edge,.006,h-.061,metal,true)
    }else panel(v,v+.2,h,gutter(v+.2),tint)
  }
  for(const u of [.091,.5,.909]){
    const [x,y,z]=along(u,.5,.914)
    const floor=far?base-.43:b.ground(x,z)-.06
    line([x,floor,z],[x,y,z],.213,.213,0xbec5c4)
    line(along(u,.381,.769),along(u,.619,.769),.343,.384,0xcbcfcd)
    if(!far)b.hit(x,z,.235,.235)
    if(!b.level)line([x,floor,z],[x,floor+.334,z],.318,.318,dark)
    for(const v of [0,1]){
      line(along(u,v,.446),along(u,.5,-.164),.178,.127)
      if(b.level<2)line(along(u,.5,-.892),along(u,v?.817:.183,.194),.099,.094)
    }
  }
  if(!far)for(let j=0;j<=10;j+=b.level<2?1:5){
    const u=j*.1
    for(const v of [0,1])line(along(u,v,.56),along(u,v?.6:.4,.442),.054,.041)
  }
  return true
}

// Open retractable canopy in its photographed, extended state. The
// public-space survey is ordered from the two gutter corners to the
// two high ones, in local dm. Keep the same corners in the skyline.
export function retractableShell(b,m){
  const {r,s}=m,q=pavilionSurvey(r)?.awning
  if(!q)return false
  const far=b.level===3,detail=b.level<2
  if(far)b.mode=18
  const path=r[1],base=r[2]*.1
  const pt=(u,v,dy=0)=>{
    const xz=k=>(1-v)*((1-u)*path[k]+u*path[k+2])+v*((1-u)*path[k+6]+u*path[k+4])
    return [s.x+xz(0)*.1,base+((1-v)*r[3]+v*r[4])*.1+dy,s.z+xz(1)*.1]
  }
  if(q.glazed){
    northcroftBeds(b,m)
    return glazedWalk(b,q,pt,base,(r[4]-r[3])*.1,r[5])
  }
  // The canvas runs between cross rails. Model its shallow sag only
  // at street distance. Leave both sides open beneath the frame.
  const segment=(v,w,a,c,paint)=>{
    const p=pt(0,v,a),h=pt(0,w,c),k=pt(1,w,c),l=pt(1,v,a)
    b.face('paint',paint,p,h,k,l)
    b.face('paint',paint,l,k,h,p,null,[.72,.72,.72,.72])
  }
  for(let i=0;i<q.folds;i++){
    const a=i/q.folds,h=.25/q.folds
    segment(a,a+h,0,-.024,q.canvas)
    if(detail){
      segment(a+h,a+2*h,-.024,-.05,q.shade)
      segment(a+2*h,a+3*h,-.05,-.024,q.shade)
    }else segment(a+h,a+3*h,-.024,-.024,q.shade)
    segment(a+3*h,a+4*h,-.024,0,q.canvas)
    if(detail&&i)b.line(...pt(0,a,-.018),...pt(1,a,-.018),.041,.04,q.metal)
  }
  for(const v of [0,1])
    b.line(...pt(0,v,-.068),...pt(1,v,-.068),.177,.139,q.metal)
  for(let i=0;i<=q.bays;i++){
    const u=i/q.bays
    b.line(...pt(u,0,-.061),...pt(u,1,-.061),.168,.127,q.metal)
    for(const v of [0,1]){
      const [x,y,z]=pt(u,v,-.118),foot=far?base-.61:b.ground(x,z)-.065
      b.line(x,foot,z,x,y,z,.114,.114,q.metal)
      if(!far)b.hit(x,z,.114,.114)
      if(!b.level){
        b.line(x,foot,z,x,foot+.159,z,.169,.169,q.metal)
        b.line(x,y-.14,z,x,y-.039,z,.132,.132,0x685f59)
      }
    }
  }
  return true
}
