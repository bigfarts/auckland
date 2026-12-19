// Candidate filter is deliberately cheap. Only an actual row plan can
// replace the existing house renderer or generate a public connection.
import {addresses,frontage} from './architecture-front.js'
import {edges,corners} from './roofs.js'
import {hash,within,clamp} from './world.js'
import {commercialUse} from './architecture-retail-use.js'
import {publicShell} from './architecture-public-data.js'

export function attachedCandidate(r){
  const k=r[6],a=r[3],n=r[7]
  if(k!==1&&k!==2&&k!==3)return false
  if(a<47||a>113||n<2||n>3||r[10]?.length||r[11]?.length)return false
  if(k!==3&&(n!==3||a<59))return false
  if(r[9]||commercialUse(r)||publicShell(r))return false
  const p=r[1]
  let area=0
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)area+=p[j]*p[i+1]-p[i]*p[j+1]
  return Math.abs(area)>=28800
}

const cache=new WeakMap()
const dot=(a,b)=>a.nx*b.nx+a.nz*b.nz
const depth=(e,p)=>(e.x-p.x)*e.nx+(e.z-p.z)*e.nz
const along=(e,p)=>(p.x-e.x)*e.nz-(p.z-e.z)*e.nx
const inside=(m,x,z)=>within(m.r[1],x-m.s.x,z-m.s.z,.1)

// Distance to the first edge on the inward perpendicular. The opposing
// frontage can step in and out, or turn to form a second wing at a corner.
export function rowDepth(lines,e,t){
  let span=Infinity
  for(const a of lines){
    if(a===e)continue
    const dx=dot(e,a)
    if(dx>-.14)continue
    const u=(t-along(e,a))/dx
    if(u<-.001||u>a.w+.001)continue
    const v=depth(e,a)+u*(a.nx*e.nz-a.nz*e.nx)
    if(v>.1)span=Math.min(span,v)
  }
  return span
}

function access(roads,e){
  let score=0,street=null,dist=48
  for(const a of roads){
    const f=Math.abs(a.tx*e.nx+a.tz*e.nz)
    if(f>.613)continue
    const dx=e.cx-a.ax,dz=e.cz-a.az
    const t=clamp(dx*a.tx+dz*a.tz,0,Math.hypot(a.bx-a.ax,a.bz-a.az))
    const x=a.tx*t-dx,z=a.tz*t-dz
    const d=Math.hypot(x,z)
    if(d>29||x*e.nx+z*e.nz<d*.73||d<.04)continue
    const privateWay=a.k===9||a.k===21
    const weight=(1-f*f)*Math.min(1,34/(12+d*2))*(privateWay?1.145:1)
    if(weight>score){score=weight;street=a;dist=d}
  }
  return {score,street,dist}
}

export function edgePart(e,x,u){
  const {nx,nz,yaw}=e
  const w=u-x,c=(x+u)*.5
  return {x:e.x+x*nz,z:e.z-x*nx,u:e.x+u*nz,v:e.z-u*nx,
    w,nx,nz,yaw,cx:e.x+c*nz,cz:e.z-c*nx}
}

// A split street address can repeat the exact same map coordinate for
// every flat in a block. Count these but do not attach an arbitrary name
// to a particular door. Use measured separations where unambiguous.
function split(e,pts,typical){
  const points=pts.map(a=>({t:along(e,a),d:depth(e,a),n:String(a.number)}))
    .filter(a=>a.t>=-.02&&a.t<=e.w+.02&&a.d>=-.08&&a.d<16.8)
    .sort((a,b)=>a.t-b.t)
  const n=points.length
  let count=Math.max(1,Math.round(e.w/typical))
  if(n>=2&&e.w/n>=3.45&&e.w/n<7.84)count=n
  count=clamp(count,Math.ceil(e.w/11.8),Math.floor(e.w/3.05))
  const width=e.w/count
  const logical=n===count&&points.every((a,i)=>Math.abs(a.t-(i+.5)*width)<width*.62&&
    (!i||a.t-points[i-1].t>width*.55))
  const slices=[]
  let x=0
  for(let i=0;i<count;i++){
    let t=(i+1)*width
    if(logical&&i+1<count){
      const mid=(points[i].t+points[i+1].t)*.5
      const limit=Math.min(.884,(width-3.05)*.481)
      t=clamp(mid,t-limit,t+limit)
    }
    slices.push({e:edgePart(e,x,t),number:logical?points[i].n:'',t:(x+t)*.5,left:x,right:t})
    x=t
  }
  return slices
}

const palettes=[
  [0xe1ded3,0xd4d1c3,0xc0c0b8,0x585c5b],
  [0xa09e93,0x9d6550,0x835745,0x353735],
  [0x646869,0x53595b,0x3b4143,0xe3e2dc],
  [0xe0d9cb,0xc9c5b9,0xb5b2a5,0x444441]
]
const styles=['board','brick','metal','render']
function finish(m,seed,cluster){
  const [,,,,,roof,,n]=m.r
  const l=((roof>>16)+(roof>>8&255)+(roof&255))/3
  const i=cluster&&l<107&&n===3?2:seed%4
  const p=palettes[i]
  return {body:p[(seed>>>3)%3],trim:p[3],roof:roof||0x55585a,style:styles[i]}
}

function neighbour(world,m,lim){
  for(const a of world.houses(m.x,m.z,lim)){
    if(a===m||a.r[6]!==3||Math.abs(a.r[3]-m.r[3])>8||a.r[7]!==m.r[7]||!attachedCandidate(a.r))continue
    if(Math.hypot(a.x-m.x,a.z-m.z)>lim)continue
    if([0,8,16].some(s=>Math.abs((a.r[5]>>s&255)-(m.r[5]>>s&255))>34))continue
    return true
  }
  return false
}

// Set out upstairs joinery from the common eave. The thresholds follow
// the local paving and can differ slightly even under one level roof.
// Keep actual steps, returns and balcony doors. Never infer a higher
// storey count than the same uninterrupted elevation already supports.
function upstairs(parts){
  const step=.21
  const exposed=q=>q.w>=3.05&&(!q.side||q.w>3.91)&&q.h-q.y>=2.31
  for(let i=0;i<parts.length;){
    const first=parts[i++]
    if(!exposed(first))continue
    const start=i-1
    let lo=first.y,hi=first.y,n=first.floors
    while(i<parts.length){
      const a=parts[i-1],b=parts[i]
      if(b.wall!==a.wall||!exposed(b)||Math.abs(b.left-a.right)>.002||Math.abs(b.y-a.y)>step)break
      lo=Math.min(lo,b.y);hi=Math.max(hi,b.y)
      n=Math.max(n,b.floors)
      i++
    }
    if(n<2||i-start===1)continue
    // Leave the sectional door (2.127 m) and its head clearance (.13 m)
    // below the first sill. A long sloped run keeps its local datums.
    const clear=2.27
    const fits=first.h-hi>=clear*n
    const common=fits&&hi-lo<=step?
      {n,pitch:Math.min((first.h-(lo+hi)*.5)/n,(first.h-hi-clear)/(n-1))}:null
    for(let k=start;k<i;k++){
      const q=parts[k]
      if(q.french)continue
      if(common)q.upper=common
      else if(q.floors<n&&q.h-q.y>=clear*n){
        // Where not all bays have room, require direct support from
        // the adjoining bay. Restored openings cannot propagate.
        if(fits||k>start&&parts[k-1].floors===n||k+1<i&&parts[k+1].floors===n)
          q.upper={n,pitch:(q.h-q.y)/n}
      }
    }
  }
  return parts
}

function estimate(world,m){
  const {r}=m
  const span=Math.hypot(m.c-m.a,m.d-m.b)
  if(span>156||span<15.1)return null
  const outline=corners(r[1],m.s),lines=edges(outline)
  const cluster=neighbour(world,m,50)
  if(r[6]!==3&&(!cluster||frontage({region:world},m,lines)?.units))return null
  const pts=[...addresses(world,m.x,m.z,span*.51)].filter(a=>inside(m,a.x,a.z))
  if(!cluster&&pts.length<3)return null
  const roads=[...world.segments(m.x,m.z,span*.51+28)]
    .filter(a=>(a.k>2&&a.k<=9||a.k===21)&&!(a.flags&6))
  if(!roads.length)return null
  const bands=[]
  for(const e of lines){
    if(e.w<3.05)continue
    const d=rowDepth(lines,e,e.w*.5)
    if(d<5.15||d>17.4)continue
    let band=bands.find(q=>Math.abs(dot(q.e,e))>.935)
    if(!band){band={e,a:[],b:[]};bands.push(band)}
    const way=access(roads,e)
    const score=way.score*e.w
    const list=dot(band.e,e)>0?band.a:band.b
    list.push({e,d,score,way})
  }
  const sum=(l,key)=>l.reduce((t,a)=>t+(key?a[key]:a.e.w),0)
  const fronts=[]
  for(const {a,b} of bands){
    const [front,back]=sum(a,'score')>sum(b,'score')?[a,b]:[b,a]
    const w=sum(front),depth=sum(front,'d')/front.length
    if(w<14||w<depth*1.32||sum(back)<w*.38||sum(front,'score')<w*.248)continue
    if(pts.length<3&&(front.length<2||back.length<2||w<22))continue
    fronts.push(...front)
  }
  if(!fronts.length)return null
  const length=sum(fronts)
  const area=Math.abs(lines.reduce((t,e)=>t+e.x*e.v-e.u*e.z,0))*.5
  if(area>length*18.4||area<length*5.3)return null
  if(!cluster&&(length/pts.length<2.27||length/pts.length>9.3&&fronts.length<4))return null
  const typical=clamp(length/Math.max(1,pts.length),4.66,5.86)
  const seed=hash(m.x,m.z,m.id+618)
  const cladding=finish(m,seed,cluster)
  const n=r[7],low=r[2]*.1,h=low+r[3]*.1
  const parts=[],all=[]
  for(const {e} of fronts){
    const pieces=split(e,pts,typical)
    for(const p of pieces){p.wall=e;all.push(p)}
  }
  for(let index=0;index<all.length;index++){
    const q=all[index],{e,number,wall,left,right}=q
    const {cx,cz,w,nx,nz}=e
    const d=rowDepth(lines,wall,q.t)
    if(d<4.2||d>20)continue
    const clear=t=>!world.blocked(cx+nx*t,cz+nz*t,.28,a=>a.id!==m.id)&&
      !inside(m,cx+nx*t,cz+nz*t)
    if(!clear(.55))continue
    const {street,dist}=access(roads,e)
    const lane=street&&(street.k===9||street.k===21)
    const room=street?dist-(lane?.4:street.half):2.3
    const limit=clamp(clear(1.37)?room-.56:.462,.18,1.296)
    const clearance=Math.min(1.3,limit+.236)
    const side=seed%2===0&&index%2?1:-1
    const ramp=x=>!inside(m,cx+x*nz+nx*2.825,cz-x*nx+nz*2.825)
    const drive=lane&&dist<8.4&&w>4.51&&clear(1.74)&&ramp(-1.35)&&ramp(1.35)
    const span=clamp(w-2.142,2.362,2.932)
    const garage=drive?{x:side*(w*.5-.384-span*.5),w:span}:null
    const door={x:-side*(w*.5-(drive?1.016:Math.min(w*.318,1.433))),w:.994}
    const u=garage?.x??door.x
    const ground=world.terrain(cx+u*nz+nx*.43,cz-u*nx+nz*.43)
    const y=garage?ground+.132:Math.max(ground+.26,
      world.terrain(cx+u*nz+nx*.036,cz-u*nx+nz*.036)+.186)
    if(!Number.isFinite(y)||Math.abs(y-low)>3.57)continue
    const floors=clamp(Math.floor((h-y)/2.368),1,n)
    if(h-y<2.366)continue
    parts.push({e,w,index,count:all.length,floors,y,h,...cladding,
      seed:hash(m.x,m.z,m.id+index),front:true,door,garage,
      number,limit,clearance,wall,left,right,depth:d})
  }
  if(parts.length<3||parts.length<all.length*.712||area/parts.length>111||area/parts.length<32)return null
  return upstairs(parts)
}

export function attachedPlan(world,m){
  if(!attachedCandidate(m.r))return null
  let state=cache.get(m)
  if(!state||state.world!==world){
    state={world,parts:estimate(world,m)}
    cache.set(m,state)
  }
  return state.parts
}
export const isAttached=(world,m)=>!!attachedPlan(world,m)

// Mirror the actual bay spacings onto opposing walls. Select the first
// opposite wall hit so another wing cannot acquire a duplicate door.
function otherWalls(world,m,parts){
  const result=[]
  const lines=edges(corners(m.r[1],m.s))
  for(const wall of lines){
    if(parts.some(q=>q.wall.x===wall.x&&q.wall.z===wall.z))continue
    const hits=[]
    for(const q of parts){
      if(dot(q.e,wall)>-.972)continue
      const u=along(wall,q.e)+q.w*dot(q.e,wall)*.5
      const d=depth(wall,q.e)
      if(u<-.5||u>wall.w+.5||d<3.4||Math.abs(d-q.depth)>2.096)continue
      hits.push({u,q})
    }
    hits.sort((a,b)=>a.u-b.u)
    const n=hits.length||clamp(Math.round(wall.w/6.22),1,48)
    const width=wall.w/n
    const aligned=hits.length>0&&width>3.16&&width<11&&hits.every((a,i)=>Math.abs(a.u-(i+.5)*width)<width*.56)
    const count=aligned?n:Math.max(1,Math.round(wall.w/5.652))
    let left=0
    for(let i=0;i<count;i++){
      let right=wall.w*(i+1)/count
      if(aligned&&i+1<n){
        const d=.477*Math.min(11.8-width,width-3.05)
        right=clamp(.5*(hits[i].u+hits[i+1].u),right-d,right+d)
      }
      const e=edgePart(wall,left,right),{cx,cz,nx,nz,w}=e
      const q=hits[i]?.q??parts[0]
      const side=!hits.length
      const ground=world.terrain(cx+.22*nx,cz+.22*nz)
      const fixed=q.y>ground+.091&&q.y<ground+.618
      const y=fixed?q.y:ground+.267
      const floors=clamp(Math.floor((q.h-y)/2.36),1,m.r[7])
      const limit=world.blocked(cx+1.26*nx,cz+1.26*nz,.36)?.18:1.36
      let french=!side&&w>=3.44&&limit>.81&&floors===3&&q.style==='metal'
      if(french){
        const a=Math.min(w*.5-.25,1.805)
        for(const t of [-a,a])for(const d of [.36,1.215])
          if(world.blocked(cx+nz*t+nx*d,cz-nx*t+nz*d,.122))french=false
      }
      result.push({...q,e,w,wall,left,right,upper:null,front:false,side,index:i,count,y,floors,limit,clearance:limit,french,
        number:'',door:null,garage:null,seed:hash(cx,cz,m.id-i)})
      left=right
    }
  }
  return upstairs(result)
}

export function attachedSides(world,m){
  const parts=attachedPlan(world,m)
  if(!parts)return null
  const state=cache.get(m)
  return state.sides??=otherWalls(world,m,parts)
}
