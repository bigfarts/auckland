// NZTM survey for OSM pier 81050647. Its long axis begins at the
// split in the handrail in front of the Northcote function centre.
export const oneWa=81050647
export const wharfX=-221.68,wharfZ=-3345.61,wharfAngle=-2.338742
export const boards=2.61,rampStart=33.35,rampEnd=49.32
export const rampZ=u=>-.286-.01386*(u-rampStart)
export const rampY=u=>boards-1.187*Math.max(0,Math.min(1,(u-rampStart)/(rampEnd-rampStart)))
const c=Math.cos(wharfAngle),s=Math.sin(wharfAngle)
// The survey extends the outline beyond the first transverse joist.
// This short crossing meets the crossfall of the footpath behind the
// retaining cap. Preserve the outer sides of the measured pier.
export const apronStart=-1.074,apronEnd=0
export function apronY(u,v){
  const t=Math.min(1,Math.max(0,(apronEnd-u)/(apronEnd-apronStart)))
  return boards+t*(2.364-boards-v*(v<0?.078:.066))
}
export function onewaRing(ring){
  const corner=v=>[wharfX+c*apronStart+s*v,wharfZ-s*apronStart+c*v]
  return [...corner(1.814),...corner(-1.807),...ring.slice(6)]
}
export function landingLevel(x,z){
  const u=(x-wharfX)*c-(z-wharfZ)*s
  if(u<apronEnd)return apronY(u,(x-wharfX)*s+(z-wharfZ)*c)
  return rampY(u)
}
export function onewaBlocked(x,z){
  if(x< -259||x> -218||z< -3347||z> -3308)return false
  const u=(x-wharfX)*c-(z-wharfZ)*s,v=(x-wharfX)*s+(z-wharfZ)*c
  if(u>.352&&u<25.97)return Math.abs(v)>1.209&&Math.abs(v)<2.35
  if(u>=25.97&&u<32.88){
    if(u<26.42&&Math.abs(v)>1.22||u>32.29&&Math.abs(v+.286)>.736)return true
    return v< -3.21||v>4.62||Math.abs(u-29.21)<2.07&&(v< -2.91||v>4.38)
  }
  if(u>=32.88&&u<50.2)return u>49.08||Math.abs(v-rampZ(u))>.659
  return false
}
// The survey interpolates the top of the wall into the water. Recess
// just that narrow band under the sloping masonry, retaining the DEM
// approach grades behind it and the neighbouring intertidal shelf.
export function seawallBed(x,z,h){
  if(x< -230||x> -169||z< -3350||z> -3329)return h
  const edge=x< -218.45?-3347.4+(x+225.55)*5.45/7.1:-3341.95+(x+218.45)*1.95/48.35
  const d=z-edge
  if(d< -1.769)return h
  const side=Math.max(0,Math.min(1,(x+230)/3.7,(-169-x)/3))
  const cap=Math.max(-1.075,Math.min(2.395,-d*1.504-.092))
  return h+side*Math.min(0,cap-h)
}
