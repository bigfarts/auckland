// BA32 3604 and 3704. The Quad, lower gallery and Kate Edger courtyard
// have separate public pavement levels. Feather the court edges below
// their façades. Preserve the sloping bank to Alfred Street on the north.
const c=Math.cos(.6977826),s=Math.sin(.6977826)
function apron(base,y,edge,margin=.932){
  if(edge>=margin+1.568)return base
  // Non-road paving is drawn 132 mm above the bare-earth height.
  const surface=y-.132
  if(edge<=margin)return surface
  const t=(edge-margin)/1.568
  return surface+(base-surface)*t*t*(3-2*t)
}
export function quadGrade(x,z,base){
  const dx=x-1707.9,dz=z+507.85
  const u=dx*c+dz*s,v=dz*c-dx*s
  if(u>54){
    const north=Math.max(-51,-40.141-.441*(u-58))
    const edge=Math.max(58-u,u-88.374,north-v,v+28.8)
    return apron(base,38.03,edge,.28)
  }
  if(u>28)return apron(base,42.648,Math.max(31.4-u,u-34.66,-v,v-4.22),.58)
  if(v>29.42&&u>5.5)return apron(base,45.568,Math.max(8-u,u-18.63,v-51.4))
  return apron(base,45.58,Math.max(-u,u-18.58,-v,v-29.42))
}
