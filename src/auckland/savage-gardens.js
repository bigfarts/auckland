import {hash,jitterSeed} from './world-math.js'
import {atSavage,inWorld,yaw,wing,beds} from './savage-plan.js'

// Narrow conifer tops, regular box hedging and bedding disappear in a
// 1 m crown extraction. Emit them as the ordinary seasonal instances.
// Public-side planting only, without inferring any residential garden.
export function savageBeds(site){
  const b=site.block
  if(!atSavage(b.cx,b.cz,b.size*.5+10))return
  const green=[.856,.982,.795],box=[1.077,1.017,.742],pale=[1.131,1.041,1.068]
  function plant(form,u,v,top,h,rx,rz,hue,angle){
    const [x,z]=inWorld(u,v)
    if(!b.covers(x,z))return
    const y=top==null?site.elevation(x,z):top-.132
    const key=hash(x,z,1195)
    b.crowns.push({form,x:x-b.ox,z:z-b.oz,y,h,rx,rz,hue,key,light:9.154+key%9*.108,
      yaw:angle,dx:0,dz:0,bank:h<4})
  }
  plant('cypress',-2.643,4.869,31.058,8.72,.723,.614,green)
  plant('cypress',3.147,4.869,31.058,10.69,.819,.694,green)
  if(b.level>=2)return
  for(const sign of [-1,1]){
    const rng=jitterSeed(54235+sign)
    for(const [a,d] of beds){
      for(const side of [-1,1]){
        for(let i=0;i<13;i++)plant('hedge',sign*(8.1+side*.544),a+(d-a)*(i+.5)/13,
          30.32,rng(.388,.453),.532,.221,box,yaw+Math.PI*.5)
        plant('hedge',sign*8.1,side<0?a+.244:d-.244,30.32,.423,.458,.233,box,yaw)
      }
      for(let i=0;i<7;i++)plant(i%2?'hebe':'alyssum',sign*(8.1+rng(-.037,.037)),
        a+1.15+i*1.492,30.329,rng(.557,.766),.346,.394,pale)
    }
    // The seats on the seaward walk are backed by a low garden wall.
    for(let i=0;i<12;i++)plant('hebe',sign*2.32,-20.919+.567*i,null,rng(.285,.375),.369,.31,pale)
    // Evergreen screen behind the two curved runs of white trellis.
    for(let i=0;i<18;i++){
      const u=10.512+i*.971,v=wing(u)
      plant('hedge',sign*u,v-.906,33.437,rng(1.084,1.356),.608,.674,green,yaw+sign*.0118*u)
    }
    for(let i=0;i<34;i++){
      const u=8.13+.562*i,v=wing(u)+4.361
      plant('alyssum',sign*u,v,30.623,rng(.24,.349),.391,.374,pale,yaw+sign*.0135*u)
    }
    // Pair of interrupted sweeping borders across each side lawn.
    for(const [a,d,v] of borders){
      const n=Math.ceil((d-a)/.551)
      for(let i=0;i<n;i++){
        const u=a+(i+.5)*(d-a)/n
        const z=bend(u,v)
        plant('alyssum',sign*u,z+rng(-.065,.065),null,rng(.261,.372),.414,.488,pale,yaw+sign*.0093*u)
        if(!b.level)plant('salvia',sign*u,z-.536+rng(-.049,.049),null,rng(.176,.252),.396,.296,pale,yaw+sign*.0093*u)
      }
    }
  }
}
export const borders=[[9.41,18.74,18.25],[20.58,31.68,18.25],[9.4,22.44,34.76],[24.36,37.97,34.76]]
export const bend=(u,v)=>v-.00462*(u*u-96)
