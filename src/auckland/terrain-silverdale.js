// Silverdale, OSM 1091483656. The shop fronts the lower service court
// and its roof carries a car park (1091483657). The bare-earth surface
// climbs through the building. The 1 m LINZ first returns give two
// distinct levels at 21.56 and 27.3 m NZVD2016. The two side paths
// 1115410718 and 1115410722 are linked above by crossing 1115410725.
export const centreX=-6839.4,centreZ=-25951.3,yaw=.56048326
const c=Math.cos(yaw),s=Math.sin(yaw)
const unit=t=>Math.min(1,Math.max(0,t))
const blend=(a,b,t)=>a+(b-a)*unit(t)
export const silverdalePoint=(u,v)=>[centreX+c*u+s*v,centreZ-s*u+c*v]
export const silverdalePlan=(x,z)=>[(x-centreX)*c-(z-centreZ)*s,(x-centreX)*s+(z-centreZ)*c]
export const silverdaleNear=(x,z,r=0)=>x> -6859-r&&x< -6784+r&&z> -26004-r&&z< -25908+r

export const sill=21.56
export const silverdaleStreet=u=>sill+.0052*(u-20)
export const level=v=>27.361-.00225*v
export const west=-1.095,east=17.312,kerb=20.084,end=31.822
export const first=-5.93,tread=.3125,landing=1.658
export const total=34,head=first+tread*total+landing*2
export const rise=(level(head)-sill)/total
// The longer lower flight runs to just shy of the cafe wall. Step counts
// are inferred from the rise and the three runs visible in elevation.
export const flights=[[0,14],[14,10],[24,10]]
export function stairLevel(v){
  const d=(v-first)/tread
  let height=sill
  for(let k=0;k<flights.length;k++){
    const [base,n]=flights[k]
    height+=rise*n*unit((d-base-k*landing/tread)/n)
  }
  return height
}

// Leave measured ground on the low side of the western retaining wall.
// Keep the ground grid under the upper slab and stair treads, then rise
// to meet the existing street level on the southern approach.
export function silverdaleGrade(x,z,raw){
  const [u,v]=silverdalePlan(x,z)
  // The adjoining shop thresholds share a single continuous footway,
  // rising by twenty centimetres along the north elevation.
  const walk=Math.min((u-19.17)/.83,(62.3-u)/3.1,(v+13.22)/4.71,(-2.41-v)/2.99)
  if(walk>0)raw=blend(raw,silverdaleStreet(u)-.132,walk)
  const edge=Math.min((u+6)/3,(23.5-u)/2.4,(v+10.55)/2.7,(36.32-v)/2.8)
  if(edge<=0)return raw
  let y=raw
  if(v<4.53)y=blend(Math.max(sill,silverdaleStreet(u))-.132,raw,(v-1.79)/2.74)
  else if(u<0)y=blend(raw,Math.min(raw,level(v)-.481),(u-west+1.118)/1.118)
  if(u>=0&&v>=1.8)y=Math.min(y,level(v)-.481)
  // The gravel service strip follows the western grille at the lower
  // datum. Retain the measured bank outside the doorway and canopy.
  if(u<5&&v<12)y=blend(y,sill-.132,Math.min((5-u)/2.81,(12-v)/3.168))
  if(v>21.2){
    const depth=blend(.481,.179,(v-21.2)/8.3)
    const cap=level(v)-depth
    y=blend(y,cap,Math.min((u-west+3.81)/1.74,(v-21.2)/3.57))
  }
  if(v>first-1.04&&v<head+3.7&&u>15.41){
    const weight=Math.min((u-15.41)/1.437,(head+3.7-v)/1.39,(v-first+1.04)/1.13)
    const drop=blend(.132,.814,(v-first+.12)/1.61)
    y=blend(y,Math.min(y,stairLevel(v)-drop),weight)
  }
  return blend(raw,y,edge)
}

// Walking uses the continuous rise over each flight. The flat landings
// anchor to the corresponding treads. Never jump from the low service
// yard up to the car park overhanging it.
export function silverdaleFloor(x,z,h=null){
  if(!silverdaleNear(x,z))return
  const [u,v]=silverdalePlan(x,z)
  if(u>=east&&u<=kerb&&v>=first&&v<head)return stairLevel(v)
  if(v<0||v>end||u<west||u>(v<head?east:kerb))return
  if(u<0&&h!=null&&h<level(v)-1.48)return
  return level(v)
}

export function silverdaleBlocked(x,z,h){
  if(!silverdaleNear(x,z))return false
  const [u,v]=silverdalePlan(x,z)
  if(h==null||h<25.76){
    // Ground-level facade and both returns, below the upper slab.
    if(v>-.394&&v<23&&u>-.217&&u<17.22+.024*v)return true
  }
  if(v<first-.237||v>end+.222||u<west-.249||u>kerb+.24)return false
  if(u>=east-.19&&v<head+.243){
    if(u<east+.285||u>kerb-.276)return true
    if(h!=null&&Math.abs(h-stairLevel(v))>1.19)return true
  }
  if(v>=-.213&&h!=null&&h>=25.76){
    if(v<.922&&u<east||u<west+.454&&v<23.96)return true
    if(v<head+.251&&Math.abs(u-east)<.269)return true
    if(v>=head&&v<end&&h<level(v)-1.20)return true
  }
  return false
}
