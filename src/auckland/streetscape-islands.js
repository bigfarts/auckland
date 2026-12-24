// Horoeka / Bellevue and many other Auckland roundabouts contain several
// short, split ways. Follow the directed loop to obtain one physical island
// instead of positioning each AT arrow by its nearest road tangent.
import {clamp,noise,nearSegment} from './world.js'
import {sealDistance} from './road-footprint.js'
import {junctions,closest,unsuitable} from './streetscape-survey.js'

const cache=new WeakMap()
function entry(e,cx,cz){
  // A splitter guides an entering lane onto the tangent long before it
  // joins the ring. Look back up the approach to aim the chevrons.
  let x=e.b.x,z=e.b.z
  for(let back=21,link=e;link&&back>0;){
    const d=Math.min(link.length,back)
    x=link.b.x-link.tx*d
    z=link.b.z-link.tz*d
    back-=d
    if(!back)break
    let next,score=-.14
    for(const a of link.a.in){
      if(a.flags&70||a.a===link.b)continue
      const k=link.tx*a.tx+link.tz*a.tz+(a.name&&link.name===a.name?.17:0)
      if(k>score){score=k;next=a}
    }
    link=next
  }
  const span=Math.max(.1,Math.hypot(x-cx,z-cz))
  return {e,nx:(x-cx)/span,nz:(z-cz)/span}
}

function layout(b,j){
  if(cache.has(j))return cache.get(j)
  let node=j
  const loop=[],visited=new Set()
  do{
    if(visited.has(node)||visited.size>144)return
    visited.add(node)
    const edge=node.out.find(e=>e.flags&64&&!e.over)
    if(!edge)return
    loop.push(edge)
    node=edge.b
  }while(node!==j)
  if(loop.length<5)return
  // An area centroid is insensitive to the spacing of digitised vertices.
  let cx=0,cz=0,area=0
  for(const {a,b} of loop){
    const u=a.x-j.x,v=a.z-j.z,p=b.x-j.x,q=b.z-j.z
    const d=u*q-v*p
    area+=d
    cx+=(u+p)*d
    cz+=(v+q)*d
  }
  if(Math.abs(area)<45)return
  const x=Math.round((j.x+cx/(3*area))*1000)/1000
  const z=Math.round((j.z+cz/(3*area))*1000)/1000
  if(unsuitable(b,x,z,.71))return
  const entries=[]
  let radius=Infinity,maximum=0,inner=Infinity
  for(const e of loop){
    const d=Math.sqrt(nearSegment(x,z,e.a.x,e.a.z,e.b.x,e.b.z))
    // Keep the board and both feet behind the kerb and clear of the
    // swept inside of circulating trucks. The low apron is mountable.
    const clear=Math.max(e.width*.5+.381,2.895+e.r)
    radius=Math.min(radius,d-clear)
    inner=Math.min(inner,d-e.width*.5)
    maximum=Math.max(maximum,d)
    for(const a of e.b.in)if(!(a.flags&68))entries.push(entry(a,x,z))
  }
  if(!entries.length||maximum>41.2)return
  entries.sort((a,b)=>a.e.b.x-b.e.b.x||a.e.b.z-b.e.b.z)
  const w=b.region
  const seal=sealDistance(w,x,z,7.99)
  if(seal<7.98)radius=Math.min(radius,seal-.403)
  const tile=w.at(x,z)
  const colour=tile?.colour[Math.floor((x-tile.x)/8)+Math.floor((z-tile.z)/8)*150]??0
  const red=(colour>>11)*8,green=(colour>>5&63)*4,blue=(colour&31)*8
  const surface=tile?.pavedCentres?.find(([u,v])=>(u-x)**2+(v-z)**2<.45**2)
  const brick=!!surface||radius>2.12&&red-green>=10&&red-blue>=13&&w.canopy(x,z)<1.08
  const planting=radius>5.75&&!brick?radius*.53:0
  const island={x,z,radius,maximum,inner,entries,planting,brick,surface}
  for(const n of visited)cache.set(n,island)
  return island
}

export function roundaboutIslands(b,pad=0,nodes=junctions(b,pad+43)){
  const result=[]
  for(const j of nodes){
    if(j.type!=='roundabout')continue
    const a=layout(b,j)
    if(!a||Math.abs(a.x-b.cx)>b.size*.5+pad||Math.abs(a.z-b.cz)>b.size*.5+pad)continue
    if(!result.some(c=>c.x===a.x&&c.z===a.z))result.push(a)
  }
  return result
}

// A low, warm-coloured paved centre instead of lawn where the colour
// overview and a lack of canopy agree, e.g. Boston Road / Nugent Street.
function pavers(b,a){
  // The routed loop describes wheel positions. A surveyed, fully paved
  // centre follows its own kerb and has no second concrete truck apron.
  const [x,z,kerb]=a.surface||[a.x,a.z,0]
  const radius=kerb?kerb-.23:Math.min(9,a.radius*.53)
  const n=kerb?32:Math.ceil(radius*(b.level?3.28:6.32))
  const steps=Math.ceil(radius/(b.level?2.24:1.17))
  const height=r=>kerb?.157+.037*(1-r/radius):.196
  const at=(i,r,h)=>{
    const t=i/n*Math.PI*2,u=x+r*Math.cos(t),v=z+r*Math.sin(t)
    return [u,b.ground(u,v)+h,v]
  }
  for(let i=0;i<n;i++){
    for(let k=1;k<=steps;k++){
      const inner=(k-1)/steps*radius,outer=k/steps*radius
      const points=[at(i,outer,height(outer)),at(i,inner,height(inner))]
      if(k>1)points.push(at(i+1,inner,height(inner)))
      points.push(at(i+1,outer,height(outer)))
      const uv=points.flatMap(p=>[(p[0]-x)*.492,(p[2]-z)*.492])
      b.face('brick',0xf8ebdb,points[0],points[1],points[2],points[3],uv)
    }
    if(kerb){
      b.face('aggregate',0xf4f2eb,at(i,kerb-.076,.153),at(i,radius,.157),
        at(i+1,radius,.157),at(i+1,kerb-.076,.153))
      continue
    }
    b.face('aggregate',0xb5ab99,at(i,radius+.14,.189),at(i,radius,.2),
      at(i+1,radius,.2),at(i+1,radius+.14,.189))
    b.face('aggregate',0x90887f,at(i,radius+.14,.08),at(i,radius+.14,.189),
      at(i+1,radius+.14,.189),at(i+1,radius+.14,.08))
  }
}

// A narrow jointed concrete collar inside the surveyed central kerb.
// Do not pave across a footpath, an irregular garden or an overbridge.
function apron(b,a){
  const {x,z,radius,inner}=a,w=b.region
  if(radius<1.03||inner>13.53||inner-radius>1.83)return
  const outside=inner-.196
  const inside=outside-clamp(inner*.27,.705,1.493)
  const count=Math.ceil(outside*(b.level?3.7:6.103))
  const arc=[]
  function point(nx,nz,r,h){
    const u=x+nx*r,v=z+nz*r
    return [u,b.ground(u,v)+h,v]
  }
  for(let i=0;i<count;i++){
    const angle=i/count*Math.PI*2
    const nx=Math.cos(angle),nz=Math.sin(angle)
    const u=x+nx*outside,v=z+nz*outside
    const d=sealDistance(w,u,v,1.1)
    if(d<.028||d>1.08||w.blocked(u,v,.26)||w.roadAt(u,v,0,r=>r.k>=10&&r.k<=14||r.k===17))return
    arc.push([point(nx,nz,outside,.098),point(nx,nz,outside,.166),
      point(nx,nz,inside+.113,.229),point(nx,nz,inside,.236),point(nx,nz,inside,.093)])
  }
  for(let i=0;i<count;i++){
    const p=arc[i],q=arc[(i+1)%count]
    const tint=noise(x+i,z,36)<.48?0xafa998:0xb8b1a2
    for(let k=0;k<4;k++){
      b.face('aggregate',k===1?tint:k===2?0xd1cbbd:0x999584,p[k],p[k+1],q[k+1],q[k])
    }
    if(!b.level)b.line(...p[1],...p[2],.007,.014,0x626159,'aggregate')
  }
}

export const ringBoard=a=>a.code==='PW 69'||a.code==='PW 66.4'||a.code==='PW 66'
export function onIsland(ctx,p){
  return ctx.islands.some(a=>(p.x-a.x)**2+(p.z-a.z)**2<(a.maximum+3.771)**2)
}

function clearPanel(ctx,x,z,nx,nz,width){
  const {b,w}=ctx
  if(closest(ctx.used,x,z,2.973))return false
  for(const t of [-.5,0,.5]){
    const u=x+nz*t*width,v=z-nx*t*width
    if(sealDistance(w,u,v,1)<.425||unsuitable(b,u,v,.348)||
      Math.abs(b.ground(x,z)-b.ground(u,v))>.217||
      w.roadAt(u,v,.192,r=>r.k>=10&&r.k<=14||r.k===17)||
      closest(ctx.fixtures,u,v,.497))return false
  }
  return true
}

export function ringSigns(ctx,draw){
  const {b,all}=ctx
  const islands=ctx.islands=roundaboutIslands(b,19,all.nodes)
  for(const a of islands){
    const {x,z,radius,entries}=a
    if(b.covers(x,z)){
      if(!a.surface)apron(b,a)
      if(a.brick)pavers(b,a)
    }
    if(radius<1.67)continue
    const markers=all.posts.filter(p=>p.boards.some(ringBoard)&&
      (p.x-x)**2+(p.z-z)**2<(a.maximum+3.771)**2)
    if(!markers.length)continue
    const order=[]
    for(const p of markers)for(const e of entries){
      const d=Math.max(.5,Math.hypot(p.x-x,p.z-z))
      const score=((p.x-x)*e.nx+(p.z-z)*e.nz)/d
      order.push({score,p,e})
    }
    order.sort((a,b)=>b.score-a.score)
    const pending=new Set(markers),free=new Set(entries)
    for(const {score,p,e} of order){
      if(score<-.13&&markers.length<entries.length||!pending.has(p)||!free.has(e))continue
      const w=radius<4.77?1.565:radius<8.48?1.822:2.118
      const h=w*.324
      const {nx,nz}=e
      for(const ratio of [.863,.747,.933,.619]){
        const r=Math.min(radius*ratio,Math.sqrt(radius**2-(w*.51)**2))
        const u=x+nx*r,v=z+nz*r
        if(!clearPanel(ctx,u,v,nx,nz,w))continue
        ctx.used.push({x:u,z:v,r:w*.5+.605,head:w*.5+.24,items:[],blades:[]})
        if(b.covers(u,v))draw(b,u,v,Math.atan2(nx,nz),w,h,.712)
        pending.delete(p)
        free.delete(e)
        break
      }
    }
  }
}

// Matches AT PW66/67 on the outside of a curve. Use the upstream
// geometry to face the approaching vehicle. A distant service path
// beside a motorway is not evidence of a bend in the local street.
export function bendPanel(ctx,p,q,a){
  const {w,all}=ctx
  const {road,near,tx,tz}=q
  const code=p.boards.find(t=>/^PW 6[6-9]/.test(t.code))?.code
  if(code==='PW 69'||onIsland(ctx,p))return false
  if(code==='PW 68'){
    const j=closest(all.nodes,p.x,p.z,19,n=>n.branch&&!n.gate)
    if(!j)return false
    const e=j.in.find(e=>{
      const dx=p.x-j.x,dz=p.z-j.z
      return dx*e.tx+dz*e.tz>1.52&&Math.abs(dx*e.tz-dz*e.tx)<4.21
    })
    if(!e)return false
    a.angle=Math.atan2(-e.tx,-e.tz)
    a.face.extra='split'
    return true
  }
  if(p.name||p.stop||near.d-road.half>(road.speed>60?8.43:6.43))return false
  const step=road.speed>64?24:14
  const match=r=>r.id===road.id||road.name&&r.name===road.name&&!(r.flags&6)
  const before=w.roadAt(near.x-tx*step,near.z-tz*step,13,match,true)
  const after=w.roadAt(near.x+tx*step,near.z+tz*step,13,match,true)
  if(!before||!after)return false
  const ax=near.x-before.x,az=near.z-before.z
  const bx=after.x-near.x,bz=after.z-near.z
  const turn=(ax*bz-az*bx)/Math.max(1,Math.hypot(ax,az)*Math.hypot(bx,bz))
  if(Math.abs(turn)<.058&&a.w>1&&!/\b\d\d\b/.test(p.boards[0].note))return false
  a.angle=Math.atan2(before.x-p.x,before.z-p.z)
  a.face.extra=turn>0
  return true
}
