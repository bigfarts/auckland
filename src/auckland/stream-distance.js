// Keep a strip of full geometry around the walk and along its short
// prefetch segment. A nearby wall can sit just inside a block whose
// centre is another 42 m away. The ground grid has twice that diagonal.
function nearby(x,z,h,r2){
  const a=Math.max(0,Math.abs(x)-h),b=Math.max(0,Math.abs(z)-h)
  return a*a+b*b<r2
}

export function nearDetail(size,quality,dx,dz,ax,az,d,retained){
  // Preserve the radial budget on-axis and the old release distance.
  if(d<(size===120?103:61)+(retained?16:0))return true
  const h=size*.5
  const reach=size===120?(quality===2?47:quality?33:24):(quality===2?48:quality?37:28)
  const r=reach+(retained?12:0)
  if(d>=r+h*Math.SQRT2)return false
  const r2=r*r
  if(nearby(dx,dz,h,r2)||nearby(dx-ax,dz-az,h,r2))return true
  const l2=ax*ax+az*az
  if(l2<.0001)return false
  // A nearest point in the middle of the segment projects from one
  // of the four corners. A crossing of a block is already caught by
  // the radial test above. This also covers a parallel edge.
  for(let i=0;i<4;i++){
    const x=dx+(i&1?h:-h),z=dz+(i&2?h:-h)
    const along=x*ax+z*az
    if(along<=0||along>=l2)continue
    const across=x*az-z*ax
    if(across*across<r2*l2)return true
  }
  return false
}
