// A terrace can meet a neighbour along only part of a long wall. A shed
// against the kitchen should not blank the bedroom windows above it.
// Collect the candidate shells once per detailed home, in its height datum.
import {within,nearSegment} from './world-math.js'
import {surveyedEaves} from './architecture-eaves.js'

// The regional site mask intentionally reserves the surveyed footprint
// for neighbouring buildings and vegetation. A fitting on an inset wall
// must test its own house against the actual, possibly concave wall ring.
export function wallBlocked(world,e,x,z,r){
  const site=e.wallSite
  if(!site)return world.blocked(x,z,r)
  const q=site.path
  if(within(q,x,z))return true
  for(let i=0,j=q.length-2;i<q.length;j=i,i+=2)
    if(nearSegment(x,z,q[j],q[j+1],q[i],q[i+1])<r*r)return true
  return world.blocked(x,z,r,m=>m.id!==site.id)
}

const approach=.61
export function adjoiningShells(world,m,low){
  const radius=.5*Math.max(m.c-m.a,m.d-m.b)+approach
  let result=null
  for(const h of world.houses(m.x,m.z,radius,true)){
    const {r}=h
    if(h.id===m.id||r[6]===11||r[6]===13||h.a>m.c+approach||h.b>m.d+approach||
        h.c<m.a-approach||h.d<m.b-approach)continue
    // Retain local rings, never a reference to the whole adjoining sheet.
    const {a,b,c,d}=h,{x,z}=h.s
    const wall=surveyedEaves(h.s,r)[3]
    if(!result)result=[]
    result.push({a,b,c,d,x,z,ring:r[1],holes:r[11],top:(r[2]+wall)*.1-low})
  }
  return result
}

// Intersect a line along the outer sill with the footprint. Count the
// crossings of all rings together so a courtyard stays a real opening.
// Local x runs right across the facade when viewed from the street.
function crossings(ring,x,z,nx,nz,hits){
  let a=ring[ring.length-2]*.1-x,b=ring[ring.length-1]*.1-z,d=a*nx+b*nz
  for(let i=0;i<ring.length;i+=2){
    const u=ring[i]*.1-x,v=ring[i+1]*.1-z,t=u*nx+v*nz
    if((d>0)!==(t>0)){
      const k=d/(d-t)
      hits.push((a+k*(u-a))*nz-(b+k*(v-b))*nx)
    }
    a=u;b=v;d=t
  }
}

export function coveredSills(neighbours,e,reach=.21){
  const {nx,nz}=e,w=e.w*.5
  const cx=e.cx+nx*reach,cz=e.cz+nz*reach
  const dx=Math.abs(nz)*w,dz=Math.abs(nx)*w
  let runs=null
  for(const h of neighbours){
    if(h.a>cx+dx||h.c<cx-dx||h.b>cz+dz||h.d<cz-dz)continue
    const x=cx-h.x,z=cz-h.z,hits=[]
    crossings(h.ring,x,z,nx,nz,hits)
    if(h.holes)for(const hole of h.holes)crossings(hole,x,z,nx,nz,hits)
    hits.sort((a,b)=>a-b)
    for(let j=1;j<hits.length;j+=2){
      const l=Math.max(-w,hits[j-1]),r=Math.min(w,hits[j])
      if(r>l)(runs??=[]).push({l,r,top:h.top})
    }
  }
  return runs?.sort((a,b)=>a.l-b.l)
}

// Keep the widest clear portion of the proposed opening, inside its own
// bay. The folded casing and jambs project up to 122 mm beyond the glass.
export function clearOpening(runs,x,w,sill,sliding){
  let l=x-w*.5
  const r=x+w*.5
  let width=0,start=l
  for(const q of runs){
    if(q.top<sill||q.r+.13<=l)continue
    const end=q.l-.13
    if(end>=r)break
    if(end-l>width){width=end-l;start=l}
    l=q.r+.13
  }
  if(r-l>width){width=r-l;start=l}
  if(width>=w-1e-6)return {x,w}
  if(width<(sliding?1.26:.67))return null
  return {x:start+width*.5,w:width}
}

// Check the width of both the threshold and the landing. A recessed
// neighbour may allow a frame but leave no room to open the door.
function atDoor(neighbours,e){
  if(!neighbours)return null
  const sill=coveredSills(neighbours,e)
  const landing=coveredSills(neighbours,e,approach)
  if(!sill&&!landing)return null
  return sill&&landing?sill.concat(landing):sill||landing
}

export function entryConflicts(neighbours,e){
  const runs=atDoor(neighbours,e)
  if(!runs)return null
  return (x,w,y)=>{
    const l=x-w*.5-.036,r=x+w*.5+.036
    for(const q of runs)if(q.top>=y&&l<q.r&&r>q.l)return true
    return false
  }
}

// A full villa veranda shares the threshold but can project far beyond
// the entry on either side. Stop at the nearest adjoining wall each way.
export function porchLimits(f,l,r){
  const runs=atDoor(f.neighbours,f.front)
  if(runs)for(const q of runs){
    if(q.top<f.door.y)continue
    if(q.r<f.door.t)l=Math.max(l,q.r+.047)
    else if(q.l>f.door.t)r=Math.min(r,q.l-.047)
  }
  return [l,r]
}
