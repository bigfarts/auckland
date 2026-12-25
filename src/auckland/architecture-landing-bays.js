// 35 Landing Drive. Coordinates run along the glazing and into the
// building. Keep the fitted rows, walk and two low retaining edges on
// the same registration. A new entrance, bay survey or wall cancels it.
import {structureStamp,laneStamp} from './architecture-plan-stamp.js'

export const siteX=1467.51,siteZ=14698.917
const angle=Math.atan2(-.3075403,.951535)
export const east=Math.cos(angle),south=Math.sin(angle)
export const courtPoint=(u,v)=>[siteX+east*u-south*v,siteZ+south*u+east*v]
const ways=[[755813728,2282287316],[755813729,2091081929],
  [817820372,1491198947],[817820373,378920481],[817820374,3711567342],
  [817820375,761376434],[817820376,2665661889],[817820377,4262153496],
  [1089394334,895327392],[1089394335,3391115159],[1089394336,1267301660]]
export const retaining=[[2088,2992,2088,2982,2504,2819],[2705,2758,3158,2636,3162,2646]]
const valid=new WeakMap()
function original(s){
  const r=s.b?.find(a=>a[0]===-755813734)
  if(!r||r[6]!==5||structureStamp(r)!==3614326960)return false
  for(const [id,sig] of ways)if(!s.r?.some(q=>q[0]===id&&laneStamp(q)===sig))return false
  for(const p of retaining)if(!s.l?.some(([k,h,spec,q])=>
    k===5&&!h&&!spec&&q.length===p.length&&p.every((a,i)=>a===q[i])))return false
  for(const code of [195781777,3503172559])if(!s.a?.some(a=>
    a[0]===7&&a.length===3&&structureStamp([0,a[2],0])===code))return false
  for(const [k,,p] of s.a){
    if(k!==7||p.length!==10)continue
    const x=s.x+.1*p[0]-siteX,z=s.z+.1*p[1]-siteZ
    const u=east*x+south*z,v=east*z-south*x
    if(u> -141&&u<92&&v> -117&&v< -22)return false
  }
  return true
}
export function officeCourt(s){
  if(s?.i!==1||s.j!==12)return false
  if(!valid.has(s))valid.set(s,original(s))
  return valid.get(s)
}
export function bankSite(b,pad=0){
  const r=b.size*.5+pad
  if(Math.abs(b.cx-1422)>r+130||Math.abs(b.cz-14634)>r+94)return
  const s=b.region?.at?.(siteX,siteZ)
  if(officeCourt(s))return s
}

// A single affine row is shared by the divider painter and the normal
// four-tyre parking decoder. The centreline runs between the outside
// stripes, through the vehicle centres. Depth is perpendicular to it.
export function* places(rows){
  for(const [l,t,r,d,n] of rows){
    const du=(r-l)/n,dv=(d-t)/n,scale=2.378/Math.hypot(du,dv)
    const a=dv*scale,c=-du*scale
    for(let i=0;i<n;i++){
      const u=l+du*i,v=t+dv*i
      yield [[u-a,v-c],[u+a,v+c],[u+a+du,v+c+dv],[u-a+du,v-c+dv]]
    }
  }
}
export function spaceRing(s,place){
  const p=[]
  for(const [u,v] of place){
    const [x,z]=courtPoint(u,v)
    p.push((x-s.x)*10,(z-s.z)*10)
  }
  p.push(p[0],p[1])
  return p
}
