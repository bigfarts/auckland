// A planimetric outline may include a small projecting roof above a
// public footway. Recess only the walls below a short, square-sided
// projection. Preserve both the surveyed roof and the front entrance.
import {dripRecord,innerWalls,serviceFree} from './architecture-dripline.js'
import {edges,corners} from './roofs.js'
import {nearSegment,within} from './world.js'
import {schoolBuilding} from './architecture-schools.js'
import {frontage,dwelling} from './architecture-front.js'
import {vergeDepth} from './streetscape-verge.js'

const saved=new WeakMap()
const road=r=>r.k>2&&r.k<=8&&!(r.flags&6)
const same=(a,b)=>a?.x===b.x&&a.z===b.z

function measure(m,world,lines,f){
  const n=lines.length
  if(!f.near||n<8||f.near.d-f.near.road.half>26)return
  const foot=lines.map(q=>[q.x,q.z])
  const parts=new Set(),covered=[]
  for(let i=0;i<n;i++){
    const j=(i+n-1)%n,k=(i+1)%n
    const a=lines[j],e=lines[i],d=lines[k]
    if(e.w>3.259||e.w<.834||a.w<.67||d.w<.67||parts.has(j)||parts.has(k))continue
    if(same(f.front,e)||same(f.front,a)||same(f.front,d))continue
    const prev=a.nz*e.nx-a.nx*e.nz,next=d.nx*e.nz-d.nz*e.nx
    if(prev<.957||next<.957)continue
    // Require a wall on each side, behind the eave. A short side of
    // a complete house or a larger wing is not an overhang.
    const l=lines[(j+n-1)%n],r=lines[(k+1)%n]
    if(l.nx*e.nx+l.nz*e.nz<.93||r.nx*e.nx+r.nz*e.nz<.93)continue
    const hit=world.roadAt(e.cx,e.cz,10,road)
    if(!hit)continue
    const {road:t,side}=hit
    const gap=hit.d-t.half
    if(gap<-.63||gap>1.659)continue
    const sign=Math.sign(side)
    const normal=-sign*(e.nx*t.tz-e.nz*t.tx)
    if(normal<.904)continue
    const x=hit.x+sign*t.tz*t.half,z=hit.z-sign*t.tx*t.half
    const walk=vergeDepth(world,x,z,t,sign)
    if(walk<.471)continue
    const skew=Math.abs(t.tx*e.nx+t.tz*e.nz)
    const limit=(walk+.963-gap+.5*e.w*skew)/normal
    const shift=Math.min((a.w-.129)*prev,(d.w-.129)*next,1.972,limit)
    if(shift<.348)continue
    const A=[e.x-a.nz*shift/prev,e.z+a.nx*shift/prev]
    const B=[e.u+d.nz*shift/next,e.v-d.nx*shift/next]
    if(Math.hypot(A[0]-B[0],A[1]-B[1])<.648)continue
    const curb=m.r[2]*.1+m.r[3]*.1
    if(Math.max(...[A,B,foot[i],foot[k]].map(([x,z])=>world.terrain(x,z)))+2.334>curb)continue
    parts.add(j);parts.add(i);parts.add(k)
    covered.push([foot[i],foot[k],B,A])
    foot[i]=A;foot[k]=B
  }
  if(!covered.length)return
  const adjusted=edges(foot)
  if(adjusted.length!==n)return
  return {adjusted,parts,covered,path:foot.flat()}
}

export function shelter(m,world,lines,layout){
  if(!world||m.r[1].length<16||!dwelling(m.r)||schoolBuilding(m,world))return null
  if(!saved.has(m)){
    lines??=edges(corners(m.r[1],m.s))
    const f=layout||frontage({region:world},m,lines)
    saved.set(m,f?measure(m,world,lines,f):null)
  }
  return saved.get(m)
}

// Test the current door and garage layout again to protect a later
// driveway survey. The original plan remains the site clearance bound.
export function wallReturn(m,world,lines,layout){
  if(!world?.roadAt)return
  const fit=dripRecord(m),mask=fit?.mask
  if(!mask)return
  lines??=edges(corners(m.r[1],m.s))
  layout??=frontage({region:world},m,lines)
  if(serviceFree(lines,layout,mask)!==mask||shelter(m,world,lines,layout))return
  return innerWalls(lines,mask,fit.detail)
}

export function overhangWalk(m,x,z,r,world){
  const plan=shelter(m,world)||wallReturn(m,world)
  if(!plan||within(plan.path,x,z))return false
  for(const e of plan.adjusted??plan.sides)if(nearSegment(x,z,e.x,e.z,e.u,e.v)<(r+.169)**2)return false
  return true
}

export function soffit(b,p,plan,height){
  for(const quad of plan.covered){
    const [a,q,c,d]=quad.map(([x,z])=>[x,height-.018,z])
    b.face('paint',p.trim,a,d,c,q,null,[.671,.414,.414,.671])
    for(const [u,v] of [[a,q],[a,d],[q,c]])b.line(...u,...v,.131,.105,p.trim)
    if(b.level)continue
    const n=Math.ceil(Math.hypot(q[0]-a[0],q[2]-a[2])/.719)
    for(let i=1;i<n;i++){
      const t=i/n
      const at=(x,y)=>[x[0]*(1-t)+y[0]*t,height-.043,x[2]*(1-t)+y[2]*t]
      b.line(...at(a,q),...at(d,c),.047,.068,p.trim)
    }
  }
}
