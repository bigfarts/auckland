import {ShapeUtils,Vector2} from '../../vendor/three/three.core.js'
import {within,pathBounds} from './world-math.js'
import {profile} from './quay-profile.js'
import {plazaBeds,soundings,kupenga,grating,terrace,tread,head,basin,plazaOutline,deckTop,drop,heritage,plazaLights,west,westOutline,westLocal,kiosks,kioskWall} from './quay-plaza.js'

export const teWananga='Te Wānanga'
export function plazaDeck(){
  return {id:teWananga,kind:2,y:deckTop,ring:plazaOutline,holes:soundings,...pathBounds(plazaOutline)}
}
export const wharekura='Te Wharekura steps'
export function westDeck(){
  return {id:wharekura,kind:2,y:west.y,ring:westOutline,holes:[],...pathBounds(westOutline)}
}
export function westLevel(x,z){
  const [,d]=westLocal(x,z)
  return d<west.gate?west.y:undefined
}
const clamp=t=>Math.max(0,Math.min(1,t))
export function portions(p,run,loop=false){
  return Array.from({length:p.length/2-(loop?0:1)},(_,k)=>{
    const j=2*k,q=(j+2)%p.length
    const x=p[j],z=p[j+1],u=p[q],v=p[q+1]
    const dx=u-x,dz=v-z,len=Math.hypot(dx,dz)
    return run(x,z,u,v,dx/len,dz/len,len,k)
  })
}
function distance(p,x,z,loop=false){
  let d=1e8
  for(let i=0,n=p.length-(loop?0:2);i<n;i+=2){
    const j=(i+2)%p.length,ax=x-p[i],az=z-p[i+1],dx=p[j]-p[i],dz=p[j+1]-p[i+1]
    const t=clamp((ax*dx+az*dz)/(dx*dx+dz*dz))
    d=Math.min(d,(ax-t*dx)**2+(az-t*dz)**2)
  }
  return Math.sqrt(d)
}
export function expand(p,d,loop=true){
  // Positive offsets follow the outside of a closed bed, or the harbour
  // side of an open terrace. Mitre lengths are capped at tight corners.
  let area=0
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)area+=p[j]*p[i+1]-p[j+1]*p[i]
  const side=loop&&area<0?-1:1,n=p.length
  const edge=j=>{
    const i=(j+2)%n,u=p[i+1]-p[j+1],v=p[j]-p[i],w=side/Math.hypot(u,v)
    return [w*u,w*v]
  }
  const out=[]
  for(let i=0;i<n;i+=2){
    const [a,b]=edge(i||loop?(i+n-2)%n:0),[c,e]=edge(i===n-2&&!loop?i-2:i)
    const k=(typeof d==='number'?d:d(p[i],p[i+1],i/2))/Math.max(.52,1+a*c+b*e)
    out.push(p[i]+k*(a+c),p[i+1]+k*(b+e))
  }
  return out
}
function improve(vertices,faces){
  // The outlines contain short rounded ends and very long edges. Ear
  // clipping alone leaves slivers across the seam with Quay Street.
  // Flip only shared, convex interior edges, preserving every survey edge.
  const area=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)
  const quality=(a,b,c)=>area(a,b,c)/(a.distanceToSquared(b)+b.distanceToSquared(c)+c.distanceToSquared(a))
  for(let pass=0;pass<16;pass++){
    const edges=new Map(),changed=new Set()
    for(const face of faces){
      for(let j=0;j<3;j++){
        const a=face[j],b=face[(j+1)%3],c=face[(j+2)%3]
        const old=edges.get(b*65536+a)
        if(!old){edges.set(a*65536+b,[face,c]);continue}
        const [other,d]=old
        if(changed.has(other))continue
        const x=vertices[a],y=vertices[b],z=vertices[c],v=vertices[d]
        const q=Math.min(quality(z,v,y),quality(v,z,x))
        if(q<=0||q<=Math.min(quality(x,y,z),quality(y,x,v))+.0000001)continue
        face.splice(0,3,c,d,b)
        other.splice(0,3,d,c,a)
        changed.add(face);changed.add(other)
        break
      }
    }
    if(!changed.size)break
  }
}
export function triangulate(outer,holes,level){
  const ring=p=>{
    const q=[]
    for(let i=0;i<p.length;i+=2)q.push(new Vector2(p[i],p[i+1]))
    return q
  }
  const edge=ring(outer),slots=holes.map(ring)
  const faces=ShapeUtils.triangulateShape(edge,slots)
  const nodes=edge.concat(...slots)
  if(holes.length)improve(nodes,faces)
  const vertices=nodes.map(({x,y:z})=>[x,typeof level==='number'?level:level(x,z),z])
  return faces.map(([i,j,k])=>[vertices[i],vertices[k],vertices[j]])
}
function heightAt(faces,x,z){
  for(const [a,b,c] of faces){
    const dx=x-a[0],dz=z-a[2],u=b[0]-a[0],v=b[2]-a[2],s=c[0]-a[0],t=c[2]-a[2]
    const det=u*t-v*s
    if(Math.abs(det)<1.e-10)continue
    const i=(dx*t-dz*s)/det,j=(dz*u-dx*v)/det
    if(i>=-1e-6&&j>=-1e-6&&i+j<=1.000001)return a[1]+i*(b[1]-a[1])+j*(c[1]-a[1])
  }
}
// The public path rolls down into the lower shelf at the west end.
// Stop the two risers at the start of that level access.
const taper=(x,z)=>clamp((x-1432.36)/4.73)
export const riserWidth=(x,z,k)=>k===tread.length/2-1?0:.371*taper(x,z)
export const lip=expand(tread,riserWidth,false)
export function top(x,z){
  if(x===tread[0]&&z===tread[1])return deckTop
  if(x>1429&&x<1509&&z> -1524){
    const near=profile(x,z,.92)
    if(near)return near.h+.022
  }
  return deckTop
}
export const sill=(x,z)=>deckTop-drop*taper(x,z)
export const stair=(x,z)=>deckTop-drop*.5*taper(x,z)
const left=tread.slice(2,-2)
const reverse=[]
for(let i=lip.length-4;i>=2;i-=2)reverse.push(lip[i],lip[i+1])
const high=[...tread,...plazaOutline.slice(terrace.length)]
const low=[...terrace,...reverse]
// Relax the back edge at the planter toes to the falls of the old
// quay. Preserve the level treads and openings in the suspended shelf.
export function apronHeight(x,z){
  if(x>1457&&x<1478&&z> -1510){
    const near=profile(x,z,3.44)
    if(near)return deckTop+(near.h+.022-deckTop)*clamp((3.44-near.distance)/3.15)
  }
  return top(x,z)
}
export const highFace=()=>triangulate(high,[...plazaBeds,kupenga,grating,soundings[1]],apronHeight)
export const lowFace=()=>triangulate(low,[soundings[0]],sill)
export const entrance=[...head.slice(-2),...plazaOutline.slice(terrace.length+head.length-2,terrace.length+head.length+2)]
const rails=[terrace,head,plazaOutline.slice(terrace.length+head.length+2,terrace.length+head.length+2+basin.length),...heritage]
let upper,lower,step
function terraceHeight(x,z){
  if(!upper){
    upper=highFace()
    lower=lowFace()
    step=[]
    for(let i=0;i<left.length+2;i+=2){
      const corner=(p,j)=>[p[j],stair(p[j],p[j+1]),p[j+1]]
      const a=corner(tread,i),b=corner(tread,i+2),c=corner(lip,i+2),d=corner(lip,i)
      step.push([a,b,c],[a,c,d])
    }
  }
  return heightAt(upper,x,z)??heightAt(lower,x,z)??heightAt(step,x,z)
}
// The depth of the real woven landing varies with the tension at the rim.
export function netLevel(x,z){
  const d=distance(kupenga,x,z,true)
  return deckTop-.248-.419*Math.sin(1.571*clamp(d/2.322))
}
export function plazaLevel(x,z){
  if(!overDeck(x,z))return
  if(within(kupenga,x,z))return netLevel(x,z)
  if(within(grating,x,z))return apronHeight(x,z)-.008
  return terraceHeight(x,z)
}
export function overDeck(x,z){
  return x>1429&&x<1509&&z> -1537&&z< -1490&&within(plazaOutline,x,z)
}
export function plazaBlocked(x,z){
  if(x<1428||x>1510||z< -1538||z> -1489)return false
  if(x<1434&&z< -1522){
    const [u,d]=westLocal(x,z)
    if(d>-.19&&d<west.gate+.37&&Math.abs(u)<west.half+.2&&
       (d>west.gate-.23||Math.abs(u)>west.half-.23))return true
    if(distance([1432.22,-1525.07,1431.38,-1523.03,1431.36,-1521.45],x,z)<.218)return true
  }
  if(x>1486&&z> -1504&&kioskWall(kiosks[0],x,z,.213))return true
  for(const p of rails)if(distance(p,x,z)<.238)return true
  for(const p of soundings)if(within(p,x,z)||distance(p,x,z,true)<.617)return true
  for(const [i,p] of plazaBeds.entries())if(within(p,x,z)||distance(p,x,z,true)<(i===1?.274:.738))return true
  for(const [a,c] of plazaLights)if((a-x)**2+(c-z)**2<.081)return true
  return false
}
