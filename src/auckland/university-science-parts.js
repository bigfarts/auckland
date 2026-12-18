// Shared axes for the Symonds Street ridge. u runs east across the road,
// v south towards Wellesley Street. Heights use absolute NZVD2016 metres.
// The building grids, projecting bays and split roof levels were measured
// in the public NZ24_Auckland laser returns, BA32_1000_3704.
import {frame} from './architecture-frame.js'
import {stationStrip} from './night-lamps-strips.js'

const x0=1659.2,z0=-313.7,theta=.6999,c=Math.cos(theta),s=Math.sin(theta)
export const world=(u,v)=>[x0+c*u-s*v,z0+s*u+c*v]
export const local=(x,z)=>[c*(x-x0)+s*(z-z0),c*(z-z0)-s*(x-x0)]
export const black=0x222933,steel=0x939da1,slate=0x454f55,silver=0xc7cccb
export const glass=0x426578,teal=0x3e5f65,basalt=0x605f5c,ivory=0xe9e9e1
export const zinc=0xaeb4b7,clinker=0x865449,red=0x913125,cream=0xd4cec0
export function site(b){
  const f=frame(b,[x0,z0,theta],0)
  f.b=b
  f.level=b.level
  f.close=b.level===0
  f.placed=(u,v,yaw,draw)=>{
    const [x,z]=world(u,v)
    b.at(x,0,z,yaw-theta,draw)
  }
  f.light=(u,y,v,w,d,floor)=>{
    if(b.level<2)f.placed(u,v,0,()=>stationStrip(b,0,y,0,w,.048,d,0xfff1ce,floor))
  }
  f.ground=(u,v)=>b.ground(...world(u,v))
  // Use the same placement and atlas but permit borrowed daylight and
  // artificial fill on the surfaces inside the walkable lobbies.
  f.room=()=>f.coarse?f:{...f,...frame({
    level:b.level,
    face:(id,...args)=>b.face(id==='paint'||id==='plaster'?'facultyInterior':id,...args),
    line:(...args)=>b.line(...args,'facultyInterior')
  },[x0,z0,theta],0)}
  return f
}

// Front and rear grades may be tens of metres apart. Draw one strip in
// its own elevation plane, including projecting jambs, caps and screens.
// Endpoints run left to right when seen from outside.
export function elevation(f,[a,b],[x,z]){
  const w=Math.hypot(x-a,z-b)
  const dx=(x-a)/w,dz=(z-b)/w
  const at=(p,y,d=0)=>[a+p*dx-d*dz,y,b+p*dz+d*dx]
  const panel=(l,r,y,t,d,col,mode=18)=>{
    if(r<=l||t<=y)return
    f.face(col,at(l,y,d),at(r,y,d),at(r,t,d),at(l,t,d),mode)
  }
  const pane=(l,r,y,t,d,col=glass,cols=Math.max(1,Math.round((r-l)/1.55)),rows=1,kind=0,seed=17)=>{
    f.glass(col,kind,cols,rows,at(l,y,d),at(r,y,d),at(r,t,d),at(l,t,d),seed)
  }
  const bar=(l,y,r,t,d,width,col,depth=width)=>{
    f.line(at(l,y,d),at(r,t,d),width,col,depth)
  }
  const sign=(u,y,d,width,height,words,bg=0x234769,fg=ivory)=>{
    if(f.coarse)return
    const [vx,,vz]=at(u,y,d)
    f.placed(vx,vz,-Math.atan2(dz,dx),()=>{
      const g=f.b
      g.box(0,y,0,width,height,.048,bg,'metal')
      g.label(words,0,y,.027,width-.056,height-.034,fg,bg,'shopfront')
    })
  }
  const posts=(l,r,y,t,n,d=.04,width=.067,colour=black,depth=.096)=>{
    for(let i=0;i<=n;i++){
      const u=l+(r-l)*i/n
      if(f.coarse)panel(u-width/2,u+width/2,y,t,d,colour)
      else bar(u,y,u,t,d,width,colour,depth)
    }
  }
  const clear=(l,r,y,t,d,col=0x506f7b)=>{
    const p=(u,h)=>{const [x,y,z]=at(u,h,d),[a,b]=world(x,z);return [a,y,b]}
    f.b.face('balustrade',col,p(l,y),p(r,y),p(r,t),p(l,t))
  }
  return {at,w,panel,pane,bar,sign,posts,clear,n:[-dz,0,dx]}
}

export function roof(f,ring,y,tint,underside=false){
  const points=ring.map(([x,z])=>[x,y,z])
  if(underside)points.reverse()
  if(points.length===4)f.face(tint,...points,underside?18:27)
  else for(let i=2;i<points.length;i++)f.face(tint,points[0],points[i-1],points[i],null,underside?18:27)
}
export function walls(f,ring){
  return ring.map((q,i)=>elevation(f,q,ring[(i+1)%ring.length]))
}
export const rectangle=(x,z,u,v)=>[[x,v],[u,v],[u,z],[x,z]]

export function entrance(f,e,l,r,y,t,words,accent=black){
  const w=r-l,u=(l+r)*.5
  e.pane(l,r,y,t,0,glass,4,1,24,81)
  if(f.coarse)return
  const top=Math.min(y+2.583,t-.368)
  e.posts(l,r,y,top,4,.08,.056,accent,.133)
  for(const h of [y+.062,top,t-.049])e.bar(l,h,r,h,.079,.093,accent,.123)
  e.panel(l,r,y+.95,y+.99,.091,ivory)
  if(words)e.sign(u,top+.216,.131,Math.min(w-.127,Math.max(2.3,words.length*.156)),.341,words)
  if(!f.close)return
  for(const dir of [-1,1]){
    const p=u+dir*.137
    e.bar(p,y+.679,p,y+1.46,.208,.026,silver)
    for(const h of [.805,1.33])f.line(e.at(p,y+h,.102),e.at(p,y+h,.207),.023,steel)
  }
  for(let i=0;i<8;i++)e.panel(l+w*(i+.16)/8,l+w*(i+.78)/8,y+1.439,y+1.463,.091,ivory)
}

export function duct(f,x,z,y,w,d,h,tint=zinc){
  f.box(x,y,z,w,h,d,tint,steel)
  if(f.coarse)return
  const n=Math.max(1,Math.floor(d/1.217))
  for(let j=0;j<n;j++){
    const v=z+d*((j+.5)/n-.5)
    f.box(x,y+h,v,w-.112,.067,d/n-.108,slate,slate)
    f.box(x,y+h+.071,v,w*.782,.036,.065,zinc)
  }
  if(f.close)for(const sign of [-1,1]){
    const a=x+sign*w*.5
    for(let i=1;i<7;i++)f.box(a,y+.07+h*i/8,z,.061,.056,d-.14,slate)
  }
}
export function stack(f,x,z,y,t,r=.34){
  if(f.coarse)f.line([x,y,z],[x,t,z],2*r,steel)
  else f.placed(x,z,0,()=>{
    const g=f.b
    g.pipe([0,y,0],[0,t,0],r,zinc,'metal',r,9)
    g.pipe([0,t,0],[0,t+.049,0],r*1.076,steel,'metal',r*1.076,9)
    g.pipe([0,t+.049,0],[0,t+.054,0],r*.87,black,'paint',r*.87,9)
    if(f.close)for(let k=t-1.107;k>y;k-=1.776)g.pipe([0,k,0],[0,k+.06,0],r*1.04,steel,'metal',r*1.04,9)
  })
}
