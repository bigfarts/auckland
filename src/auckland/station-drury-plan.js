// Drury station was built on new fill after the regional height survey.
// Local x runs left to right across each fare line from the street,
// z outward from the platform. Platform and approach heights are NZVD.
export const druryGreat=[4.724,23.577,9.106,1,.061,3]
export const druryPark=[-43.345,-30.784,10.872,-1,-.037,4]
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
export function gateArea(row,u,v){
  const [x,z,,side,yaw]=row
  const c=side*Math.cos(yaw),k=side*Math.sin(yaw)
  return [(u-x)*c-(v-z)*k,(u-x)*k+(v-z)*c]
}
export function gatePosition(row,x,z){
  const [u,v,,side,yaw]=row
  const c=side*Math.cos(yaw),k=side*Math.sin(yaw)
  return [u+c*x+k*z,v-k*x+c*z]
}
const [cx,cz,,,yaw]=druryPark
const co=-Math.cos(yaw),si=-Math.sin(yaw)

// The old paddock drops 2.4 m between the park and ride threshold
// and the bus lane, just seven metres away. Reconstruct the platform
// shoulder as far as the Flanagan loop, matching its approach roads
// and tying back to the measured heights outside the interchange.
export function druryFill(u,v,height){
  const x=(u-cx)*co-(v-cz)*si,z=(u-cx)*si+(v-cz)*co
  if(x< -104||x>81||z< -17||z>94)return height
  const fade=smooth((x+104)/23)*smooth((81-x)/29)*smooth((z+17)/10)*smooth((94-z)/34)
  if(!fade)return height
  const run=Math.max(0,z-10)
  const base=10.561-.0197*run
  const left=3.779*smooth((-12-x)/87)
  const right=.0179*Math.max(0,x-32)
  const crown=base-left+right
  // Ease the station end of the marked path across the bus loop up
  // to the concrete vestibule. Stop outside the eastern kerb return.
  const landing=.075*smooth((x-12.12)/2.04)*smooth((19.11-x)/2.27)
    *smooth((z-1.88)/2.14)*smooth((10.87-z)/3.32)
  return height+(crown+landing-height)*fade
}

// Fare reader centres and services. Each group shares the renderer's
// local metre frame. The clear aisle is wider at the yellow reader.
export const southReaders=[.529,1.679,2.477,3.274]
export const parkReaders=[-1.299,-.433,.433,1.299,2.557]
export const southPosts=[-4.106,-2.241,-.111,1.716,3.512]
export const parkPosts=[-4.413,-2.634,-.855,.924,2.703,4.482]
const south=[
  [-3.62,-1.424,-1.849,.128],  // booth
  [-4.722,-3.841,-.107,1.816], // ticket machines on the return
  [-5.086,-4.974,1.747,3.613], // information case
  [-3.99,-3.381,-2.682,-.224],
  [3.436,3.517,-3.377,.456],
  [-1.152,-1.057,-.507,-.389],
  [3.901,4.131,2.418,2.647],
  [-.686,-.562,-7.817,-7.671],
  [2.676,2.800,-7.741,-7.595]
]
const park=[
  [3.487,5.694,-1.676,.329],
  [-3.773,-1.888,-.108,.818],
  [-1.857,-1.622,.342,.659],
  [-4.182,-1.439,-.944,-.867],
  [-4.216,-4.135,-.976,.866],
  [-2.281,-2.201,-4.759,-.893],
  [2.771,3.654,.302,.417],
  [2.613,2.707,-4.718,-.524],
  [-1.382,-1.302,1.721,1.804]
]

export function druryBarrier(u,v,h){
  const west=v>0
  if(west?u< -2||u>12||v<15||v>31:u< -51||u> -35||v< -39||v> -23)return false
  const site=west?druryGreat:druryPark
  if(h!=null&&Math.abs(h-site[2])>2.73)return false
  const [x,z]=gateArea(site,u,v)
  if(Math.abs(z)<1.106)for(const at of west?southReaders:parkReaders)if(Math.abs(x-at)<.293)return true
  if(Math.abs(z-(west?4.987:4.673))<.271)for(const at of west?southPosts:parkPosts)if(Math.abs(x-at)<.271)return true
  const upright=west?3.587:4.622
  if(Math.abs(Math.abs(z)-1.787)<.301&&(Math.abs(Math.abs(x)-upright)<.301||
    west&&z>0&&Math.abs(x-.073)<.301))return true
  for(const [l,r,a,b] of west?south:park)if(x>l-.186&&x<r+.186&&z>a-.186&&z<b+.186)return true
  return false
}
