// Use the street renderer's sampled boarding edges, shelter joints and
// access plans. Emit only opaque faces into the resident skyline mesh.
// A 60 m cell owns precisely the same intervals when its walkable version
// takes over, including platforms crossing the edge of a 1.2 km page.
import {platforms,stationTrack,groundPoint} from './station-index.js'
import {platformDeck} from './station-deck.js'
import {canopies} from './station-canopy.js'
import {layout,mastHeight,canopyHeight} from './station-layout.js'
import {heritageHouses} from './station-houses.js'
import {connections} from './station-routes.js'
import {trackIndex,trackPoint,TRAM,SERVICE,COVER,TUNNEL,BRIDGE} from './streetscape-track-grade.js'
import {stationHall} from './outlook-station-halls.js'
import {southernOutlook} from './outlook-station-links.js'

const pages=new Map(),access=new Map()
const reach=192
for(const s of platforms){
  if(s.enclosed||s.trench)continue
  const [l,a,r,b]=s.bounds
  for(let i=Math.floor((l-reach)/1200);i<=Math.floor((r+reach)/1200);i++){
    for(let j=Math.floor((a-reach)/1200);j<=Math.floor((b+reach)/1200);j++){
      const k=i*65536+j
      if(!pages.has(k))pages.set(k,[])
      pages.get(k).push(s)
    }
  }
  access.set(s,connections.filter(q=>q.s===s&&!q.hidden&&!q.indoor&&!q.enclosed&&!q.subway))
}
export const stationSheet=(i,j)=>pages.get(i*65536+j)

function stationFrame(b,s,owner){
  const at=([u,y,v])=>[s.x+s.tx*u-s.tz*v,y,s.z+s.tz*u+s.tx*v]
  const panel=(rgb,a,c,e,f)=>b.face('paint',rgb,at(a),at(c),at(e),f&&at(f))
  function line(x,y,z,u,h,v,w,d,rgb){
    b.line(...at([x,y,z]),...at([u,h,v]),w,d,rgb)
  }
  const box=(u,h,v,w,t,d,rgb)=>line(u,h,v-d*.5,u,h,v+d*.5,t,w,rgb)
  function block(u,h,v,w,t,d,wall,top){
    const p=[u-w*.5,h,v-d*.5],q=[u+w*.5,h,v-d*.5]
    const r=[u+w*.5,h,v+d*.5],a=[u-w*.5,h,v+d*.5]
    const above=([x,y,z])=>[x,y+t,z]
    for(const [i,j] of [[p,q],[q,r],[r,a],[a,p]])panel(wall,i,j,above(j),above(i))
    if(top)panel(top,above(p),above(a),above(r),above(q))
  }
  function face(type,rgb,a,c,e,f,uv){
    if(type==='stationDeck'){
      panel(0x27272c,a,c,e,f)
      // Preserve the amber strip on the boarding edge only. On the
      // high edge of an island the deck tessellation runs in reverse.
      const edge=(p,q,w)=>{
        const t=Math.min(1,w/Math.max(.001,Math.abs(q[2]-p[2])))
        return [p[0],p[1]+(q[1]-p[1])*t+.039,p[2]+(q[2]-p[2])*t]
      }
      if(uv[3]===0)[a,c,e,f]=[c,a,f,e]
      for(const [u,v,col] of [[.015,.141,0xb3b0a3],[.44,.856,0x8d6d31],[1.814,2.055,0x826229]]){
        if(Math.min(Math.abs(c[2]-a[2]),Math.abs(e[2]-f[2]))<v)continue
        panel(col,edge(a,c,u),edge(a,c,v),edge(f,e,v),edge(f,e,u))
      }
    }else{
      const col=type==='stationSail'?0xa5a59c:rgb===0xb8b9b2?0x868481:rgb===0xd3d1c6?0x969593:
        type!=='pierFace'?rgb:rgb===0x55575a?0x29282c:rgb===0xbbbab1?0x929288:rgb
      panel(col,a,c,e,f)
    }
  }
  return {level:2,covers:owner,owns:(u,v)=>owner(...groundPoint(s,u,v)),face,panel,line,box,block}
}

function shelters(g,s){
  canopies(g,s)
  const {pieces,roofs}=layout(s)
  for(const roof of roofs)if(roof.sail)for(const f of roof.sail.frames){
    if(f.pillar&&g.owns(f.u,0))g.line(f.u,f.floor,f.post,f.u,f.y-.33,f.post,.185,.208,0x283142)
  }
  for(const p of pieces){
    const {u,v,y,kind}=p
    if(kind==='support'||kind==='mast'){
      if(!g.covers(p.x,p.z))continue
      const h=kind==='mast'?mastHeight+.142:['tree','wing','span','link'].includes(p.style)?2.605:canopyHeight+.06
      g.line(u,y,v,u,y+h,v,.176,.18,0x292e35)
      if(kind==='mast')g.box(u,y+1.887,v,Math.max(2.106,Math.min(3.096,s.title.length*.165+.622)),.43,.173,0x17263b)
    }else if(kind==='screen'&&g.covers(p.x,p.z)){
      const dx=Math.cos(p.yaw)*p.span*.5,dz=-Math.sin(p.yaw)*p.span*.5
      const pt=(k,h)=>[u+k*dx,y+h,v+k*dz]
      g.panel(0x475357,pt(-1,.16),pt(1,.16),pt(1,2.03),pt(-1,2.03))
      g.panel(0x27394e,pt(-1,2.03),pt(1,2.03),pt(1,2.45),pt(-1,2.45))
    }
  }
  for(const m of heritageHouses(s)){
    if(!g.owns(m.u,m.v))continue
    g.block(m.u,m.y-.12,m.v,m.w,m.h+.12,m.d,m.wall)
    const y=m.y+m.h
    const awning=m.awning||[0,0]
    for(let k=0;k<2;k++){
      const z=k?m.b+awning[1]:m.a-awning[0]
      const eave=y-.24*awning[k]
      g.panel(m.roof,[m.l,eave,z],[m.r,eave,z],[m.r,y+m.rise,m.v],[m.l,y+m.rise,m.v])
    }
    for(const x of [m.l,m.r])g.panel(m.wall,[x,y,m.a],[x,y,m.b],[x,y+m.rise,m.v])
  }
}

function route(b,q,owner){
  const n=Math.max(1,Math.ceil(q.span/7.547))
  const step=j=>q.count?Math.round(j*q.count/n)/q.count:j/n
  const point=(t,z,h)=>{
    const inset=t===0?q.miter?.[0]:t===1?q.miter?.[1]:0
    const d=q.span*t+(inset||0)*z
    return [q.x+q.tx*d-q.tz*z,q.y+t*q.rise+(q.crossGrade||0)*z+h,q.z+q.tz*d+q.tx*z]
  }
  const col=q.paved?0x916349:q.wood?0x78614d:0x84807c
  for(let j=0;j<n;j++){
    const l=step(j),r=step(j+1),mid=q.span*(l+r)*.5
    if(r<=l||!owner(q.x+q.tx*mid,q.z+q.tz*mid))continue
    const panel=(z,h,v,k,rgb)=>b.face('paint',rgb,point(l,z,h),point(l,v,k),point(r,v,k),point(r,z,h))
    panel(-q.half,.005,q.half,.005,col)
    for(const z of [-q.half,q.half]){
      panel(z,-.275,z,.005,0x727475)
      if(q.rails&(z<0?1:2))panel(z,.79,z,1.103,q.glass?0x71828c:0x53585a)
    }
    if(q.covered)panel(-q.half,3.02,q.half,3.02,0x92938e)
  }
}

// Continue the ballast and rail heads beyond the boarding line. Sink
// the far ends back into the survey texture over the last 40 metres
// rather than carrying every switch and sleeper on distant pages.
function formation(b,i,j,sites,owner){
  const tracks=trackIndex({i,j,x:i*1200,z:j*1200})
  if(!tracks)return
  function distance(x,z){
    let d=Infinity
    for(const {bounds:[l,a,r,c]} of sites)d=Math.min(d,Math.max(l-x,x-r,a-z,z-c))
    return d
  }
  for(const e of tracks.sections){
    if(e.mask&(TRAM|SERVICE|COVER|TUNNEL)||stationTrack(e))continue
    const n=Math.ceil(e.len/9.584)
    for(let k=0;k<n;k++){
      const a=trackPoint(e,k/n),c=trackPoint(e,(k+1)/n)
      const x=(a.x+c.x)*.5,z=(a.z+c.z)*.5
      if(distance(x,z)>reach-5||!owner(x,z))continue
      for(const p of [a,c])p.y-=Math.max(0,distance(p.x,p.z)-reach+45)*.027
      const point=(p,d,h)=>[p.x+p.nx*d,p.y+h,p.z+p.nz*d]
      function strip(d,h,w,t,rgb){
        b.face('paint',rgb,point(a,d,h),point(c,d,h),point(c,w,t),point(a,w,t))
      }
      strip(-1.279,.137,1.279,.137,0x4b453e)
      for(const side of [-1,1]){
        strip(side*1.279,.137,side*1.719,-.08,0x474340)
        strip(side*.5675-.051,.328,side*.5675+.051,.328,0xa49f91)
        if(e.mask&BRIDGE)strip(side*1.719,-.08,side*1.719,-.832,0x58585a)
      }
    }
  }
}

export function stationOutlook(b,i,j,sites){
  function owner(x,z){
    if(Math.floor(x/1200)!==i||Math.floor(z/1200)!==j)return false
    b.cell(x,z)
    return true
  }
  for(const s of sites){
    const frame=stationFrame(b,s,owner)
    platformDeck(frame,s)
    shelters(frame,s)
    southernOutlook(frame,s)
    stationHall(frame,s)
    for(const q of access.get(s))route(b,q,owner)
  }
  formation(b,i,j,sites,owner)
}
