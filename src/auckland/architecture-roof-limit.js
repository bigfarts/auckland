// A second, steeper slope can meet a shallower roof along an eave.
// Register only checked live survey rows. Roof and elevation queries
// share the same plane, without adding a new ridge record format.
const limits=new WeakMap()
export function limitPitch(pitch,edge,slope){
  limits.set(pitch,{edge,slope})
}

export function eaveLimit(data,outline){
  const q=limits.get(data)
  if(!q||!Number.isFinite(q.slope)||q.slope<=0||!outline[q.edge])return
  const [x,z]=outline[q.edge],[u,v]=outline[(q.edge+1)%outline.length]
  const length=Math.hypot(u-x,v-z)
  if(length<.2)return
  const dx=(v-z)/length*q.slope,dz=(x-u)/length*q.slope
  // Only a supporting edge is suitable. An inward return would
  // otherwise flatten another wing on the far side of the line.
  if(outline.some(([a,b])=>(a-x)*dx+(b-z)*dz<-.001))return
  return [dx,dz,-x*dx-z*dz]
}
