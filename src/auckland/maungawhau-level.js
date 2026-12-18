import {gateDecks,puhiGrade,puhiSite,puhiWalk} from './maungawhau-puhi.js'
import {ascentGrade,ascentSite} from './maungawhau-ascent.js'
import {sections,crater} from './maungawhau-survey.js'

export const tihiSite=(x,z,pad=0)=>puhiSite(x,z,pad)||ascentSite(x,z,pad)||x>1170-pad&&x<1336+pad&&z>2202-pad&&z<2422+pad
const clamp=t=>Math.max(0,Math.min(1,t))
const key=(x,z)=>Math.floor(x/6)*8192+Math.floor(z/6)
const cells=new Map()
export const tihiDecks=[]

// Split the collision surface on precisely the same diagonal as
// Build.face. At a mitred landing the two edges have different grades.
function plane(p,q,r){
  const u=q[0]-p[0],v=q[2]-p[2],s=r[0]-p[0],t=r[2]-p[2]
  const det=u*t-s*v
  if(Math.abs(det)<1e-7)return
  const inv=1/det
  return {x:p[0],z:p[2],a:t*inv,b:-s*inv,c:-v*inv,d:u*inv,
    y:p[1],l:q[1]-p[1],h:r[1]-p[1]}
}

function inside(t,x,z){
  if(!t)return
  const dx=x-t.x,dz=z-t.z
  const u=dx*t.a+dz*t.b,v=dx*t.c+dz*t.d
  if(u>=-1e-7&&v>=-1e-7&&u+v<=1.0000001)return t.y+u*t.l+v*t.h
}
function index(e){
  const {a,b,c,d}=e
  e.p=plane(a,b,c)
  e.q=plane(a,c,d)
  const x0=Math.floor((Math.min(a[0],b[0],c[0],d[0])-2)/6),x1=Math.floor((Math.max(a[0],b[0],c[0],d[0])+2)/6)
  const z0=Math.floor((Math.min(a[2],b[2],c[2],d[2])-2)/6),z1=Math.floor((Math.max(a[2],b[2],c[2],d[2])+2)/6)
  for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){
    const k=i*8192+j
    if(!cells.has(k))cells.set(k,[])
    cells.get(k).push(e)
  }
  if(!e.puhi)tihiDecks.push(e)
}

function lay(rows,route){
  let station=0
  for(let j=0;j<rows.length-1;j++){
    const r=rows[j],s=rows[j+1]
    const distance=Math.hypot(s[0]+s[2]-r[0]-r[2],s[1]+s[3]-r[1]-r[3])*.5
    const n=Math.abs(r[6]||0),count=n||1,rise=(s[4]-r[4])/count
    const vertex=(i,k,h)=>[
      r[i]+(s[i]-r[i])*k/count,r[4]+rise*h,r[i+1]+(s[i+1]-r[i+1])*k/count
    ]
    for(let k=0;k<count;k++){
      const low=n&&rise>0?k+1:k,high=n?low:k+1
      index({a:vertex(0,k,low),b:vertex(0,k+1,high),c:vertex(2,k+1,high),d:vertex(2,k,low),
        route,j,k,n,rise,finish:r[5]||0,length:distance/count,station:station+k*distance/count})
    }
    station+=distance
  }
}
sections.forEach(lay)
puhiWalk.forEach(index)
gateDecks.forEach(index)

export function tihiFloor(x,z){
  const nearby=cells.get(key(x,z))
  if(!nearby)return
  for(const e of nearby){
    const y=inside(e.p,x,z)??inside(e.q,x,z)
    if(y!=null)return y
  }
}

function spanDistance(x,z,a,b){
  const dx=b[0]-a[0],dz=b[2]-a[2]
  const t=clamp(((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz||1))
  return Math.hypot(a[0]+dx*t-x,a[2]+dz*t-z)
}
function distance(e,x,z){
  if(inside(e.p,x,z)!=null||inside(e.q,x,z)!=null)return 0
  return Math.min(spanDistance(x,z,e.a,e.b),spanDistance(x,z,e.b,e.c),
    spanDistance(x,z,e.c,e.d),spanDistance(x,z,e.d,e.a))
}

export function tihiMargin(x,z,r=0){
  const nearby=cells.get(key(x,z))
  if(nearby)for(const e of nearby)if(distance(e,x,z)<r+.074)return true
  return false
}

// Keep the earth below the double steel stringers. The filtered
// metre DTM intermittently includes the top of the timber, especially
// at changes of grade. Preserve the original hollows and pā terraces.
export function tihiGrade(x,z,raw){
  if(puhiSite(x,z))raw=puhiGrade(x,z,raw)
  if(ascentSite(x,z))raw=ascentGrade(x,z,raw)
  const nearby=cells.get(key(x,z))
  if(!nearby)return raw
  let result=raw
  for(const e of nearby){
    if(e.puhi)continue
    if(Math.min(e.a[1],e.b[1])>raw+.27)continue
    const d=distance(e,x,z)
    if(d>=1.36)continue
    const p=e.a,q=e.b
    const vx=q[0]+e.c[0]-p[0]-e.d[0],vz=q[2]+e.c[2]-p[2]-e.d[2]
    const t=clamp(((2*x-p[0]-e.d[0])*vx+(2*z-p[2]-e.d[2])*vz)/(vx*vx+vz*vz||1))
    // Taper the hairpin connector to a flush landing on the path.
    const depth=e.route===26?.264-.117*t:e.finish>=2?.192:.264
    const low=p[1]+(q[1]-p[1])*t-depth
    result=Math.min(result,raw+(low-raw)*clamp((1.36-d)*1.276))
  }
  return result
}

// Te Kapua kai a Mataoho is wāhi tapu. Use the inside of the surveyed
// rim for pedestrians only. The map and aerial viewpoints stay open.
export function inCrater(x,z){
  if(x<1170||x>1327||z<2240||z>2387)return false
  let odd=false
  for(let i=0,j=crater.length-1;i<crater.length;j=i++){
    const a=crater[i],b=crater[j]
    if((z<a[1])!==(z<b[1])&&x<a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]))odd=!odd
  }
  return odd
}
