// AT Transport Design Manual, Public Transport – Rail Infrastructure,
// figs 22–23. Two rows of 300 mm warning tiles, set back from the flight.
// A route can finish over a platform, a sloping deck, a subway mouth or a
// hole. Fit to the surface supporting each corner, never to the DTM below.
import {connectionAt,connections} from './station-routes.js'
import {platformAt,section,surface} from './station-index.js'
import {platformSlot,slotCentre} from './station-suburbs.js'
import {layout} from './station-layout.js'

const sets=new Map()
// The contact surface is a pair of triangles per half platform.
// Bilinear interpolation alone can put the edge of a tile a centimetre
// above one of those triangles where the cross-fall changes sign.
function platformSkin(p,slot){
  const {strip:s,u,v}=p
  const rows=s.rows
  let i=1
  while(i+1<rows.length&&rows[i][0]<u)i++
  let l=rows[i-1][0],r=rows[i][0]
  if(slot)for(const at of [slot.l,slot.r]){
    if(at>l&&at<=u)l=at
    if(at<r&&at>u)r=at
  }
  if(r-l<.00001)return p.y
  const a=section(s,l),b=section(s,r),t=(u-l)/(r-l)
  let left=a.a,right=b.b
  if(slot&&l>=slot.l&&r<=slot.r){
    const k=slot.w*.5+.036
    if(v<slotCentre(slot,u))right=slotCentre(slot,r)-k
    else left=slotCentre(slot,l)+k
  }else if(s.island){
    if(v<(p.a+p.b)*.5)right=(b.a+b.b)*.5
    else left=(a.a+a.b)*.5
  }
  const y=surface(a,left)*(1-t)+surface(b,right)*t
  const d=v-(left*(1-t)+right*t)
  const start=d>0?a:b
  return y+d*(start.by-start.ay)/(start.b-start.a)
}
function restAt(x,z,h){
  const a=connectionAt(x,z,h)
  if(a?.route){
    const r=a.route
    if(r.count||r.indoor||r.hidden||r.wood||r.void||Math.abs(a.y-h)>.117)return
    if(a.blocked&&!r.centreRail)return
    // The collision solver has a small overlap to make joins walkable.
    // A rigid warning slab must fit the physical edge, without that margin.
    const u=x-r.x,v=z-r.z
    const d=u*r.tx+v*r.tz,t=v*r.tx-u*r.tz
    const l=r.miter?t*r.miter[0]:0,b=r.span+(r.miter?t*r.miter[1]:0)
    if(d<l+.002||d>b-.002||Math.abs(t)>r.half-.002)return
    return {support:r,y:a.y+(r.miter?0:.005)}
  }
  if(a?.blocked)return
  const p=platformAt(x,z,h)
  if(!p||p.strip.enclosed||Math.abs(p.y-h)>.087)return
  const {strip:s,u,v}=p
  if(s.low&&v<p.a+1.066||s.high&&v>p.b-1.066)return
  const slot=platformSlot(s)
  if(slot&&u>slot.l&&u<slot.r&&Math.abs(v-slotCentre(slot,u))<slot.w*.5+.045)return
  for(const [l,a,w,d] of layout(s).hits){
    if(Math.abs(u-l)<w+.047&&Math.abs(v-a)<d+.047)return
  }
  return {support:s,y:platformSkin(p,slot)}
}
function overlap(a,b){
  if(Math.abs(a.y-b.y)>.15||Math.hypot(a.x-b.x,a.z-b.z)>a.w+b.w+1)return false
  for(const {q} of [a,b])for(const side of [0,1]){
    const dx=side?-q.tz:q.tx,dz=side?q.tx:q.tz
    const span=r=>Math.abs(r.q.tx*dx+r.q.tz*dz)*.298+Math.abs(r.q.tx*dz-r.q.tz*dx)*r.w
    if(Math.abs(dx*(a.x-b.x)+dz*(a.z-b.z))>span(a)+span(b))return false
  }
  return true
}

function fit(q,end,placed){
  const sign=end?1:-1,h=end?q.y+q.rise:q.y
  const k=q.miter?.[end]||0
  const site=(d,v)=>{
    const u=(end?q.span:0)+d*sign+v*k
    const x=q.x+q.tx*u-q.tz*v,z=q.z+q.tz*u+q.tx*v
    const hit=restAt(x,z,h)
    return hit&&{...hit,x,z,u,v}
  }
  const centre=site(.6,0)
  if(!centre)return
  const r=centre.support
  // A short intermediate landing needs one mat, clear of both risers.
  const mid=r.span&&r.span<1.8&&r.span>=1.2&&Math.abs(r.tx*q.tx+r.tz*q.tz)>.998?r.span*.5:.6
  const dist=[mid-.30,mid,mid+.30]
  for(let n=Math.floor((q.width-.171)/.30);n>=3;n--){
    const w=n*.15
    const grid=dist.map(d=>[-w,-w*.5,0,w*.5,w].map(v=>site(d,v)))
    if(grid.some(row=>row.some(p=>!p||p.support!==r)))continue
    const mat={...grid[1][2],q,end,w,grid}
    if(placed.some(a=>overlap(a,mat)))continue
    // A discontinuity or a severe cross-fall can leave a corner off the
    // slab even when each of the four outer vertices is at ground grade.
    let err=0
    for(let i=0;i<2;i++){
      const j=i*2
      const a=grid[0][j],b=grid[0][j+2],c=grid[2][j+2],t=grid[2][j]
      const pairs=[[a,b,0,j+1],[b,c,1,j+2],[c,t,2,j+1],[t,a,1,j],[a,c,1,j+1]]
      for(const [l,d,u,v] of pairs)err=Math.max(err,Math.abs((l.y+d.y)*.5-grid[u][v].y))
    }
    if(err>.0032)continue
    mat.residual=err
    placed.push(mat)
    return mat
  }
}

export function warningPads(q){
  if(!q.count&&!q.tactile||q.escalator||q.hidden)return
  let pads=sets.get(q.s.name)
  if(!pads){
    const placed=[]
    sets.set(q.s.name,pads=new Map())
    for(const f of connections){
      if(f.s.name!==q.s.name||!f.count&&!f.tactile||f.escalator||f.hidden)continue
      const ends=f.count?[0,1]:[0]
      const parts=ends.map(k=>fit(f,k,placed)).filter(Boolean)
      if(parts.length)pads.set(f,parts)
    }
  }
  return pads.get(q)
}
export function approachWarning(b,q){
  if(b.level>1)return
  for(const {grid,x,z,w,end} of warningPads(q)||[]){
    if(!b.covers(x,z))continue
    b.at(q.x,0,q.z,q.yaw,()=>{
      for(const i of [0,2]){
        const a=end?0:2,c=2-a
        const pts=[grid[a][i],grid[a][i+2],grid[c][i+2],grid[c][i]]
        const uv=pts.flatMap(({v},j)=>[v+w,j<2?.30001:.89999])
        b.face('tactile',0xebb73d,...pts.map(p=>[p.u,p.y+.0054,p.v]),uv)
      }
    })
  }
}
