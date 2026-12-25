// Each measured plane has its own gradient, so a second wing can rotate
// independently and the two faces of a gable needn't have equal pitches.
// Old records begin with an angle in quarter degrees. This tag cannot
// denote one of those bearings.
export const facetTag=-32768

export function facetWings(data,x0,z0,drop){
  // [tag, rise in mm, plane count, (dx, dz, intercept) x count, masks ...]
  // Gradients and heights are in 1/10000 units relative to the lower
  // corner of the original survey ring and the nominal eave height.
  const n=data[2],bank=[[0,0,-drop,0]],wings=[]
  let k=3
  for(let i=1;i<=n;i++){
    const a=data[k++]/10000,b=data[k++]/10000,c=data[k++]/10000
    bank.push([a,b,c-a*x0-b*z0,i])
  }
  for(;k<data.length;k++){
    const group=[]
    for(let mask=data[k],j=1;mask;mask>>>=1,j++)if(mask&1)group.push(bank[j])
    wings.push(group)
  }
  return Object.assign(wings,{bank,peak:data[1]*.001,flatPlane:bank[0]})
}

export function shallowFacets(data){
  for(let i=3;i<3+3*data[2];i+=3)if(Math.hypot(data[i],data[i+1])>=1700)return false
  return true
}
