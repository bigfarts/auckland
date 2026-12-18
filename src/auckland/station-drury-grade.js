// Drury park and ride. Base line is the long southern kerb of area
// 34 in sheet 14_23. u runs along the kerb, v towards Waihoehoe Road.
export const druryLot={x:17504.2,z:27884.6,c:.966852974287098,s:.25533375435338}
const {x:X,z:Z,c,s}=druryLot
export function inLot(x,z){
  const a=x-X,b=z-Z
  return [a*c+b*s,a*s-b*c]
}
export function lotPoint(u,v){
  return [X+c*u+s*v,Z+s*u-c*v]
}
// This is the only vehicle link to all 350 bays. OSM records two
// lanes but the local archive gave it the 2.87 m service-lane default.
// Allow two cars past one another at the aperture on Te Maketuu Road.
// Widen on the southern shoulder, leaving the two north trees intact.
export const throat={v:48.64,half:2.71}
export function druryThroat(p){
  return p.length===4&&p[0]===17419&&p[1]===5549&&p[2]===17041&&p[3]===5439
}
export function druryThroatCut(){
  const [ax,az]=lotPoint(159.4,throat.v),[bx,bz]=lotPoint(139.72,throat.v)
  return {ax,az,bx,bz,half:throat.half}
}
const blend=t=>t<=0?0:t>=1?1:t*t*(3-2*t)

// The bus turnaround and car park were laid out across a paddock and
// former nursery after the height survey. Several recorded aisles cross
// 20–47% slopes in that surface. Reconstruct the finished grades from
// the surrounding measured terraces and the street tie-ins. The mask
// falls away before the existing railway and Waihoehoe Road to the north.
export function druryParkingGrade(x,z,y){
  if(x<17474||x>17699||z<27752||z>27980)return y
  const a=x-X,b=z-Z
  const u=c*a+s*b,v=s*a-c*b
  if(u<=-17||u>=174||v<=-51||v>=140.3)return y
  const east=blend((u-76)/38)
  const north=132.3+8*blend((u-2)/41)-40*east
  const setback=blend((56.323+.890788*u-.454419*v)/7.17)
  const fade=blend((u+17)/14)*blend((174-u)/18)*blend((v+51)/17)
    *blend((north-v)/(8+11*east))*setback
  if(!fade)return y
  // Broad shallow swale through the western parking rows. Keep a
  // continuous transverse fall across each aisle and crossing.
  const slab=10.302+.00604*u+.01765*v
  const crown=.367*blend((u-17)/48)-.329*blend(u/33)+.288*blend((u-87)/52)
  const swale=.418*blend((u+7)/38)*(1-blend((u-25)/47))*(1-blend(v/59))
  let target=slab+crown-swale+blend((u-105)/57)*(2.121-.01431*v)
  const loop=12.527+.0285*(v-90)-.024*u
  target+=(loop-target)*blend((v-58)/44)*(1-blend((u-25)/62))
  const entry=10.394-.0115*u+.0179*v
  target+=(entry-target)*(1-blend((u+4)/24))*(1-blend((v-42)/44))
  return y+(target-y)*fade
}
