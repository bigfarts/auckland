// Hamilton Road, Herne Bay. OSM steps 7637900 give the pavement end.
// LINZ BA31_1000_3548 classes 1–3 show landings at about 4.7 and
// 2.88 m NZVD under the canopy. The turn to the beach and the upper
// approach between returns are estimated from the stair photograph.
const cx=-1131.89,cz=-1808.5,bottom=-1816.49
const w=.786,east=-1120.35,west=-1134.981
const lip=6.805,turn=2.988
const landing=4.817
const clamp=t=>t<0?0:t>1?1:t
export const beachStairs=[]
function side(ax,az,bx,bz,h,y,n,metal=false){
  const vertical=bx===ax
  const len=vertical?az-bz:ax-bx
  const at=(t,v=0)=>[ax+(bx-ax)*t+(vertical?v:0),az+(bz-az)*t+(vertical?0:v)]
  const floor=(t,steps=true)=>h+(y-h)*(steps&&n?Math.min(n,1+Math.floor(n*t))/n:t)
  beachStairs.push({ax,az,bx,bz,h,y,n,metal,vertical,len,at,floor})
}
function top(a,b,h,y,n){
  const z=x=>cz+(x-cx-w)/(east-cx-w)
  side(a,z(a),b,z(b),h,y,n)
}
top(east,-1123.42,9.831,9.564,0)
top(-1123.42,-1125.186,9.564,8.723,5)
top(-1125.186,-1126.346,8.723,8.723,0)
top(-1126.346,-1128.486,8.723,7.672,6)
top(-1128.486,-1129.197,7.672,7.672,0)
top(-1129.197,cx+w,7.672,lip,5)
side(cx,cz-w,cx,-1812.085,lip,landing,11)
side(cx,-1812.085,cx,-1813.175,landing,landing,0)
side(cx,-1813.175,cx,bottom+w,landing,turn,10)
side(cx-w,bottom,west,bottom,turn,1.717,7,true)

export const beachCorners=[[cx,cz,lip],[cx,bottom,turn]]
export const beachHalf=w
export function hamiltonSite(x,z,pad=0){
  return x> -1139-pad&&x< -1117+pad&&z> -1821-pad&&z< -1803+pad
}

function height(x,z,margin=0){
  for(const [u,v,y] of beachCorners){
    if(Math.abs(x-u)<=w+margin&&Math.abs(z-v)<=w+margin)return y
  }
  for(const s of beachStairs){
    const t=s.vertical?(s.az-z)/s.len:(s.ax-x)/s.len
    if(t*s.len< -margin||t*s.len>s.len+margin)continue
    const normal=s.vertical?x-s.ax:z-s.az-(s.bz-s.az)*t
    if(Math.abs(normal)<=w+margin)return s.floor(clamp(t))
  }
}

export function hamiltonFloor(x,z){
  return height(x,z,.002)
}
export function hamiltonMargin(x,z,r){
  return height(x,z,Math.min(2.86,r+.108))!==undefined
}

// Reserve the smooth terrain skin beneath the timber stringers. At
// both open ends ease the allowance away to meet the pavement and sand.
export function hamiltonGrade(x,z,raw){
  let distance=Infinity,h=raw
  for(const s of beachStairs){
    const t=clamp((s.vertical?s.az-z:s.ax-x)/s.len)
    const u=x-(s.ax+(s.bx-s.ax)*t),v=z-(s.az+(s.bz-s.az)*t)
    const d=Math.hypot(u,v)
    if(d>=distance)continue
    distance=d
    h=s.floor(t,false)
  }
  for(const [u,v,y] of beachCorners){
    const d=Math.hypot(x-u,z-v)
    if(d<distance){distance=d;h=y}
  }
  // The low flight meets a cross-slope. Cut farther into the high
  // shoulder than into the sand directly ahead of the last tread.
  const end=Math.min(east-x,x-west+.392*Math.min(1,Math.abs(z-bottom)))
  const weight=clamp((2.938-distance)/1.137)*clamp((end+.114)/.975)
  return raw+Math.min(0,h-.852-raw)*weight
}
