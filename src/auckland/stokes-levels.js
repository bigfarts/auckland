import {bridgeCoordinate,bridgePoint} from './crossing.js'

// Shared control sections for the Stokes Point boardwalk (OSM 317864451
// and 945992104). The turning landing goes around the east side of the
// concrete hammerhead. The scan over this strip sees the motorway above.
// End coordinates, artwork and plaque from the map. The timber grades
// and widths are interpolated from the accessible ends and photographs.
export const inReserve=(x,z)=>x> -153&&x< -44&&z> -3354&&z< -3246
const route=[
  [1060.4,5.11,14.34,2.357],[1065.63,5.672,14.34,2.357],
  [1068.92,5.979,14.57,1.316],[1073.35,6.37,14.9,1.316],
  [1077.71,6.52,15.21,1.316],[1081.16,7.926,15.417,1.316],
  [1084.34,10.21,15.614,1.316],[1084.34,14.688,15.838,1.316],
  [1085.38,16.54,15.838,1.316],[1087.17,16.743,15.838,1.316],
  [1095.24,16.743,16.474,1.316],[1103.01,16.744,17.101,1.316],
  [1109.82,16.745,17.652,1.316],[1117.83,16.741,18.029,1.316],
  [1128.43,16.637,18.525,1.316],[1138.92,16.631,19.225,1.316],
  [1145.79,16.659,19.625,1.316],[1148.934,16.731,19.851,1.316]
]
const nodes=route.map(([s,r,h,w])=>{
  const [x,z]=bridgePoint(s,r)
  return {x,z,h,w,s,r,u:0}
})
function normal(a,c){
  const x=a.z-c.z,z=c.x-a.x,l=Math.hypot(x,z)||1
  return [x/l,z/l]
}
export const planks=[]
for(let i=0;i<nodes.length;i++){
  const p=nodes[i],a=nodes[Math.max(0,i-1)],c=nodes[Math.min(nodes.length-1,i+1)]
  const [nx,nz]=normal(a,p),[mx,mz]=normal(p,c)
  const d=1+nx*mx+nz*mz
  p.nx=(nx+mx)/d;p.nz=(nz+mz)/d;p.u=a.u+Math.hypot(p.x-a.x,p.z-a.z)
  p.left={x:p.x-p.nx*p.w,z:p.z-p.nz*p.w,h:p.h}
  p.right={x:p.x+p.nx*p.w,z:p.z+p.nz*p.w,h:p.h}
  if(i)planks.push({a,b:p,number:i-1,len:p.u-a.u})
}
export function railPoint(seg,side,t){
  const a=seg.a[side],b=seg.b[side]
  return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,h:a.h+(b.h-a.h)*t}
}
function deckTriangle(a,b,c,x,z){
  const u=b.x-a.x,v=b.z-a.z,r=c.x-a.x,s=c.z-a.z
  const inv=1/(u*s-r*v)
  const t=((x-a.x)*s-(z-a.z)*r)*inv
  const k=((z-a.z)*u-(x-a.x)*v)*inv
  if(t<-.00001||k<-.00001||t+k>1.00001)return
  return a.h+(b.h-a.h)*t+(c.h-a.h)*k
}
export function boardLevel(x,z,prior=null){
  if(!inReserve(x,z)||prior!=null&&prior>24)return
  for(const {a,b} of planks){
    if(x<Math.min(a.x,b.x)-3||x>Math.max(a.x,b.x)+3||z<Math.min(a.z,b.z)-3||z>Math.max(a.z,b.z)+3)continue
    const y=deckTriangle(a.left,b.left,b.right,x,z)??deckTriangle(a.left,b.right,a.right,x,z)
    if(y!==undefined)return y
  }
}

const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
export function raisedReserve(x,z,h){
  const [s,r]=bridgeCoordinate(x,z)
  // The lawn alongside the lower timber path is above the cliff. Stop
  // below the outboard crowns and keep both cliff rims untouched.
  if(s>1055.86&&s<1087&&r> -14.58&&r<10.38){
    const blend=smooth((s-1055.86)*.289)*smooth((1087-s)*.212)*smooth((r+14.58)*.22)*smooth((10.38-r)*.329)
    const lawn=14.002+(s-1061)*.0284-.004*(r-3.4)
    h+=blend*(lawn-h)
  }
  if(s>1058&&s<1152&&r>.1&&r<20.9){
    for(const {a,b,len} of planks){
      if(s<a.s-3.3||s>b.s+3.3||r<Math.min(a.r,b.r)-3.3||r>Math.max(a.r,b.r)+3.3)continue
      const ds=b.s-a.s,dr=b.r-a.r
      const t=Math.max(0,Math.min(1,((s-a.s)*ds+(r-a.r)*dr)/(len*len)))
      const d=Math.hypot(s-a.s-ds*t,r-a.r-dr*t)
      const f=smooth((3.3-d)*.83)*smooth((1151.68-s)*.317)
      const lip=a.h+(b.h-a.h)*t
      h=Math.min(h,h+f*(lip-.403-h))
    }
  }
  return h
}

const rails=[]
for(const {a,b,number} of planks){
  if(number===0)rails.push([a.left,a.right])
  if(number>=4)rails.push([a.left,b.left])
  rails.push([a.right,b.right])
}
const limits=[bridgePoint(1060.4,2.75),bridgePoint(1060.22,-2.64),bridgePoint(1060.25,-6.54),bridgePoint(1060.16,-11.54),bridgePoint(1063.2,-14.07),bridgePoint(1072.02,-14.07)]
export const edgeFence=limits.map(([x,z])=>({x,z}))
for(let i=1;i<edgeFence.length;i++)rails.push([edgeFence[i-1],edgeFence[i]])
function touching(a,b,x,z){
  const dx=b.x-a.x,dz=b.z-a.z
  const t=Math.min(1,Math.max(0,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)))
  return (a.x+t*dx-x)**2+(a.z+t*dz-z)**2<.177**2
}
export function stokesBlocked(x,z,h){
  if(!inReserve(x,z)||h!=null&&h>24)return false
  const [s,r]=bridgeCoordinate(x,z)
  if(Math.abs(s-1090.9)<4.114&&Math.abs(r)<13.603)return true
  if(Math.hypot(x+113.05,z+3272.2)<.585)return true
  if(s<1056||s>1150)return false
  return rails.some(([a,b])=>touching(a,b,x,z))
}
export function onPoint(x,z,h){
  if(h>24||!inReserve(x,z))return false
  const [s,r]=bridgeCoordinate(x,z)
  return s>=1034&&s<=1149&&r>=-23&&r<20.487
}
// Keep paths on the minimap coincident with their new physical centre.
export function fitReservePaths(tile,i,j){
  if(i!==-1||j!==-3)return
  const points=(x,z)=>[Math.round((x+1200)*20),Math.round((z+3600)*20)]
  for(const entry of tile.r){
    const path=entry[7]
    if(entry[0]===945992104)entry[7]=nodes.slice(0,6).flatMap(p=>points(p.x,p.z))
    if(entry[0]===317864451)entry[7]=nodes.slice(5).flatMap(p=>points(p.x,p.z))
    if(entry[0]===945992102)entry[7]=path.slice(0,-2).concat(points(nodes[4].x,nodes[4].z))
  }
}
