import {pathBounds} from './world-math.js'

// Heights and widths in metres. A strip is both a walking plane and
// the frame used to build the visible decking and its railings.
export function span(a,b,width,y,h=y,material='landing',shade=0xa09c91){
  const [x,z]=a,dx=b[0]-x,dz=b[1]-z
  const l=Math.hypot(dx,dz),c=dx/l,s=dz/l,w=width*.5
  const height=t=>y+(h-y)*t/l
  const point=(t,d=0,dh=0)=>[x+c*t-s*d,height(t)+dh,z+s*t+c*d]
  return {x,z,l,c,s,w,y,h,material,shade,height,point}
}
export function onSpan(m,x,z,margin=0){
  const a=x-m.x,b=z-m.z
  const t=a*m.c+b*m.s
  if(t< -margin||t>m.l+margin||Math.abs(b*m.c-a*m.s)>m.w+margin)return null
  return m.height(Math.max(0,Math.min(m.l,t)))
}
export function stripLevel(path,x,z){
  for(const m of path){
    const y=onSpan(m,x,z,.016)
    if(y!=null)return y
  }
  return null
}
export function rail(m,side,start=0,finish=m.l,inset=.07){
  const left=m.point(start,side*(m.w-inset)),right=m.point(finish,side*(m.w-inset))
  return guard(left,right)
}
export function guard([x,y,z],[a,h,b]){
  return span([x,z],[a,b],.104,y,h)
}
export function wall([x,z],[a,b],w=.14){
  return span([x,z],[a,b],w,0)
}
const sizes={
  seat:[.628,.696],tree:[.634,.634],kiosk:[.712,.585],
  validator:[.194,.179],bin:[.449,.449],desk:[4.917,2.253],
  table:[1.495,1.886],cafe:[5.976,2.931],bench:[3.776,.842],
  board:[1.539,.287],post:[.227,.227]
}
// The harbour floor can take priority over the terrain and ordinary
// building collisions. Keep each furnishing's footprint in the same
// coordinate frame and at the same orientation as its visible mesh.
export function fixture(type,x,z,y,yaw=0,n=1){
  const [w,d]=sizes[type]
  const u=Math.cos(yaw)*w*n*.5,v=-Math.sin(yaw)*w*n*.5
  return {type,x,z,y,yaw,n,block:wall([x-u,z-v],[x+u,z+v],d)}
}
export function strikes(blockers,x,z,r=.216){
  for(const m of blockers)if(onSpan(m,x,z,r)!=null)return true
  return false
}

// Change both the painted outline and the walking index before the
// renderer distributes the records to the wharf workers.
export function replaceDeck(m,y,ring=m.ring){
  Object.assign(m,{ring,y},pathBounds(ring))
}

export function landingIndex(sites){
  const byDeck=new Map(),byCell=new Map()
  const key=(x,z)=>Math.floor(x/96)*65536+Math.floor(z/96)
  for(const site of sites){
    const [x,z,east,south]=site.bounds
    for(const id of site.ids)byDeck.set(id,site)
    for(let u=x;u<east+96;u+=96)for(let v=z;v<south+96;v+=96){
      const k=key(u,v)
      if(!byCell.has(k))byCell.set(k,[])
      byCell.get(k).push(site)
    }
  }
  const near=(x,z)=>byCell.get(key(x,z))
  const owner=id=>byDeck.get(id)
  return {near,owner}
}
