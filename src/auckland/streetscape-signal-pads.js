import {kerbOutline,kerbCorner} from './streetscape-curbs.js'
import {puhiRings} from './maungawhau-court-plan.js'
import {nearSegment,pathBounds} from './world.js'
import {crossingCuts} from './streetscape-markings.js'

// Follow the kerb around the bend, including the lip offset in mould().
// Recover the ends of each 300–900 mm warning band without building a
// terrain mesh. At a bend the end of a mitre can move more than half a
// metre along the approach.
function shape(out,path,edge,sign,t,w){
  const {ax,az,tx,tz,len,i}=edge
  const left=Math.max(0,t-w),right=Math.min(len,t+w)
  if(right-left<.00001)return
  const a=kerbCorner(path,i-2,sign),c=kerbCorner(path,i,sign)
  function row(d){
    const nx=a.nx+(c.nx-a.nx)*d/len,nz=a.nz+(c.nz-a.nz)*d/len
    const r=1/Math.max(.001,Math.hypot(nx,nz))
    const x=ax+d*tx-.043*nx,z=az+d*tz-.043*nz
    return [[x+nx*r*.3,z+nz*r*.3],[x+nx*r*.9,z+nz*r*.9]]
  }
  const bend=Math.abs(a.nx-c.nx)+Math.abs(a.nz-c.nz)
  const n=bend>.25?Math.ceil((right-left)/.6):1
  let [l,L]=row(left)
  for(let i=1;i<=n;i++){
    const [r,R]=row(left+(right-left)*i/n)
    out.push([l,r,R,L])
    l=r;L=R
  }
}

const bounds=new WeakMap()
function footprints(region,cuts,cx,cz){
  const out=[]
  if(!cuts.length)return out
  const size=68,area={cx,cz,size}
  for(const tile of region.near(cx,cz,size*.5)){
    for(const rings of puhiRings(tile))for(const path of rings){
      if(!bounds.has(path))bounds.set(path,pathBounds(path,.02))
      const box=bounds.get(path)
      if(box.a+tile.x>cx+34||box.c+tile.x<cx-34||box.b+tile.z>cz+34||box.d+tile.z<cz-34)continue
      const {events,edges,sign}=kerbOutline(area,tile.x,tile.z,path,path!==rings[0],[],cuts)
      for(const {d,w,cut} of events)for(const e of edges){
        if(cut.nz*e.tx*sign-cut.nx*e.tz*sign<.571)continue
        shape(out,path,e,sign,d-e.d,w)
      }
    }
  }
  return out
}

export function padDistance(pads,x,z){
  let d=Infinity
  for(const poly of pads){
    if(Math.abs(poly[0][0]-x)>4||Math.abs(poly[0][1]-z)>4)continue
    let inside=false,a=poly[3]
    for(const c of poly){
      d=Math.min(d,nearSegment(x,z,a[0],a[1],c[0],c[1]))
      if((a[1]>z)!==(c[1]>z)&&x<a[0]+(z-a[1])*(c[0]-a[0])/(c[1]-a[1]))inside=!inside
      a=c
    }
    if(inside)return 0
  }
  return Math.sqrt(d)
}

const aprons=new WeakMap()
export function signalPads(region,j){
  if(!aprons.has(j)){
    const {x:cx,z:cz}=j
    const b={cx,cz,ox:cx-10,oz:cz-10,size:20,region}
    const cuts=crossingCuts(b).filter(p=>Math.abs(p.x-cx)<31&&Math.abs(p.z-cz)<31)
    aprons.set(j,footprints(region,cuts,cx,cz))
  }
  return aprons.get(j)
}
