// Door and wall measurements relative to the Old Arts street axis.
// +x is right when facing the entrance, +d points toward Princes St.
// The two southern houses turn with their own narrower parcels.
const front=Math.PI*.5

function site(id,u,v,drift,floor,step,entry,door,w,gallery,rise,count,run,walk){
  const angle=drift-front
  return {id,u,v,angle,c:Math.cos(angle),s:Math.sin(angle),
    floor,step,entry,door,w,gallery,rise,count,run,walk}
}
export const houses=[
  site(3973006,-47.879,-123.869,.0068,45.862,.032,0,-2.134,1.799,6.501,.159,2,.363,7.451),
  site(3973008,-50.251,-101.374,.0027,47.038,.188,0,-1.473,1.843,1.237,.161,4,.331,4.327),
  site(3973012,-54.118,-61.079,-.0582,48.342,.169,.113,-1.798,1.856,1.581,.114,2,.351,4.514),
  site(3973014,-53.343,-35.147,-.0327,49.005,.094,0,-2.629,1.664,6.403,.128,3,.358,4.642),
  site(3973016,-49.407,-.699,-.0563,49.511,.147,0,-2.706,2.428,1.768,.158,8,.323,4.972)
]
