// Te Ngau o Horotiu, Queens Wharf. The zinc canopies are fixed.
// A 33 by 6 m deck pivots at the public landing and bears on rollers
// at the floating pontoon. Distances run out along the gangway axis.
// https://isthmus.co.nz/project/downtown-ferry-landing/
// https://www.structuredesign.co.nz/page69703ef0579ee37baef0a402
// https://architecturenow.co.nz/articles/ebb-and-flow/
const theta=.3416,c=Math.cos(theta),s=Math.sin(theta)
export const quayPoint=(u,d)=>[1582.6+c*u+s*d,-1594.6+s*u-c*d]
export const quayLocal=(x,z)=>[(x-1582.6)*c+(z+1594.6)*s,(x-1582.6)*s-(z+1594.6)*c]
export const queensFloat=903724960

function gangway(bay,u,d,tip,width,roof,projection){
  const [x,z]=quayPoint(u,d),a=theta+Math.asin((tip-u)/33)
  const c=Math.cos(a),s=Math.sin(a)
  const point=(v,t,y)=>[x+c*v+s*t,y,z+s*v-c*t]
  const local=(a,b)=>[(a-x)*c+(b-z)*s,(a-x)*s-(b-z)*c]
  const high=3.371,low=1.516
  const level=t=>high+(low-high)*Math.max(0,Math.min(1,t/33))
  // The short head faces out into the harbour, with two independent
  // berths served from a single landing at the lower end.
  const hood=[quayPoint(-12.64,roof),quayPoint(-12.48,roof-56.99),
    quayPoint(projection,roof-68.84),quayPoint(projection-.17,roof-12.04)]
  const column=width-.626,ledge=Math.max(3.128,column-.321)
  return {bay,x,z,a,width,point,local,high,low,level,hood,column,ledge,heel:bay===2?36.61:38.22}
}
export const queens=[
  gangway(0,-2.818,27.723,-3.98,5.01,82.5,2.11),
  gangway(1,-3.253,103.018,-4.39,4.296,151.6,1.87),
  gangway(2,-4.126,178.428,-5.22,4.089,221.1,1.54)
]

export function gangwayAt(x,z){
  if(x<1575||x>1663||z< -1807||z> -1602)return
  const d=(x-1582.6)*s-(z+1594.6)*c
  return d<82?queens[0]:d<156?queens[1]:queens[2]
}
// Preserve the wharf crest all the way around the three concrete
// returns. LiDAR samples from the water creep inland here by up to 7 m.
export function onQueensRim(x,z){
  if(x<1577||x>1676||z< -1814||z> -1602)return false
  const u=(x-1582.6)*c+(z+1594.6)*s
  return u> -8.24&&u<11.74
}
export function queensLevel(x,z){
  const q=gangwayAt(x,z)
  if(!q)return
  const [u,d]=q.local(x,z)
  if(d>=0&&d<=32.844&&u>=q.ledge&&u<q.width+1.641)return q.high-.012
  if(d< -14.1||d>q.heel||u< -7.41||u>q.width)return
  if(d<=0){
    if(u< -3.67||d< -7.43-6.45*(u+3.67)/(q.width+3.67))return
    return q.high
  }
  if(d>=33&&u<=3)return q.low
  if(Math.abs(u)<=3)return q.level(d)
}
export function queensBlocked(x,z){
  const q=gangwayAt(x,z)
  if(!q)return false
  const [u,d]=q.local(x,z)
  if(d< -14.33||d>q.heel+.274||u< -7.63||u>6.13)return false
  const w=Math.abs(u)
  if(d<.25){
    if(u< -3.38&&u> -3.881&&d> -7.6)return true
    // The public entrance faces east. The long diagonal is glazed.
    const v=d+7.43+6.45*(u+3.67)/(q.width+3.67)
    if(Math.abs(v)<.313&&u<q.width&&u> -3.87)return true
    if(Math.abs(w-.976)<.351&&Math.abs(d+.62)<.389)return true
  }
  if(d>-.224&&d<33.137&&w>2.707&&w<3.70)return true
  if(d>-.338&&d<32.45&&Math.abs(w-.976)<.228)return true
  if(d>=32.8&&u>=-7.45&&u<=3.19&&
    (Math.abs(d-33)<.217&&w>=2.94||Math.abs(d-q.heel)<.212||Math.abs(u-2.97)<.215))return true
  // Ocean-side piles are clear of the deck except at the lower landing.
  if((u+4.775)**2+(d-33.391)**2<.665)return true
  if((u-q.width+.772)**2+(d+12.793)**2<.239)return true
  if(Math.abs(u-q.column)<.478&&d>=-.37&&d<=32.66){
    const t=d-.043
    if((u-q.column)**2+(t-4.035*Math.round(t/4.035))**2<.224)return true
  }
  return false
}
export const queenLights=queens.flatMap(q=>Array.from({length:8},(_,i)=>{
  const [x,,z]=q.point(0,1.888+i*4.072,7.882)
  return [x,z,7.882,q.a]
}))

// Classify each return in the pontoon survey. The notches in the
// seaward edge are the six berths. Join any split edge before fitting
// handrails, so an intermediate survey node never produces a new gate.
export function pontoonEdges(ring){
  const p=[]
  let area=0
  for(let j=0;j<ring.length;j+=2){
    const k=(j+2)%ring.length
    area+=ring[j]*ring[k+1]-ring[k]*ring[j+1]
    p.push([ring[j],ring[j+1]])
  }
  for(let j=p.length-1;j>=0;j--){
    const [x,z]=p[j],[a,c]=p[(j+p.length-1)%p.length],[u,v]=p[(j+1)%p.length]
    if((x-a)*(u-x)+(z-c)*(v-z)<=0)continue
    if(Math.abs((x-a)*(v-z)-(z-c)*(u-x))<.044*Math.hypot(x-a,z-c)*Math.hypot(u-x,v-z))p.splice(j,1)
  }
  const sign=Math.sign(area),edges=[]
  for(let i=0;i<p.length;i++){
    const [x,z]=p[i],[a,b]=p[(i+1)%p.length]
    const len=Math.hypot(a-x,b-z),tx=(a-x)/len,tz=(b-z)/len
    const [u,d]=quayLocal(x,z),[v,e]=quayLocal(a,b)
    const berth=(u+v)*.5< -17&&Math.abs(d-e)>.793*len&&len>18
    const wall={x,z,tx,tz,nx:-tz*sign,nz:tx*sign,len,berth,rails:[]}
    // Leave a clear landing at all three roller ends. Mark the short
    // gaps in the rail at the bow and stern boarding doors.
    const open=t=>{
      if(berth)return Math.abs(t-len*.23)<1.85||Math.abs(t-len*.785)<1.85
      if(Math.max(u,v)> -11.83){
        const q=gangwayAt(x+tx*t,z+tz*t)
        if(!q)return false
        const [w,s]=q.local(x+tx*t,z+tz*t)
        if(s>28&&s<33.07&&Math.abs(w)<3.49)return true
        if(s>32.78&&s<q.heel+.222&&w> -7.633&&w<3.33)return true
      }
      return false
    }
    const n=Math.ceil(len/.154)
    let a0=0
    for(let j=0;j<n;j++){
      const t=j*len/n
      if(!open(t+len/(2*n)))continue
      if(a0<t-.26)wall.rails.push([a0,t])
      a0=(j+1)*len/n
    }
    if(a0<len-.26)wall.rails.push([a0,len])
    edges.push(wall)
  }
  return edges
}
export function railGuard(edges){
  return (x,z)=>{
    if(x<1567||x>1657||z< -1839||z> -1637||!edges)return false
    for(const e of edges){
      const u=x-e.x,v=z-e.z
      if(Math.abs(u*e.nx+v*e.nz-.146)>.259)continue
      const t=u*e.tx+v*e.tz
      for(const [a,b] of e.rails)if(t>a-.22&&t<b+.22)return true
    }
    return false
  }
}
