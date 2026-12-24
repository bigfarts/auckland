// Open retractable canopy in its photographed, extended state. The
// public-space survey is ordered from the two gutter corners to the
// two high ones, in local dm. Keep the same corners in the skyline.
import {pavilionSurvey} from './architecture-pavilion-plan.js'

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
