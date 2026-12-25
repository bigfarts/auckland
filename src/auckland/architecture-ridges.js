import {facetTag,facetWings} from './architecture-facet-planes.js'
import {nativeProjection} from './architecture-native.js'
import {eaveLimit} from './architecture-roof-limit.js'
import {patches,replacementPitches,joinPatches} from './architecture-patches.js'
import {fold,flashing,hipEnds} from './architecture-crimp.js'

// A wing is the lower envelope of its ridge pitches and any steeper apron.
// Cross-gables, returns and differing hip heights are the upper envelope of
// the wings. Keep the actual outline as a hard clip, even on a concave site.
const angleStep=Math.PI/720
const epsilon=1e-7
const value=(f,x,z)=>f[0]*x+f[1]*z+f[2]
const distance=(a,b,q)=>value(a,q[0],q[1])-value(b,q[0],q[1])

function plane(wings,x,z){
  let face=wings.flatPlane,level=face[2]
  for(const wing of wings){
    let y=Infinity,slope=face
    for(const f of wing){
      const v=value(f,x,z)
      if(v<y){y=v;slope=f}
      if(y<level)break
    }
    if(y>level){face=slope;level=y}
  }
  return face
}

function envelope(data,outline,drop){
  // [quarter-degree axis, (signed percent slope, peak above wall in dm,
  // ridge start, end and offset in dm) ...]. A negative slope switches axis.
  let x0=Infinity,z0=Infinity
  for(const [x,z] of outline){x0=Math.min(x,x0);z0=Math.min(z,z0)}
  if(data[0]===facetTag)return facetWings(data,x0,z0,drop)
  const angle=data[0]*angleStep,c=Math.cos(angle),s=Math.sin(angle)
  const wings=[]
  const bank=[[0,0,-drop,0]]
  const apron=eaveLimit(data,outline)
  let peak=0
  for(let i=1;i<data.length;i+=5){
    const slope=Math.abs(data[i])*.01,h=data[i+1]*.1
    const a=data[i+2]*.1,d=data[i+3]*.1,k=data[i+4]*.1
    const turn=data[i]<0
    const ux=turn?-s:c,uz=turn?c:s,vx=turn?c:-s,vz=turn?s:c
    const u0=x0*ux+z0*uz,v0=x0*vx+z0*vz
    let low=Infinity,high=-Infinity
    for(const [x,z] of outline){
      const u=x*ux+z*uz-u0
      low=Math.min(low,u);high=Math.max(high,u)
    }
    const wing=[]
    const add=(x,z,y)=>{
      const match=bank.find(f=>Math.abs(f[0]-x)+Math.abs(f[1]-z)+Math.abs(f[2]-y)<epsilon)
      if(match)wing.push(match)
      else{
        const f=[x,z,y,bank.length]
        bank.push(f)
        wing.push(f)
      }
    }
    add(vx*slope,vz*slope,h-(v0+k)*slope)
    add(-vx*slope,-vz*slope,h+(v0+k)*slope)
    if(a>low+.052)add(ux*slope,uz*slope,h-(u0+a)*slope)
    if(d<high-.052)add(-ux*slope,-uz*slope,h+(u0+d)*slope)
    if(apron){
      add(...apron)
      wings.apron=wing[wing.length-1]
    }
    wings.push(wing)
    peak=Math.max(peak,h)
  }
  return Object.assign(wings,{bank,peak,flatPlane:bank[0]})
}

// Cut a convex piece at a plane intersection. Uncut pieces are re-used.
// The two output sides share the exact same boundary vertices.
function clip(p,a,b,outer=null){
  const n=p.length
  let low=Infinity,high=-Infinity
  for(let i=0;i<n;i++){
    const r=distance(a,b,p[i])
    low=Math.min(r,low)
    high=Math.max(r,high)
  }
  if(high<=epsilon)return p
  if(low>=-epsilon){
    if(outer)outer.push({p,f:a})
    return null
  }
  let prev=p[n-1],r=distance(a,b,prev)
  const inside=[],outside=outer?[]:null
  for(const q of p){
    const k=distance(a,b,q)
    if((k< -epsilon&&r>epsilon)||(k>epsilon&&r< -epsilon)){
      const t=r/(r-k)
      const joint=[prev[0]+(q[0]-prev[0])*t,prev[1]+(q[1]-prev[1])*t]
      inside.push(joint)
      if(outside)outside.push(joint)
    }
    if(k<=epsilon)inside.push(q)
    if(outside&&k>=-epsilon)outside.push(q)
    prev=q;r=k
  }
  if(outside?.length>=3)outer.push({p:outside,f:a})
  return inside.length>=3?inside:null
}
function union(p,f,wing,pieces){
  // An old face visible everywhere can pass through unchanged. Test the
  // whole face first to avoid unnecessary cuts from distant wings.
  for(const other of wing){
    let keep=true
    for(const q of p)if(distance(other,f,q)>epsilon){keep=false;break}
    if(keep){pieces.push({p,f});return}
  }
  for(const other of wing){
    p=clip(p,f,other,pieces)
    if(!p)return
  }
  for(const slope of wing){
    let patch=p
    for(const plane of wing){
      if(plane===slope)continue
      patch=clip(patch,slope,plane)
      if(!patch)break
    }
    if(patch)pieces.push({p:patch,f:slope})
  }
}
function facing(a,b,d){
  return (b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])
}
function convex(q){
  for(let i=0;i<q.length;i++){
    if(facing(q[i],q[(i+1)%q.length],q[(i+2)%q.length])>epsilon)return false
  }
  return true
}
// A low interior quantile limits the geometry over occupied rooms. When
// it clips a single narrow strip off a surveyed pitch, carry its covering
// and phase to the wall. Do not infer a pitch on a broad flat roof, a
// triangular corner or a shelf between two different wings.
function clippedReturn(p,wings,outline){
  if(p.length!==4)return
  const floor=wings.flatPlane[2]
  for(let i=0;i<4;i++){
    const a=p[i],b=p[(i+1)%4],c=p[(i+2)%4],d=p[(i+3)%4]
    const dx=b[0]-a[0],dz=b[1]-a[1],span=Math.hypot(dx,dz)
    if(span<1.3)continue
    const short=span<2.6
    const ratio=(dx*(c[0]-d[0])+dz*(c[1]-d[1]))/(span*span)
    if(ratio<.78||ratio>1.22)continue
    const sign=facing(a,b,c)>0?1:-1
    const at=t=>plane(wings,a[0]+dx*t+sign*dz*.007/span,a[1]+dz*t-sign*dx*.007/span)
    const f=at(.25)
    if(!f[3]||at(.5)!==f||at(.75)!==f)continue
    const gap=q=>floor-value(f,q[0],q[1])
    const mag=Math.hypot(f[0],f[1])
    if(mag<.16||mag>.62||Math.abs(gap(a))+Math.abs(gap(b))>.0001)continue
    const lo=Math.min(gap(c),gap(d)),hi=Math.max(gap(c),gap(d))
    if(lo<.58*hi||lo<.016||hi>.36||hi>mag*(short?Math.min(.78,span*.49):Math.min(1.02,span*.269)))continue
    // A compact level return can expose the side of the apron as well
    // as its end. Require an actual second boundary and a shared pitch.
    if(short&&![[a,d],[b,c]].some(([p,r])=>outline.some((q,j)=>
      onRim(q,outline[(j+1)%outline.length],(p[0]+r[0])*.5,(p[1]+r[1])*.5))))continue
    // The other long edge must be on the actual wall, not a valley.
    const x=(c[0]+d[0])*.5,z=(c[1]+d[1])*.5
    if(outline.some((q,j)=>onRim(q,outline[(j+1)%outline.length],x,z)))return {f,a,b,c,d,short}
  }
}

function onRim(a,b,x,z){
  const dx=b[0]-a[0],dz=b[1]-a[1],l=x-a[0],r=z-a[1],t=l*dx+r*dz
  return t>0&&t<dx*dx+dz*dz&&Math.abs(l*dz-r*dx)<.0001
}

function edgeCuts(e,wings){
  const cuts=[0,1],planes=wings.bank
  const a=[],d=[]
  for(const f of planes){a.push(value(f,e.x,e.z));d.push(value(f,e.u,e.v))}
  for(let i=0;i<planes.length;i++)for(let j=i+1;j<planes.length;j++){
    const l=a[i]-a[j],r=d[i]-d[j]
    if(l*r>=0)continue
    const t=l/(l-r),x=e.x+(e.u-e.x)*t,z=e.z+(e.v-e.z)*t
    const high=plane(wings,x,z)
    if(Math.abs(value(high,x,z)-value(planes[i],x,z))>.0001)continue
    if(cuts.every(s=>Math.abs(t-s)*e.w>.002))cuts.push(t)
  }
  return cuts.sort((a,b)=>a-b)
}
function seam(b,f,a,d,skin,wings,tone,h){
  if(!f[3])return
  const dx=d[0]-a[0],dz=d[2]-a[2],span=Math.hypot(dx,dz)
  if(span<(b.level===2?.832:.084))return
  const x=(a[0]+d[0])*.5,z=(a[2]+d[2])*.5,step=.006/span
  const left=plane(wings,x-dz*step,z+dx*step)
  const right=plane(wings,x+dz*step,z-dx*step)
  if(left===right||Math.min(left[3],right[3])!==f[3])return
  // The coarse ridge cap would stand proud of the steep lower pitch.
  // Retain the close-range folded flashing and a plain crease at distance.
  if(b.level===2&&(left===wings.apron||right===wings.apron))return
  fold(b,a,d,skin==='panTiles',tone,h)
}

// The infill above the nominal eave may contain the only viable street
// entrance on a steep lot. Sample precisely the same canopy of roof planes
// as the visible mesh, without generating or triangulating the roof.
export function measuredHeight(data,outline,wall,drop=0){
  const wings=envelope(data,outline,drop)
  const height=(x,z)=>wall+value(plane(wings,x,z),x,z)
  // A shop bay can straddle the valley between two measured wings.
  // Preserve that valley when resolving the sill in the street worker.
  height.bends=e=>edgeCuts(e,wings)
  return height
}

function surveyReturn(cover,e,x,z){
  const {wings,scale,native}=cover
  const inner=plane(wings,x-.000001*e.nx,z-.000001*e.nz)
  const f=inner[3]?inner:cover.strips?.find(q=>onRim(q.c,q.d,x,z)||
    q.short&&(onRim(q.a,q.d,x,z)||onRim(q.b,q.c,x,z)))?.f??inner
  const mag=Math.hypot(f[0],f[1])
  if(mag<.05)return false
  const u=f[1]/mag,v=-f[0]/mag,stretch=Math.hypot(1,mag)
  const uv=native?nativeProjection(native,u,v,stretch):
    (x,z)=>[(x*u+z*v)/scale,(z*u-x*v)*stretch/scale]
  // The fascia can limit the fall at the gutter for opening clearance.
  // Begin the apron with the surveyed pitch normal at the wall and let
  // it ease into the actual return normal at the two outside vertices.
  const n=inner[3]?{x:-f[0]/stretch,y:1/stretch,z:-f[1]/stretch}:{x:0,y:1,z:0}
  return {uv,n}
}

// Carry the selected pitch straight through to the gutter. Reuse the
// survey's projection and phase so corrugations and tile courses meet
// across the wall. The metal return below this face stays in fascia().
export function pitchedEave(b,e,a,d,h){
  // Converging mitres on a narrow recessed return can pass one another.
  // Leave these joints as folded metal instead of inverting roof UVs.
  const dx=d.x-a.u,dz=d.z-a.v
  if((d.v-a.v)*dx-(d.u-a.u)*dz<.0001||dz*(a.x-a.u)-dx*(a.z-a.v)<.0001)return false
  const cover=h.eaveCover
  const {x0,z0,material,regular}=cover
  const x=(a.x+d.x)*.5,z=(a.z+d.z)*.5
  const frame=regular?regular(x-.000001*e.nx,z-.000001*e.nz):surveyReturn(cover,e,x,z)
  if(!frame)return false
  const {uv,n}=frame
  b.face(material,h.colour,[a.u,a.outer,a.v],[d.u,d.outer,d.v],
    [d.x,d.y,d.z],[a.x,a.y,a.z],[
      ...uv(a.u-x0,a.v-z0),...uv(d.u-x0,d.v-z0),
      ...uv(d.x-x0,d.z-z0),...uv(a.x-x0,a.z-z0)
    ],null,[null,null,n,n])
  hipEnds(b,cover,a,d,n)
  return true
}

export function measuredRoof(b,data,outline,idx,wall,basis,colour,detail,skin,style,source=outline,drop=0,native=null,origin=outline[0]){
  // A measured shop awning can move the wall in from the plan eave.
  // Keep ridge origins in the original survey frame when clipping to it.
  const wings=envelope(data,source,drop)
  const h=(x,z)=>wall+value(plane(wings,x,z),x,z)
  const bends=e=>edgeCuts(e,wings)
  Object.assign(h,{basis,planes:wings.bank,bends,style,colour,skin,wall:wall-drop,peak:wall+wings.peak})
  let pieces=convex(outline)?[{p:outline,f:wings.flatPlane}]:
    idx.map(q=>({p:q.map(k=>outline[k]),f:wings.flatPlane}))
  for(const wing of wings){
    const result=[]
    for(const piece of pieces)union(piece.p,piece.f,wing,result)
    pieces=result
  }
  const scale=skin==='panTiles'?1:.615
  const x0=origin[0],z0=origin[1],material=skin==='roof'?'archIron':skin
  if(b.level<2&&(skin==='roof'||skin==='panTiles'))h.eaveCover={wings,x0,z0,scale,material,native}
  const caps=b.level<3,trim=caps?flashing(colour,skin==='panTiles',1.049):0
  const panels=patches(pieces,wings.bank.length)
  for(const {p,f} of !caps&&(data[0]===facetTag||replacementPitches.has(data))?joinPatches(panels):panels){
    const point=q=>[q[0],wall+value(f,q[0],q[1]),q[1]]
    const strip=h.eaveCover&&!f[3]&&clippedReturn(p,wings,outline)
    if(strip)(h.eaveCover.strips??=[]).push(strip)
    const axis=strip?strip.f:f
    const mag=Math.hypot(axis[0],axis[1]),stretch=Math.hypot(1,mag)
    const u=mag?axis[1]/mag:basis.c,v=mag?-axis[0]/mag:basis.s
    // The short strip meets a second apron. Use the level sheet normal
    // at both of its edges and keep the measured texture phase throughout.
    const pitch=strip&&!strip.short?{x:-axis[0]/stretch,y:1/stretch,z:-axis[1]/stretch}:null
    // The long-range pack stores a direction per plane. Its metre UVs
    // can be projected from the survey coordinates in the shader.
    const direction=b.level===3?[u,v]:null
    const project=native&&nativeProjection(native,u,v,stretch)
    const uv=q=>{
      const x=q[0]-x0,z=q[1]-z0
      if(project)return project(x,z)
      return [(x*u+z*v)/scale,(z*u-x*v)*stretch/scale]
    }
    if(caps)for(let i=0;i<p.length;i++)seam(b,f,point(p[i]),point(p[(i+1)%p.length]),skin,wings,trim,h)
    // Upload a planar quad for adjacent triangles where possible. The
    // skyline uses this same path to pack vertices into local 16-bit grids.
    for(let i=2;i<p.length;i++){
      const a=p[0],d=p[i-1],q=p[i],n=p[i+1]
      const area=facing(a,d,q)
      if(Math.abs(area)<.000001)continue
      if(n&&Math.abs(facing(a,d,n))>.000001&&facing(a,q,n)*area>1e-12){
        const l=area<0?d:n,r=area<0?n:d
        const map=direction||[...uv(a),...uv(l),...uv(q),...uv(r)]
        b.face(material,colour,point(a),point(l),point(q),point(r),map,null,
          strip?[a,l,q,r].map(v=>v===strip.a||v===strip.b?pitch:null):null)
        i++
      }else{
        const l=area<0?d:q,r=area<0?q:d
        const map=direction||[...uv(a),...uv(l),...uv(r)]
        b.face(material,colour,point(a),point(l),point(r),null,map)
      }
    }
  }
  return h
}
