// A frame is rigid. Sample one actual roof plane rather than draping
// individual module corners over ridges or down into valleys. The same
// test works with the street envelope or the packed skyline triangles.
export function supportPlane(panel,height,tolerance=.033){
  const {x,z,w,d,c,s}=panel
  const at=(u,v)=>height(x+u*c-v*s,z+u*s+v*c)
  const l=-w*.5,r=-l,a=-d*.5,b=-a
  const A=at(l,a),B=at(r,a),C=at(r,b),D=at(l,b),centre=at(0,0)
  const y=(A+B+C+D+centre*4)/8
  const du=(B+C-A-D)/(2*w),dv=(C+D-A-B)/(2*d)
  if(!Number.isFinite(y)||du*du+dv*dv>.91)return
  const ok=(u,v,value)=>Math.abs(value-(y+du*u+dv*v))<=tolerance
  if(!ok(l,a,A)||!ok(r,a,B)||!ok(r,b,C)||!ok(l,b,D)||!ok(0,0,centre))return
  if(!ok(l,0,at(l,0))||!ok(r,0,at(r,0))||!ok(0,a,at(0,a))||!ok(0,b,at(0,b)))return
  return {y,du,dv}
}

export function arrayPlan(x,z,angle,width,depth){
  const t=angle*Math.PI/65536
  return {x,z,c:Math.cos(t),s:Math.sin(t),w:width,d:depth}
}

export const mount=.132

// Keep the same clockwise outer ring in every detail tier. The upper
// surface lies above the tile ridges, with space for the rails beneath.
export function solarPoint(q,h,u,v,lift=mount){
  return [q.x+q.c*u-q.s*v,h.y+h.du*u+h.dv*v+lift,q.z+q.s*u+q.c*v]
}

export function solarCorners(q,h){
  const w=q.w*.5,d=q.d*.5
  return [solarPoint(q,h,-w,d),solarPoint(q,h,w,d),solarPoint(q,h,w,-d),solarPoint(q,h,-w,-d)]
}
