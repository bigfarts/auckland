import {arcades,storeys} from './architecture-arcades.js'
import {retailWalk} from './architecture-walk.js'
import {registeredFront} from './architecture-survey-plan.js'
import {facade} from './architecture-survey-wall.js'
import {cutPanels} from './architecture-survey-panels.js'
import {observedScheme,upperOpenings,lowerOpenings,officeScreen,skylights,streetTrim,fasciaSigns,relief} from './architecture-survey-detail.js'

// Everything here uses metres along an original ring edge. Project the
// loaded roof and the street-level collision plan onto that same axis.
const along=(e,x,z)=>(x-e.x)*e.nz-(z-e.z)*e.nx
const depth=(e,x,z)=>(e.x-x)*e.nx+(e.z-z)*e.nz
const changed=(e,s)=>Math.hypot(e.x-s.x,e.z-s.z)+Math.hypot(e.u-s.u,e.v-s.v)>.002

function floorOf(b,e,s,base){
  return Math.min(base,...[e,s].flatMap(a=>[
    b.ground(a.x,a.z),b.ground(a.cx,a.cz),b.ground(a.u,a.v)]))-.675
}

// Retain the original measured storefront products, signs, entrances and
// rising thresholds under the independently reconstructed upper walls.
function shop(b,s,p,front,ground,cap){
  if(front&&front.units.length){
    b.at(s.cx,p.base,s.cz,s.yaw,()=>storeys(b,s,p,front,p.base,ground-p.base,cap-p.base))
  }else{
    const w=facade(b,s,p)
    w.fill(0,s.w,ground,cap)
  }
}

function ceiling(b,e,s,a,c,x,z,y0,y1){
  const point=(u,v)=>[e.x+e.nz*u,v,e.z-e.nx*u]
  const side=(u,v)=>[s.x+s.nz*u,v,s.z-s.nx*u]
  const l=point(a,y0),r=point(c,y1),A=side(x,y0),C=side(z,y1)
  if(Math.hypot(A[0]-l[0],A[2]-l[2])>.002)b.face('paint',0xbebbb2,r,l,A)
  if(Math.hypot(C[0]-r[0],C[2]-r[2])>.002)b.face('paint',0xbebbb2,r,A,C)
}

// Use the topological roof cuts, not the footprint or the virtual camera
// plane, for the upper face. A doorway or window can straddle two steps
// of a canopy. Combine their collinear runs before cutting the reveal.
function tiers(b,e,p,q,roof,holes,handled){
  const min=Math.min(...holes.map(f=>f.sill))
  const max=Math.max(...holes.map(f=>f.head))
  const runs=[]
  for(const s of roof.steps){
    if(s.nx*e.nx+s.nz*e.nz<.99999||Math.max(s.y0,s.y1)<min||
       Math.min(s.low0,s.low1)>max)continue
    const d=depth(e,s.cx,s.cz)
    if(Math.abs(d-q.inset)>.076)continue
    const a=along(e,s.x,s.z),c=along(e,s.u,s.v)
    if(c<0||a>e.w)continue
    runs.push({a,b:c,d,s,low0:s.low0,low1:s.low1,y0:s.y0,y1:s.y1})
  }
  runs.sort((s,t)=>s.a-t.a)
  let count=0
  for(let j=0;j<runs.length;){
    const first=runs[j++],parts=[first]
    while(j<runs.length&&Math.abs(parts.at(-1).b-runs[j].a)<.0015&&
          Math.abs(first.d-runs[j].d)<.002)parts.push(runs[j++])
    const left=first.a,right=parts.at(-1).b
    if(!holes.some(f=>f.l>left-.025&&f.r<right+.025))continue
    const w=facade(b,e,p,first.d)
    count+=cutPanels(w,q,parts,holes,true).length
    relief(w,q,left,right)
    for(const r of parts)handled.add(r.s)
  }
  return count>0
}

function facadeRun(b,e,s,p,q,roof,front,ground,handled){
  const w0=facade(b,e,p)
  const upper=upperOpenings(q)
  const tier=q.inset&&tiers(b,e,p,q,roof,upper,handled)
  const l=along(e,s.x,s.z),r=along(e,s.u,s.v)
  const d=depth(e,s.cx,s.cz)
  const w=facade(b,e,p,d)
  const sites=front?.units.map(t=>({...t,t:t.t+(l+r)*.5}))??[]
  const units=sites.slice()
  const parts=roof.runs(e).map(a=>({...a,low0:ground,low1:ground}))
  if(!parts.length)return
  streetTrim(w0,q)
  const low=Math.min(...parts.map(a=>Math.min(a.y0,a.y1)))
  let cap=low
  const office=tier&&q.lobby
  if(office&&!units.length){
    // At the coarsest street level, arcades() omits individual
    // businesses. Keep the measured bay spacing in the lower wall.
    const n=Math.max(1,Math.round((r-l)/q.lobby[3])),width=(r-l)/n
    for(let j=0;j<n;j++){
      const t=l+width*(j+.5),[x,,z]=w.pos(t,0,.27)
      units.push({t,w:width,grade:b.ground(x,z)})
    }
  }
  if(tier){
    // The external roof edge is the thin lip of the canopy, not a
    // ground-to-roof wall hiding the entire shop or entry under it.
    for(const g of parts){
      const {a,b:c,y0,y1}=g
      g.y0-=.211;g.y1-=.211
      w0.poly([[a,g.y0],[c,g.y1],[c,y1],[a,y0]],p.trim,0,'paint')
      ceiling(b,e,s,a,c,a<.001?0:a-l,c>e.w-.001?s.w:c-l,g.y0,g.y1)
      if(!b.level&&c-a>.6)b.line(...w0.pos(a,g.y0+.055,.015),...w0.pos(c,g.y1+.055,.015),.063,.071,p.frame)
    }
    cap=low-.211
    skylights(w0,q)
    if(!q.ground&&!office){
      const h=Math.min(cap,Math.max(p.base,...sites.map(u=>u.grade))+3.492)
      shop(b,s,p,front&&{...front,depth:0},ground,h)
      for(const g of parts)g.low0=g.low1=h
    }
  }else if(changed(e,s)){
    // An inset upper face under a projecting cornice.
    for(const g of parts)ceiling(b,e,s,g.a,g.b,g.a<.001?0:g.a-l,g.b>e.w-.001?s.w:g.b-l,g.y0,g.y1)
  }
  parts[0].a=l
  parts.at(-1).b=r
  // A low neighbouring shop can share a single cadastral edge with a
  // taller photographed wing. Preserve its tenants and original frontage.
  if(q.plane[0]>5&&q.ground&&sites.length){
    const before=units.filter(t=>t.t<q.plane[0])
    const boundary=before.at(-1)
    if(boundary&&before.length<units.length){
      const end=boundary.t+boundary.w*.5
      const h=Math.min(cap,Math.max(...before.map(u=>u.grade))+3.423)
      const c=(end+l)*.5
      shop(b,{...s,cx:e.x+c*e.nz-d*e.nx,cz:e.z-c*e.nx-d*e.nz,w:end-l},p,
        {...front,units:before.map(u=>({...u,t:u.t-c}))},ground,h)
      units.splice(0,before.length)
      const index=parts.findIndex(g=>g.a<end&&g.b>end)
      if(index!==-1){
        const g=parts[index],y=g.y0+(end-g.a)*(g.y1-g.y0)/(g.b-g.a)
        parts.splice(index,1,{...g,b:end,y1:y},{...g,a:end,y0:y})
      }
      for(const g of parts)if(g.b<=end+.001)g.low0=g.low1=h
    }
  }
  const holes=q.ground?lowerOpenings(w,q,units):office?officeScreen(units,q,cap):[]
  if(!tier)holes.push(...upper)
  const panels=cutPanels(w,q,parts,holes,!tier)
  if(!tier)relief(w,q,l,r)
  if(q.ground||office)fasciaSigns(w,q,units,panels)
  return cap
}

export function surveyFrontage(b,m,base,p,roof,lines){
  if(b.level>=3||p.suite)return
  const record=registeredFront(m.r)
  const commercial=p.kind===4||p.kind===5||p.kind===6
  if(!record&&!commercial)return
  const face=record&&observedScheme(record,p)
  if(face&&!p.teaching)p=face
  const walk=retailWalk(m,b.region)
  const street=walk.lines||lines
  const fronts=commercial?arcades(b,m,street,p):new Map()
  const measured=new Set(),risers=new Map(),steps=new Set()
  const heights=[]
  for(let i=0;i<lines.length;i++){
    const e=lines[i],s=street[i],a=fronts.get(s)
    const shifted=changed(e,s)
    if(i!==record?.edge&&!a&&!shifted)continue
    const ground=floorOf(b,e,s,base)
    if(i===record?.edge){
      const y=facadeRun(b,e,s,face,record,roof,a,ground,steps)
      if(y!=null){
        measured.add(e)
        heights[i]=y
        continue
      }
    }
    const runs=roof.runs(e)
    const low=Math.min(...runs.map(g=>Math.min(g.y0,g.y1)))
    const top=Math.max(base,...(a?.units??[]).map(u=>u.grade))
    const cap=Math.min(low-.06,top+3.442)
    if(cap<ground+.046)continue
    shop(b,s,p,a,ground,cap)
    if(shifted)ceiling(b,e,s,0,e.w,0,s.w,cap,cap)
    risers.set(e,cap)
    heights[i]=cap
  }
  if(walk.lines)for(let i=0;i<lines.length;i++){
    const e=lines[i],s=street[i]
    const left=heights[(i+lines.length-1)%lines.length],right=heights[i]
    if(left==null||right==null||Math.abs(right-left)<.002||Math.hypot(e.x-s.x,e.z-s.z)<.002)continue
    b.face('plaster',p.body,[e.x,left,e.z],[s.x,left,s.z],[s.x,right,s.z],[e.x,right,e.z])
  }
  return {measured,risers,steps,wall:p}
}
