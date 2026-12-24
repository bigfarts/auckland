// The main pitch follows the dominant eave line. Intersect each measured
// roof triangle with the competing slopes so ridges remain straight even
// on deep, irregular plans and roofs with a central courtyard.
import * as T from '../../vendor/three/three.module.js'
import {setbackRecord,setbackHeight} from './architecture-setback-plan.js'
import {tierRecord,tierHeight} from './architecture-tier-plan.js'
import {clamp} from './world.js'
import {fold,flashing} from './architecture-crimp.js'
import {measuredHeight,measuredRoof,pitchedEave,vergeCap} from './architecture-ridges.js'
import {gableLaps} from './architecture-gables.js'
import {rimPoint,lintelReturn} from './architecture-lintels.js'
import {gutterRun,catchment} from './architecture-spouting.js'
import {nativeProjection} from './architecture-native.js'
import {recoverRoof} from './architecture-recovery.js'

// A few quantised rings fold back across a neighbour at a very narrow
// return. Undo just those crossings by reversing the intervening chain.
// No vertices are displaced, added or deleted from the survey.
function untangle(p){
  const n=p.length
  if(n<4||n>144)return
  // A repair is accepted only if it strictly shortens the crossed edges.
  let repairs=0
  again:while(repairs<8){
    for(let i=0;i<n-2;i++){
      const a=p[i],d=p[i+1],dx=d[0]-a[0],dz=d[1]-a[1]
      const stop=i===0?n-1:n
      for(let j=i+2;j<stop;j++){
        const c=p[j],k=p[(j+1)%n]
        const u=dx*(c[1]-a[1])-dz*(c[0]-a[0])
        const v=dx*(k[1]-a[1])-dz*(k[0]-a[0])
        if(u*v>1e-8)continue
        const x=k[0]-c[0],z=k[1]-c[1]
        const r=x*(a[1]-c[1])-z*(a[0]-c[0])
        const s=x*(d[1]-c[1])-z*(d[0]-c[0])
        if(r*s>1e-8||u*v>=-1e-8&&r*s>=-1e-8)continue
        if(Math.hypot(dx,dz)+Math.hypot(x,z)<=Math.hypot(a[0]-c[0],a[1]-c[1])+Math.hypot(k[0]-d[0],k[1]-d[1])+.000001)continue
        for(let l=i+1,h=j;l<h;l++,h--){
          const q=p[l];p[l]=p[h];p[h]=q
        }
        repairs++
        continue again
      }
    }
    break
  }
}

export function corners(r,s){
  const p=[]
  for(let i=0;i<r.length;i+=2){
    const x=s.x+r[i]*.1,z=s.z+r[i+1]*.1
    if(!p.length||Math.abs(x-p.at(-1)[0])+Math.abs(z-p.at(-1)[1])>.01)p.push([x,z])
  }
  if(p.length&&p.at(-1)[0]===p[0][0]&&p.at(-1)[1]===p[0][1])p.pop()
  untangle(p)
  let area=0
  for(let i=0,j=p.length-1;i<p.length;j=i++)area+=p[j][0]*p[i][1]-p[j][1]*p[i][0]
  if(area>0)p.reverse()
  return p
}
export function edges(p){
  const out=[]
  for(let i=0;i<p.length;i++){
    const [x,z]=p[i],[u,v]=p[(i+1)%p.length]
    const dx=u-x,dz=v-z,w=Math.hypot(dx,dz)
    if(w<.068)continue
    out.push({x,z,u,v,w,nx:-dz/w,nz:dx/w,cx:(x+u)*.5,cz:(z+v)*.5,yaw:Math.atan2(-dz,dx)})
  }
  return out
}
export function ridge(p,lines,style){
  let longest=0,c=1,s=0
  for(const a of lines){
    if(a.w<.91*longest)continue
    let limit=0
    for(const q of lines)if(Math.abs(q.nx*a.nx+q.nz*a.nz)>.989)limit+=q.w
    if(a.w+.12*limit>longest){
      longest=a.w+.12*limit;c=a.nz;s=-a.nx
    }
  }
  let xmin=Infinity,xmax=-Infinity,zmin=Infinity,zmax=-Infinity
  for(const [x,z] of p){
    const u=x*c+z*s,v=z*c-x*s
    xmin=Math.min(xmin,u);xmax=Math.max(xmax,u)
    zmin=Math.min(zmin,v);zmax=Math.max(zmax,v)
  }
  if(xmax-xmin<zmax-zmin){
    ;[c,s]=[-s,c]
    ;[xmin,xmax,zmin,zmax]=[zmin,zmax,-xmax,-xmin]
  }
  const d=Math.max(.1,zmax-zmin)
  const span=style===3?d:d*.5
  const planes=style===0?[[0,0,0]]:[
    [-s/span,c/span,-zmin/span],
    ...(style===3?[]:[[s/span,-c/span,zmax/span]]),
    ...(style===1||style===4?[[c/span,s/span,-xmin/span],[-c/span,-s/span,xmax/span]]:[])
  ]
  return {c,s,planes,span,xmin,xmax,zmin,zmax}
}
function riseAt(planes,wall,pitch){
  return (x,z)=>{
    let h=1
    for(const [a,k,d] of planes)h=Math.min(h,a*x+k*z+d)
    return wall+pitch*clamp(h,0,1)
  }
}

// A low lean-to or carport can determine the survey's overall lower roof
// quantile on a steep section. Keep the measured ridge height. If no fitted
// roof plane survived and its use as an eave would give a near-vertical
// roof, restore the wall below a plausible main pitch instead.
export function houseWall(r,outline,lines){
  const wall=r[3]*.1,rise=r[4]*.1-wall
  if(rise<2.76||!r[8]||r[12]?.length>=6||r[6]===9)return wall
  const {span}=ridge(outline,lines,r[8])
  if(span<1.62||rise<=span*.861)return wall
  const fallback=Math.min(span*.733,3.662)
  const weight=clamp((rise/span-.861)/.241,0,1)
  return wall+(rise-fallback)*weight
}

// Ancillary garages are a different case from subdivided houses. The
// upper quantile often includes a neighbouring house or tree several
// metres taller. Only adjust unmeasured single-storey gables steeper
// than 57 degrees and over 4.9 m high. Keep the eave and all corners.
export function shedHeight(wall,rise,outline,lines){
  if(rise<24||wall+rise<49||wall<21||wall>52||lines.length<3)return null
  const {span}=ridge(outline,lines,2)
  if(span<.536||span>=4||rise<=span*15.4)return null
  return .1*wall+clamp(span*.312,.236,1.679)
}
export function housePeak(r,outline,lines){
  const peak=r[4]*.1
  if(r[6]!==9||r[7]!==1||r[8]!==2||r[12]?.length||r[10]?.length||r[11]?.length||r[15]===false)return peak
  return shedHeight(r[3],Math.min(69,r[4]-r[3]),outline,lines)??peak
}

// The survey eave is a low height quantile inside the roof. A fitted
// plane often continues down a further 20–40 cm to the drip line. Allow
// that continuation without moving any ridge or taking the headroom of
// a low storey. This removes broad horizontal shelves on measured hips.
export function eaveDrop(r){
  if(!r[12]?.length||r[11]?.length||r[0]< -100000000000||
     r[6]!==1&&r[6]!==2||!r[8]||r[7]<1||r[7]>3)return 0
  const wall=r[3]*.1,n=r[7]
  return clamp(wall-2.38*n-.186,0,clamp(.178+(wall-2.78*n)*.24,.15,.416))
}

// Minimum eave of the current wall, not the lowest level of a different
// wing of the building. Include all valleys between the endpoints.
export function edgeLevel(e,skin){
  const base=skin.wall
  if(!skin.style)return base
  let low=Math.min(skin(e.x,e.z),skin(e.u,e.v))
  if(low<base+.027)return base
  if(skin.bends){
    e.pitchBreaks=skin.bends(e)
    for(let i=1;i<e.pitchBreaks.length-1;i++){
      const t=e.pitchBreaks[i]
      low=Math.min(low,skin(e.x+(e.u-e.x)*t,e.z+(e.v-e.z)*t))
    }
  }
  return Math.max(base,low)
}

// Return wall-relative height at an opening in a gable end. This uses
// roof geometry only and does not require any worker batches.
export function openingHeight(m,lines){
  const r=recoverRoof(m.r),peak=r[4]*.1
  const outline=lines.map(e=>[e.x,e.z])
  const parts=tierRecord(m,outline)
  if(parts)return tierHeight(parts,outline)
  const cap=setbackRecord(m,outline)
  if(cap)return setbackHeight(cap,outline)
  const wall=houseWall(r,outline,lines)
  if(!r[8]||peak<=wall+.18)return ()=>wall
  if(r[12]?.length>=6&&!r[11]?.length)return measuredHeight(r[12],outline,wall,eaveDrop(r))
  return riseAt(ridge(outline,lines,r[8]).planes,wall,clamp(peak-wall,.24,6.85))
}
function clip(triangle,a,b){
  const out=[]
  const nx=a[0]-b[0],nz=a[1]-b[1],d=a[2]-b[2]
  let p=triangle.at(-1),r=p[0]*nx+p[1]*nz+d
  for(const q of triangle){
    const t=q[0]*nx+q[1]*nz+d
    if((t<0)!==(r<0)){
      const f=r/(r-t)
      out.push([p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f])
    }
    if(t<=0)out.push(q)
    p=q;r=t
  }
  return out
}
function miter(a,b){
  const scale=1/Math.max(.56,1+a.nx*b.nx+a.nz*b.nz)
  return [(a.nx+b.nx)*scale,(a.nz+b.nz)*scale]
}
export function eaveCorners(lines){
  for(let i=0;i<lines.length;i++){
    const e=lines[i]
    e.left=miter(lines[(i+lines.length-1)%lines.length],e)
    e.right=miter(e,lines[(i+1)%lines.length])
  }
}
const value=(f,x,z)=>f[0]*x+f[1]*z+f[2]
function breaks(e,planes){
  const cuts=[0,1]
  for(let i=0;i<planes.length;i++)for(let j=i+1;j<planes.length;j++){
    const p=planes[i],q=planes[j]
    const a=value(p,e.x,e.z)-value(q,e.x,e.z)
    const c=value(p,e.u,e.v)-value(q,e.u,e.v)
    if(a*c>=0)continue
    const t=a/(a-c),x=e.x+t*(e.u-e.x),z=e.z+t*(e.v-e.z)
    const y=value(p,x,z)
    if(planes.some(f=>value(f,x,z)<y-.0001))continue
    if(cuts.every(k=>Math.abs(t-k)*e.w>.002))cuts.push(t)
  }
  return cuts.sort((a,c)=>a-c)
}
export function roof(b,outline,voids,lines,wall,peak,style,colour,detail,skin='roof',survey=null,source=outline,drop=0,native=null){
  if(peak<=wall+.18)style=0
  const pitch=style===0?0:clamp(peak-wall,.24,6.85)
  const basis=ridge(outline,lines,style)
  const {c,s,planes,span}=basis
  const height=riseAt(planes,wall,pitch)
  const vec=p=>p.map(([x,z])=>new T.Vector2(x,z))
  const inner=voids.filter(p=>p.length>2)
  const idx=T.ShapeUtils.triangulateShape(vec(outline),inner.map(vec))
  const all=outline.concat(...inner)
  const ox=outline[0][0],oz=outline[0][1]
  const material=skin==='roof'?'archIron':skin
  const scale=skin==='panTiles'?1:skin==='archDeck'?3.12:.615
  const stretch=Math.hypot(span,pitch)/span
  Object.assign(height,{basis,planes,style,colour,skin,wall,peak:wall+pitch})
  if(b.level<3)eaveCorners(lines)
  if(style&&survey?.length>=6&&!inner.length)
    return measuredRoof(b,survey,outline,idx,wall,basis,colour,detail,skin,style,source,drop,native)
  // The main triangles and the projecting cover share one projection
  // per pitch. This also preserves a surveyed rib axis on a roof that
  // has a measured finish but no recovered ridge set.
  const projections=planes.map((_,face)=>{
    const tx=face<2?c:-s,tz=face<2?s:c
    const run=(face%2?-stretch:stretch)*(face<2?1:-1)
    return native?nativeProjection(native,tx,tz,run):
      (x,z)=>[(x*tx+z*tz)/scale,(z*tx-x*tz)*run/scale]
  })
  if(style&&b.level<2&&!inner.length&&pitch<span*.9&&(skin==='roof'||skin==='panTiles')){
    height.eaveCover={x0:ox,z0:oz,material,regular(x,z){
      let face=0
      for(let k=1;k<planes.length;k++)if(value(planes[k],x,z)<value(planes[face],x,z))face=k
      const f=planes[face]
      return {uv:projections[face],n:{x:-f[0]*pitch/stretch,y:1/stretch,z:-f[1]*pitch/stretch}}
    }}
  }
  const trim=style&&b.level<3?flashing(colour,skin==='panTiles',1.049):null
  for(const triple of idx){
    const original=triple.map(i=>all[i])
    for(let face=0;face<planes.length;face++){
      let p=original
      for(let j=0;j<planes.length&&p.length>=3;j++)if(j!==face)p=clip(p,planes[face],planes[j])
      if(p.length<3)continue
      const project=projections[face]
      const uv=([x,z])=>project(x-ox,z-oz)
      const point=([x,z])=>[x,height(x,z),z]
      if(trim){
        // Folded capping follows the exact ridge and hip segments, including
        // the ends of gables where the old fixed sampling left daylight.
        for(let i=0;i<p.length;i++){
          const a=p[i],d=p[(i+1)%p.length]
          if(Math.hypot(a[0]-d[0],a[1]-d[1])<.047)continue
          const plane=planes[face]
          for(let j=face+1;j<planes.length;j++){
            if(Math.abs(value(plane,...a)-value(planes[j],...a))>.00001||
               Math.abs(value(plane,...d)-value(planes[j],...d))>.00001)continue
            fold(b,point(a),point(d),skin==='panTiles',trim,height)
            break
          }
        }
      }
      for(let i=2;i<p.length;i++){
        const a=p[0],k=p[i],m=p[i-1]
        if(Math.abs((k[0]-a[0])*(m[1]-a[1])-(k[1]-a[1])*(m[0]-a[0]))<1e-6)continue
        b.face(material,colour,point(a),point(k),point(m),null,[...uv(a),...uv(k),...uv(m)])
      }
    }
  }
  return height
}
export function pitchStations(e,h,header){
  const w=e.w
  let split=e.pitchBreaks??(h.bends?h.bends(e):breaks(e,h.planes))
  // A door near the low end of a raking fascia may fit the actual
  // gable but intersect the standard 198 mm board. Taper only the
  // board return over the jambs. The surveyed roof stays continuous.
  if(header){
    split=split.slice()
    for(const side of [-1,1])for(const width of [header.half,header.half+.267]){
      const t=.5+(header.x+side*width)/w
      if(t>0&&t<1&&split.every(k=>Math.abs(t-k)*w>.016))split.push(t)
    }
    split.sort((a,b)=>a-b)
  }
  return split
}
export function fascia(b,e,y,h,col,trim,enable,flat=false,lining='plaster',depth=null,home=null,header=null,course=null,water=null,eaves=null){
  const {w,nx,nz}=e
  const split=eaves?.cuts??pitchStations(e,h,header),heads=eaves?.heads
  const over=depth??(flat?.063:.264)
  const at=i=>{
    const t=split[i]
    const point=eaves?.points?.[i]??rimPoint(e,h,over,t,enable&&!flat)
    const {y,outer}=point
    let bottom=flat?.147:.198
    if(header&&t>0&&t<1){
      const alpha=clamp(1-(Math.abs((t-.5)*w-header.x)-header.half)/.267,0,1)
      const slim=clamp(Math.min(y,outer)-header.top,.034,bottom)
      bottom+=alpha*(slim-bottom)
    }
    point.bottom=bottom
    return point
  }
  const pitched=enable&&!flat&&over>.16&&h.eaveCover
  let a=at(0),previous
  for(let i=1;i<split.length;i++){
    const d=at(i)
    if(a.y>y+.001||d.y>y+.001){
      const l=split[i-1]*w,r=split[i]*w
      const physical=home&&lining==='siding'&&!b.level&&gableLaps(b,e,l,r,a.y,d.y,y,home,col)
      if(!physical){
        const scale=lining==='batten'||lining==='archBrick'?1:.5
        const first=course?.first??0,span=course?.span??3.4
        const uv=lining==='siding'?[first,l/2.4,first,r/2.4,first+(d.y-y)/span,r/2.4,first+(a.y-y)/span,l/2.4]:
          [l*scale,0,r*scale,0,r*scale,(d.y-y)*scale,l*scale,(a.y-y)*scale]
        b.face(enable&&b.level<2?lining:'far',col,[a.x,y-.013,a.z],[d.x,y-.013,d.z],[d.x,d.y,d.z],[a.x,a.y,a.z],uv,[.972,.972,.748,.748])
      }
    }
    if(enable){
      const H=flat?.131:0
      h.flashing??=flashing(h.colour,h.skin==='panTiles',1.014)
      const tapered=heads&&lintelReturn(b,trim,a,d,split[i-1],split[i],heads,H)
      if(!tapered){
        b.face('paint',trim,[a.x,a.y-a.bottom,a.z],[d.x,d.y-d.bottom,d.z],
          [d.u,d.outer-d.bottom,d.v],[a.u,a.outer-a.bottom,a.v],null,[.226,.226,.672,.672])
        // Above a recessed shopfront the wall starts at the ceiling.
        // Return the back of the fascia up to the measured roof slope.
        if(e.exposedHeel)b.face('paint',trim,[d.x,d.y-d.bottom,d.z],[a.x,a.y-a.bottom,a.z],
          [a.x,a.y,a.z],[d.x,d.y,d.z],null,[.226,.226,.38,.38])
        b.face('paint',trim,[a.u,a.outer-a.bottom,a.v],[d.u,d.outer-d.bottom,d.v],
          [d.u,d.outer+H,d.v],[a.u,a.outer+H,a.v],null,[.48,.48,.739,.739])
      }
      if(!pitched||!pitchedEave(b,e,a,d,h)){
        b.face('paint',h.flashing,[a.u,a.outer+H,a.v],[d.u,d.outer+H,d.v],
          [d.x,d.y+H+.007,d.z],[a.x,a.y+H+.007,a.z],null,[.76,.76,1,1])
      }
      if(pitched&&h.eaveCover.wings&&previous&&a.y>Math.max(previous.y,d.y)+.033)vergeCap(b,e,a,h)
      if(flat){
        b.face('paint',h.flashing,[a.x,a.y-.016,a.z],[a.x,a.y+H+.007,a.z],
          [d.x,d.y+H+.007,d.z],[d.x,d.y-.016,d.z],null,[.321,.79,.79,.321])
      }
      if(b.level<2&&!flat&&(!water||over>.087)){
        const dh=Math.abs(d.y-a.y)
        const gutter=water?catchment(a,d,header):dh<.126&&(!header||dh<(split[i]-split[i-1])*w*.065)
        if(gutter){
          gutterRun(b,e,a,d,i===1,i+1===split.length,h.flashing,!!home,water)
        }else if(!b.level){
          // Keep the cover strip within the shallower fascia board.
          const size=Math.min(tapered?.036:.061,.67*Math.min(a.bottom,d.bottom))
          const drop=tapered?.184:.56
          b.line(a.u+nx*.031,a.outer-a.bottom*drop,a.v+nz*.031,
            d.u+nx*.031,d.outer-d.bottom*drop,d.v+nz*.031,size,.073,trim)
        }
      }
    }
    previous=a
    a=d
  }
}
