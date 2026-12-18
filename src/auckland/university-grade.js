// BA32 3604 and 3704. The Quad, lower gallery and Kate Edger courtyard
// have separate public pavement levels. Feather the court edges below
// their façades. Preserve the sloping bank to Alfred Street on the north.
const c=Math.cos(.6977826),s=Math.sin(.6977826)
const a=Math.cos(.6934193),b=Math.sin(.6934193)
// Keep the separate mapped wall along the loading court. Only the
// Symonds kerb and the first return onto the stair are replaced here.
export function edgerWall([kind,,,p]){
  return kind===6&&(
    p.length===4&&p[0]===6141&&p[1]===7054&&p[2]===5574&&p[3]===7728||
    p.length===10&&p[0]===5574&&p[1]===7728&&p[8]===5482&&p[9]===7680)
}
// The upper footpath runs beside the 38 m lane. Use pavement returns
// on the street side of the guard, not those on the window ledges.
const path=[[-58.1,39.435],[-53,39.41],[-42,39.628],[-27,40.037],[-14,40.481],
  [0,40.917],[12,41.214],[18,41.498],[24,41.9],[30,42.126]]
export function edgerPavement(v){
  let i=1
  while(i<path.length-1&&v>path[i][0])i++
  const [a,y]=path[i-1],[b,h]=path[i]
  return y+(h-y)*(v-a)/(b-a)
}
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
    const edge=Math.max(58-u,u-87.438,north-v,v+28.8)
    const floor=apron(base,38.03,edge,.28)
    const distance=Math.max(89.682-u,u-90.721,-54.921-v,v-29.602)
    return distance<2.126?apron(floor,edgerPavement(v),distance,.558):floor
  }
  if(u>28)return apron(base,42.648,Math.max(31.4-u,u-34.66,-v,v-4.22),.58)
  const west=Math.max(-35-u,u,10.36-v,v-26.3)
  const square=Math.max(-u,u-18.58,-v,v-29.42)
  const kitchen=Math.max(8-u,u-18.63,29.42-v,v-51.4)
  const edge=Math.min(west,square,kitchen)
  return apron(base,kitchen===edge?45.568:45.58,edge,west===edge?.492:.932)
}

// Match the outer end of the General Library door sill. The main
// lobby has its own floor. Blend into the court beyond the threshold.
export function libraryGrade(x,z,base){
  const dx=x-1714.9,dz=z+574
  const u=dx*a+dz*b,v=dz*a-dx*b
  const edge=Math.max(59.853-u,u-61.264,-17.812-v,v+11.962)
  return apron(base,41.516,edge,.414)
}
