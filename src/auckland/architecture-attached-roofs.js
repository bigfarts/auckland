// Roof continuity for long runs of attached dwellings. On a returning
// frontage the planes meet on their actual intersection, leaving a
// straight diagonal join instead of a ridge across the courtyard.
import * as T from '../../vendor/three/three.module.js'
import {shade} from '../mesh.js'
import {roof} from './roofs.js'
import {clamp} from './world.js'
import {rowDepth} from './architecture-attached.js'
import {flashing} from './architecture-crimp.js'
import {structureStamp} from './architecture-plan-stamp.js'
import {crossPitches} from './architecture-terrace-pitches.js'

function planes(parts){
  const runs=[]
  for(const {e,depth} of parts){
    let run=runs.find(a=>a.dir.nx*e.nx+a.dir.nz*e.nz>.933)
    if(!run){
      run={dir:e,nx:0,nz:0,samples:[]}
      runs.push(run)
    }
    run.nx+=e.nx*e.w;run.nz+=e.nz*e.w
    run.samples.push([e.cx,e.cz,depth])
  }
  const factors=[]
  if(runs.length>2)return null
  for(const {nx,nz,samples} of runs){
    const len=Math.hypot(nx,nz)
    const x=nx/len,z=nz/len
    // Regress the front datum against the row axis. On a stair-stepped
    // street this distinguishes a sequence of offset units from an
    // implausibly deep rectangular shed.
    const u=samples.map(([a,b])=>a*z-b*x)
    const v=samples.map(([a,b])=>a*x+b*z)
    const avg=q=>q.reduce((s,a)=>s+a,0)/q.length
    const U=avg(u),V=avg(v)
    let xy=0,xx=0
    for(let j=0;j<u.length;j++){
      xy+=(u[j]-U)*(v[j]-V)
      xx+=(u[j]-U)**2
    }
    const slope=clamp(xy/(xx+2),-.58,.58)
    const front=v.map((a,i)=>a-(u[i]-U)*slope)
    const back=front.map((a,i)=>a-samples[i][2])
    front.sort((a,b)=>a-b);back.sort((a,b)=>a-b)
    const offset=front[Math.floor(.817*front.length)]
    const depth=offset-back[Math.floor(.167*back.length)]
    if(depth<4.86||depth>22.8)return null
    factors.push({a:(slope*z-x)/depth,b:(-slope*x-z)/depth,
      c:(offset-slope*U)/depth,depth:depth/Math.hypot(1,slope)})
  }
  return factors
}

const value=(f,x,z)=>f.a*x+f.b*z+f.c
function split(p,plane){
  const low=[],high=[]
  let prev=p.at(-1),u=value(plane,...prev)
  for(const q of p){
    const v=value(plane,...q)
    if(u<0&&v>0||v<0&&u>0){
      const t=u/(u-v)
      const mid=[prev[0]+t*(q[0]-prev[0]),prev[1]+t*(q[1]-prev[1])]
      low.push(mid);high.push(mid)
    }
    if(v<=0)low.push(q)
    if(v>=0)high.push(q)
    prev=q;u=v
  }
  return [low,high]
}

function mono(b,outline,runs,wall,peak,colour){
  const [a,c]=runs
  const rise=peak-wall
  const level=(x,z)=>Math.max(value(a,x,z),c?value(c,x,z):-Infinity)
  const skin=(x,z)=>wall+clamp(level(x,z),0,1)*rise
  const crossing=c?{a:a.a-c.a,b:a.b-c.b,c:a.c-c.c}:null
  const bends=e=>{
    const cuts=[0,1]
    const cut=(f,d)=>{
      const l=value(f,e.x,e.z)-d,r=value(f,e.u,e.v)-d
      if(l*r>=0)return
      const t=l/(l-r)
      if(cuts.every(v=>Math.abs(v-t)*e.w>.004))cuts.push(t)
    }
    if(crossing)cut(crossing,0)
    for(const f of runs){cut(f,0);cut(f,1)}
    return cuts.sort((l,r)=>l-r)
  }
  Object.assign(skin,{wall,peak,bends,style:3,colour,skin:'roof'})
  const v=outline.map(([x,z])=>new T.Vector2(x,z))
  const indices=T.ShapeUtils.triangulateShape(v,[])
  const [x0,z0]=outline[0]
  const emit=(p,f)=>{
    if(p.length<3)return
    const point=([x,z])=>[x,skin(x,z),z]
    const uv=([x,z])=>{
      x-=x0;z-=z0
      return [(x*f.b-z*f.a)*f.depth/.615,(x*f.a+z*f.b)*Math.hypot(f.depth,rise)/.615]
    }
    for(let i=2;i<p.length;i++){
      const a=p[0],d=p[i],q=p[i-1]
      if(Math.abs((d[0]-a[0])*(q[1]-a[1])-(q[0]-a[0])*(d[1]-a[1]))<1e-6)continue
      b.face('archIron',colour,point(a),point(d),point(q),null,[...uv(a),...uv(d),...uv(q)])
    }
  }
  for(const triangle of indices){
    const p=triangle.map(k=>outline[k])
    const groups=crossing?split(p,crossing).reverse():[p]
    for(let i=0;i<groups.length;i++){
      const f=runs[i],g=groups[i]
      if(g.length<3)continue
      const [eave,slope]=split(g,f)
      emit(eave,f)
      if(slope.length<3)continue
      const [pitch,ridge]=split(slope,{...f,c:f.c-1})
      emit(pitch,f);emit(ridge,f)
    }
  }
  return skin
}

function alongPitch(b,e,skin,colour,profile){
  const cuts=skin.bends?.(e)||[0,.25,.5,.75,1]
  const height=profile?.313:.078
  const paint=b.level===3?0x32393a:shade(colour,.681)
  const pos=t=>{
    const x=e.x+t*(e.u-e.x),z=e.z+t*(e.v-e.z)
    return [x,skin(x,z),z]
  }
  let p=pos(0)
  for(let i=1;i<cuts.length;i++){
    const q=pos(cuts[i])
    if(e.w*(cuts[i]-cuts[i-1])>.023){
      if(profile)b.line(p[0],p[1]+.118,p[2],q[0],q[1]+.118,q[2],.346,.15,colour)
      b.line(p[0],p[1]+height,p[2],q[0],q[1]+height,q[2],profile?.058:.086,.197,paint)
    }
    p=q
  }
}

function seams(b,lines,parts,skin,profile){
  const col=b.level===3?0x525859:flashing(skin.colour,false,1.49)
  const emit=(e,t,dir)=>{
    const n=rowDepth(lines,e,t+dir*.033)
    if(!(n>5.3&&n<18.13))return
    const x=e.x+e.nz*t,z=e.z-e.nx*t
    const end=rowDepth(lines,e,t-dir*.033)
    const w=Math.min(n,end)-.012
    if(w<4.8)return
    alongPitch(b,{x,z,u:x-e.nx*w,v:z-e.nz*w,w},skin,col,profile)
  }
  for(const q of parts){
    if(q.left>.07)emit(q.wall,q.left,1)
    else if(profile&&q.wall.w>3.43)emit(q.wall,.111,1)
  }
}

// Some long housing blocks have repeated transverse ridges even where the
// original survey pass supplied no planes. Prefer any later survey, and
// only restore these fits against the same footprint and roof levels.
export function attachedPitch(r){
  if(r[12]?.length||r[15]===false)return r[12]
  const a=crossPitches[r[0]]
  if(!a||a[1]!==r[3]||a[2]!==r[4]||a[3]!==r[6]||a[4]!==r[7]||
    a[5]!==r[8]||a[0]!==structureStamp(r))return r[12]
  return a[6]
}

export function attachedRoof(b,m,outline,lines,parts,colour,pitch=attachedPitch(m.r)){
  const {h,style}=parts[0]
  const r=m.r,peak=(r[2]+r[4])*.1
  const measured=pitch?.length>=6
  const shallow=style==='metal'&&r[7]>1&&peak>h+.34&&peak-h<1.841&&!measured
  const runs=shallow?planes(parts):null
  const skin=runs?mono(b,outline,runs,h,peak,colour):
    roof(b,outline,[],lines,h,peak,r[8],colour,b.level<2,'roof',pitch)
  if(b.level===3)b.mode=18
  if(runs||!skin.style&&b.level<2)seams(b,lines,parts,skin,!!runs)
  return skin
}
