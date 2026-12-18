// Older sail terminal. At the two L-shaped pontoons the short leg is
// the low end of the passenger ramp. The other ramp runs in the reverse
// direction. Keep all three grades longitudinal and independent of the
// fixed concrete aprons underneath their canopies.
function run(id,x,z,u,v,half,heel,back,reverse=false){
  const length=Math.hypot(x-u,z-v),c=(z-v)/length,s=(u-x)/length
  const angle=Math.atan2(s,c)
  const point=(a,d,y)=>[x+c*a+s*d,y,z+s*a-c*d]
  const local=(a,b)=>[(a-x)*c+(b-z)*s,(a-x)*s-(b-z)*c]
  const low=1.515,high=reverse?3.113:id===903724969?3.149:3.122
  const level=d=>{
    const t=Math.max(0,Math.min(1,d/length))
    return low+(high-low)*(reverse?1-t:t)
  }
  return {id,x,z,length,angle,half,heel,back,reverse,high,low,level,point,local}
}
export const westRun=run(903724969,1507.55,-1541.94,1502.506,-1561.717,1.732,3.103,2.853)
export const eastRun=run(903724978,1560.62,-1505.746,1558.96,-1525.99,1.53,2.088,2.511)
export const centreRun=run(1198261411,1572.683,-1529.531,1571.828,-1545.236,2.027,2.932,3.78,true)
export const passengers=[westRun,eastRun,centreRun]
export const northRun=run(0,1579.72,-1572.582,1578.99,-1603.058,2.598,0,0)
export const northDatum=3.171,northGate=17.786,northOpening=1.105
export const outerRun=run(0,1507.92,-1575.24,1507.6,-1585.24,1.462,0,0)
export const outerDatum=3.134
export const pontoonRun=id=>passengers.find(r=>r.id===id)
export function innerLevel(x,z){
  if(x>=1575&&x<1585&&z< -1571&&z> -1609){
    const [u,d]=northRun.local(x,z)
    if(d>=0&&d<=northRun.length&&Math.abs(u)<=northRun.half)return northDatum
  }
  if(x>1505&&x<1514&&z> -1583&&z< -1569){
    const [u,d]=outerRun.local(x,z)
    if(d>=-5.21&&d<=5.77&&u>=-outerRun.half&&u<=(d>2.937?4.493:outerRun.half))return outerDatum
  }
  for(const run of passengers){
    if(Math.abs(x-run.x)>12||Math.abs(z-run.z)>26)continue
    const [u,d]=run.local(x,z)
    const {length,half,reverse,level,high,low}=run
    const t=reverse?length-d:d
    if(t< -run.heel||t>length+run.back)continue
    if(t<0&&u>=-half-.48&&u<=half)return low
    if(t>=0&&t<=length&&Math.abs(u)<=half)return level(d)
    if(t>=length&&u>=-(reverse?4.1:half+.147)&&u<4.981)return high
  }
}
export function innerBlocked(x,z){
  if(x<1493||x>1591||z< -1607||z> -1499)return false
  if(z< -1572&&x>=1575){
    const [u,d]=northRun.local(x,z)
    if(d>-.04&&d<northRun.length+.16&&
      (Math.abs(u+northRun.half)<.264&&Math.abs(d-northGate)>northOpening-.226||Math.abs(u+.19)<.23&&d>1.128&&d<northRun.length-1.12))return true
  }
  if(x>1505&&x<1514&&z> -1583&&z< -1569){
    const [u,d]=outerRun.local(x,z)
    if(d> -5.32&&d<6.006&&u> -1.682&&u<4.546){
      if(u< -1.129||d>5.502||u>1.133&&u<1.663&&d<3.247)return true
    }
  }
  for(const run of passengers){
    if(Math.abs(x-run.x)>9||Math.abs(z-run.z)>26)continue
    const [u,d]=run.local(x,z)
    const {length,half,reverse,heel,back}=run,t=reverse?length-d:d
    if(t< -heel-.252||t>length+back+.22)continue
    if(reverse&&Math.abs(u)<.226&&t>.172&&t<length-.141)return true
    if(t>-.234&&t<length+.239&&Math.abs(Math.abs(u)-half+.051)<.258)return true
    if(t<-.231&&t> -heel-.217&&Math.abs(u-half+.051)<.246)return true
    if(!reverse){
      if(Math.abs(t+heel)<.237&&u>-half-.682&&u<half+.203)return true
      if(t>=length-.236&&Math.abs(u+half+.104)<.251)return true
    }
  }
  return false
}
