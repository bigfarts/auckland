// Princes Street. The traffic survey measures through lanes, omitting
// the deep angled parking on either side of the ClockTower. The profiles
// are measured from LINZ Auckland 2024 LiDAR tile BA32_1000_3604, with
// crosswalk and hatch positions checked against the 2024–25 orthophoto.
// Coordinates relative to the Old Arts entrance. +v towards Alfred St.
export const clockFrame=[1743.1,-683.85,.36765]
const [x0,z0,a]=clockFrame
const c=Math.cos(a),s=Math.sin(a)
export const clockPoint=(u,v)=>[x0+c*u-s*v,z0+s*u+c*v]
export const clockLocal=(x,z)=>[(x-x0)*c+(z-z0)*s,(z-z0)*c-(x-x0)*s]
export const princeLane=id=>id===874479618||id===53197184
export const nearPrinces=(x,z,r=0)=>x>1642-r&&x<1778+r&&z> -822-r&&z< -553+r
export const princeCentre=v=>-24.31-.0072*v

// Station along the street and offset from the centreline to kerb face.
// The two ramps step into the parking rows on either side of the zebra.
const east=[[-115,5.14],[-112,6.06],[-105,10.12],[-80,10.125],[-29,10.107],
  [-12,10.18],[-4.54,10.18],[.054,9.13],[4.32,9.11],[4.784,9.035],
  [5.165,8.79],[9.04,5.392],[9.379,5.221],[9.724,5.14],
  [14.229,5.14],[14.592,5.226],[14.892,5.52],[15.963,7.521],
  [16.383,7.943],[17.121,8.337],[20.312,10.279],[20.671,10.347],
  [48,10.375],[72,10.475],[100,10.421],[113,10.434],
  [115,10.113],[123.24,6.716],[124.25,6.446],[127.36,6.366],[132.71,4.65]]
const west=[[-114,5.14],[-108,8.85],[-105,10.39],[-73,10.375],[-45,10.178],
  [-5,10.137],[4.71,10.126],[6.162,10.024],[6.548,9.862],
  [8.713,5.764],[8.923,5.464],[9.216,5.229],[9.64,5.14],
  [14.245,5.14],[14.59,5.202],[14.884,5.446],[15.151,5.812],
  [17.623,10.117],[18.1,10.322],[18.593,10.334],[28.449,10.263],
  [34.11,10.073],[59,9.91],[97,9.937],[125.211,9.855],[128.21,9.784],
  [130.45,8.212],[136.66,4.65]]

export const princeWidth=(side,v)=>{
  const line=side===1?east:west
  for(let i=1;i<line.length;i++){
    const [start,l]=line[i-1],[end,h]=line[i]
    if(v>=start&&v<=end)return l+(h-l)*(v-start)/(end-start)
  }
  return 0
}
export function princesParking(x,z,margin=.42){
  if(!nearPrinces(x,z,margin))return false
  const [u,v]=clockLocal(x,z)
  const du=u-princeCentre(v)
  const width=princeWidth(du<0?-1:1,v)
  return width>0&&Math.abs(du)<width+margin
}

const bed=(side,...pairs)=>pairs.map(([v,d])=>clockPoint(princeCentre(v)+d*side,v))
export const princesBeds=[
  bed(1,[5.88,8.98],[9.168,6.14],[9.274,6.38],[9.286,9.181],[6.043,9.251]),
  bed(1,[14.647,6.266],[14.602,9.483],[19.028,9.725],[16.039,8.358]),
  bed(-1,[6.844,10.173],[9.126,6.058],[9.272,6.143],[9.174,10.192]),
  bed(-1,[14.676,6.177],[14.566,10.114],[16.923,10.034])
]

// Replace only the measured interval of each long kerb. Find both ends
// in the actual ring, preserving the collar and the intersection fillets.
// Failure to match a future sheet revision leaves that sheet untouched.
function reshape(r,side,line){
  const [start]=line[0],[end]=line.at(-1)
  const rows=[]
  for(let i=0;i<r.length;i+=2){
    const [u,v]=clockLocal(1200+r[i]*.02,-1200+r[i+1]*.02)
    rows.push([u,v])
  }
  function at(v){
    for(let i=1;i<rows.length;i++){
      const [u0,z0]=rows[i-1],[u1,z1]=rows[i]
      if(Math.min(z0,z1)>v||Math.max(z0,z1)<v||Math.abs(z1-z0)<1)continue
      const u=u0+(u1-u0)*(v-z0)/(z1-z0)
      if(Math.abs(u-princeCentre(v)-side*5.1)<.78)return i
    }
  }
  // A ring can begin midway through this road. Rotate a closed ring to
  // an outside vertex so its closing edge cannot straddle the aperture.
  const rotate=(arr,n)=>arr.slice(n,-2).concat(arr.slice(0,n+2))
  const split=rows.findIndex(([u,v])=>v<start-1||v>end+1||u< -58||u>4)
  if(split<0)return
  if(split>0)return reshape(rotate(r,split*2),side,line)
  const i=at(start),j=at(end)
  if(i==null||j==null)return
  const a=Math.min(i,j),b=Math.max(i,j)
  for(let t=a;t<b;t++)if(Math.abs(rows[t][0]-princeCentre(rows[t][1])-side*5.1)>1.41)return
  const points=[]
  for(const [v,d] of i<=j?line:[...line].reverse()){
    const [x,z]=clockPoint(princeCentre(v)+side*d,v)
    points.push(Math.round((x-1200)*50),Math.round((z+1200)*50))
  }
  return r.slice(0,a*2).concat(points,r.slice(b*2))
}
export function campusKerbs(sheet){
  const sides=[]
  for(const rings of sheet.c)for(const [k,r] of rings.entries()){
    if(r.length<10)continue
    let close=false
    for(let i=0;i<r.length;i+=2){
      if(r[i]>20300&&r[i]<28900&&r[i+1]>16900&&r[i+1]<35000){close=true;break}
    }
    if(!close)continue
    for(const side of [1,-1]){
      const change=reshape(r,side,side>0?east:west)
      if(change)sides.push({rings,k,change})
    }
  }
  if(sides.length!==2)return
  for(const {rings,k,change} of sides)rings[k]=change
  for(const p of sheet.p){
    if(p[0]!==2)continue
    const [u,v]=clockLocal(1200+p[1]*.1,-1200+p[2]*.1)
    if(Math.abs(u+24.4)<1.72&&Math.abs(v-11.7)<1.64)p[4]='zebra'
  }
}
// The survey does not label individual parked cars. Reconstruct only
// the marked rows, omitting signed mobility bays, the loading lane,
// crossing approaches and both of the entrances into Albert Park.
export const princeRows=[
  [1,-101.34,27,3.061],[1,-18.69,2,3.071],
  [1,22.084,8,3.074],[1,49.651,19,3.095],
  [-1,-101.718,33,3.045],[-1,33.276,15,3.047],
  [-1,89.512,12,3.076]
]
const inward=.546
export function* princesStalls(){
  for(const [side,origin,n,step] of princeRows){
    for(let i=0;i<n;i++){
      const v=origin+(i+.5)*step
      const d=princeWidth(side,v)-2.918
      const u=princeCentre(v)+d*side
      const [x,z]=clockPoint(u,v)
      const heading=a+inward
      yield {x,z,dx:Math.cos(heading)*side,dz:Math.sin(heading)*side,v,side}
    }
  }
}

const white='#ff00ff',yellow='#ffffff'
export function princesPaint(g,b){
  if(!nearPrinces(b.cx,b.cz,b.size*.5+8))return
  g.save()
  g.transform(c,s,-s,c,x0,z0)
  g.setLineDash([])
  g.lineCap='butt'
  g.lineJoin='round'
  const stripe=(width,u,v,l,t,ink=white)=>{
    g.strokeStyle=ink
    g.beginPath()
    g.moveTo(princeCentre(v)+u,v)
    g.lineTo(princeCentre(t)+l,t)
    g.lineWidth=width
    g.stroke()
  }
  // Through lanes run either side of a 1.83 m median, merging near
  // Alfred. The two islands have a separate concrete edge treatment.
  for(const side of [-1,1]){
    for(const [a,d] of [[-106,4.59],[19.53,128.17]])stripe(.112,.914*side,a,.914*side,d)
    for(const [v,end] of [[-105.88,-115.86],[128.12,136.54]])
      stripe(.112,.914*side,v,0,end)
  }
  for(let v=-104.32;v<126;v+=7.972){
    if(v>3.11&&v<22)continue
    stripe(.432,-.884,v-1.447,.884,v+1.447)
  }
  // Angled line breaks extend a little beyond the tails and stop before
  // the gutter. Keep both ends parallel, with short perpendicular toes.
  const slope=Math.tan(inward)
  for(const [side,origin,n,step] of princeRows){
    for(let i=0;i<=n;i++){
      const v=origin+i*step
      const d=princeWidth(side,v)-2.918
      const inner=side*(d-2.42),outer=side*(d+2.51)
      const t=v-2.42*side*slope,u=v+2.51*side*slope
      stripe(.083,inner,t,outer,u)
      stripe(.086,inner,t-(i?.232:0),inner,t+(i===n?0:.232))
    }
  }
  // Yellow hatched transfer aisle next to the marked mobility space.
  const offset=-10.771,dx=5.37,dy=dx*slope
  for(const v of [offset,offset+2.085])stripe(.102,4.646,v,4.646+dx,v+dy,yellow)
  for(const x of [0,dx])stripe(.098,4.646+x,offset+x*slope,4.646+x,offset+x*slope+2.085,yellow)
  for(let k=0;k<6;k++){
    const x=k*.868
    stripe(.088,4.646+x,offset+x*slope+2.085,5.484+x,offset+(x+.838)*slope,yellow)
  }
  g.setLineDash([1,1])
  stripe(.108,8.941,-4.29,8.781,4.17,yellow)
  stripe(.108,-10.011,17.83,-10.012,30.72,yellow)
  stripe(.108,9.732,109.79,6.411,122.28,yellow)
  g.setLineDash([])
  // The surveyed crossing is 4.87 m wide. Its painted bands run
  // parallel to Princes Street, with the staggered refuge in the middle.
  for(const side of [-1,1])for(let j=0;j<5;j++)
    stripe(.332,(j+.99)*side,9.358,(j+.99)*side,14.188)
  stripe(.224,.91,4.53,7.34,4.53)
  stripe(.224,-.91,19.363,-9.841,19.363)
  g.restore()
}
// West-of-road survey discontinuities. The main stone base ends beside
// the park opening and height falls away towards the iron gate.
export const northBank=[
  // [v (metres south), u, low NZVD, high NZVD]
  [-69.48,-41.032,46.31,48.238],[-46.38,-41.148,46.293,48.221],
  [-27.53,-41.221,46.238,48.175]
]
export const parkBank=[
  [-15.19,-41.162,46.165,47.361],[-7.5,-41.237,46.14,47.343],
  [2.34,-41.298,46.112,47.318],[8.835,-41.37,46.091,47.297]
]
export function campusBanks(put){
  for(const row of [northBank,parkBank]){
    let a
    const point=(v,u,lo,hi,strength=1)=>{
      const [x,z]=clockPoint(u,v)
      const b={x,z,u:v-row[0][0],lo,hi,strength}
      if(a){
        const dx=x-a.x,dz=z-a.z,len=Math.hypot(dx,dz)
        put({a,b,len,dx,dz,nx:-dz/len,nz:dx/len,spec:'campus'})
      }
      a=b
    }
    const [v,u,l,h]=row[0]
    point(v-.83,u,l,h,0)
    for(const p of row)point(...p)
    const [t,r,p,q]=row.at(-1)
    point(t+.71,r,p,q,0)
  }
}
