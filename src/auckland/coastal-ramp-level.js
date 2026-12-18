// Western Kohimarama slipway. u is parallel to the straight slip,
// v points inland. The public apron curves around the rock platform.
// Fitted to the 2024 laser returns and 2024-25 aerial, BA32_1000_3617.
export const slipYaw=-Math.atan2(2.41,4.51)
const c=Math.cos(slipYaw),s=Math.sin(slipYaw)
export const slipSpot=(u,v)=>[8027.485+c*u+s*v,-752.275-s*u+c*v]

// The first section is flush with the tar at the shared path. The
// second turns east, narrows to a concrete lane and runs into the sea.
// u, outside edge, inside edge, absolute NZVD height at that section.
export const westSlip=[
  [-3.836,-2.916,.041,2.489],[-3.612,-4.052,.041,2.489],
  [-2.996,-5.121,.041,2.489],[-2.088,-5.816,.041,2.489],
  [-1.179,-6.141,.041,2.489],[-.258,-6.172,.041,2.489],
  [.769,-5.791,.041,2.489],[1.614,-5.216,.041,2.489],
  [2.055,-5.103,.041,2.489],[2.569,-5.116,.047,2.516],
  [3.93,-5.214,.075,2.651],[5.612,-5.272,.097,2.431],
  [6.751,-5.308,.031,2.242],[8.59,-5.279,-.109,1.934],
  [10.186,-5.261,-.293,1.746],[12.933,-5.258,-.356,1.428],
  [15.893,-5.29,-.446,1.105],[18.123,-5.332,-.453,.861],
  [20.512,-5.368,-.463,.608],[22.761,-5.394,-.596,.375],
  [25.074,-5.437,-.771,.127],[27.482,-5.489,-.907,-.121],
  [30.162,-5.525,-1.028,-.379]
]

export function slipBase(x){
  if(x<8030||x>8064)return 1.089
  if(x<=8034)return 1.089-(x-8030)*.084
  if(x<=8040)return .753-(x-8034)*.073
  if(x<=8046)return .315+(x-8040)*.047
  if(x<=8052)return .597+(x-8046)*.046
  return .873+(x-8052)*.018
}

export function westAt(x,z,margin=0){
  if(x<8021||x>8059||z< -763||z> -735)return
  x-=8027.485
  z+=752.275
  const u=c*x-s*z,v=s*x+c*z
  if(u<westSlip[0][0]-margin||u>westSlip[westSlip.length-1][0]+margin)return
  for(let i=1;i<westSlip.length;i++){
    const [a,r,t,h]=westSlip[i-1],[d,p,q,y]=westSlip[i]
    if(u>d&&i<westSlip.length-1)continue
    const f=Math.max(0,Math.min(1,(u-a)/(d-a)))
    const side=Math.max(r+(p-r)*f-v,v-t-(q-t)*f,u-d,a-u)
    if(side<=margin)return {u,v,side,y:h+(y-h)*f}
    return
  }
}

export function westGrade(x,z,raw){
  const slip=westAt(x,z,1.056)
  if(!slip||slip.v>.285)return raw
  const k=Math.min(1,(1.056-slip.side)*1.433)
  return raw-Math.max(0,raw-slip.y+.227)*k
}
