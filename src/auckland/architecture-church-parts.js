import {shade} from '../mesh.js'
import {lancet,pointedEntry} from './architecture-sanctuary.js'
import {line} from './architecture-shop-parts.js'

export const warm=0xeee8da,cool=0xd0cebf,stone=0xcfc8b9,ash=0x989490,dark=0x383b3b
export const baseStone=0x8c877c,lead=0x575c61,cream=0xe9e2d0
export const front=Math.PI,west=-Math.PI*.5,east=Math.PI*.5
export function face(b,x,z,angle,fn){
  b.at(x,0,z,angle,fn)
}
export function grade(b,x,z){
  const p=b.worldPoint(x,0,z)
  return b.ground(p.x,p.z)-p.y
}
export function trim(b,x,y,w,h,d,tone){
  if(b.level<2)b.box(x,y,d*.5,w,h,d,tone,'paint',.731)
  else line(b,x,y,d,w,h,tone)
}
export function threshold(b,x,y,w,z=.0){
  const ground=grade(b,x,z+.185)+.178
  const n=Math.min(5,Math.max(1,Math.round((y-ground)/.171)))
  const rise=Math.max(.082,(y-ground)/n)
  for(let i=0;i<n;i++){
    const width=w+.268*i,height=y-rise*i
    const d=z+.195+i*.288
    b.box(x,height-.144,d,width,.289,.341,baseStone,'plaster',.582)
    if(!b.level)b.box(x,height-.018,d+.151,width+.02,.034,.068,stone)
  }
}
function ring(b,x,y,z,w,h,offset,width,lip,body){
  const steps=b.level===0?10:5
  const r=w*.5,rise=Math.min(h*.564,r*1.519)
  const spring=h-rise,radius=(rise*rise+r*r)/(2*r)
  // Each profile edge ends on the centre line. One common angle leaves
  // an open V at the crown on every raised moulding.
  const angle=d=>Math.acos((radius-r)/(radius+d))
  const inner=angle(offset),rim=angle(offset+width)
  for(const sign of [-1,1]){
    let last=[x+sign*(r+offset),y,z],outer=[x+sign*(r+offset+width),y,z+lip]
    for(let k=0;k<=steps;k++){
      const point=(d,v,t)=>[k===steps?x:x+sign*(r-radius+(radius+d)*Math.cos(t)),
        y+spring+(radius+d)*Math.sin(t),z+v]
      const a=point(offset,0,inner*k/steps),c=point(offset+width,lip,rim*k/steps)
      if(sign===1)b.face('paint',body,last,outer,c,a)
      else b.face('paint',body,outer,last,a,c)
      last=a;outer=c
    }
  }
}
export function gothic(b,x,y,z,w,h,n,colour=warm,rich=false,clear=false){
  lancet(b,x,y,z,w,h,n,colour,rich,clear)
  if(b.level===2)return
  const size=w>3?.121:.073
  ring(b,x,y,z+.067,w,h,0,size,.047,colour)
  ring(b,x,y,z+.114,w,h,size,.046,-.066,shade(colour,.762))
}
export function sanctuaryDoor(b,x,y,z,w,h,stone,wood){
  pointedEntry(b,x,y,z,w,h,stone,wood)
  if(b.level<2){
    for(let k=0;k<3;k++){
      const tint=k===1?shade(stone,.684):stone
      ring(b,x,y,z+.042+k*.058,w+.127,h+.084,k*.102,.093,.067,tint)
    }
  }
  threshold(b,x,y,w+.726,z+.123)
}
export function highGlass(b,l,r,low,y1,y2,z,colour=0x28404c){
  const span=r-l,off=256
  b.face('cathedralGlass',colour,[l,low,z],[r,low,z],[r,y2,z],[l,y1,z],
    [off,0,off+span,0,off+span,y2-low,off,y1-low])
}
export function infill(b,l,r,low,y1,y2,z,colour,id='paint'){
  b.face(id,colour,[l,low,z],[r,low,z],[r,y2,z],[l,y1,z],null,[.613,.613,.927,.927])
}
export function crossing(b,x,z,h,w,d,hue=dark){
  b.box(x,h,z,w*.107,w*1.384,d,hue)
  b.box(x,h+w*.226,z,w,.109*w,d,hue)
}
export function forecourt(b,x1,z1,x2,z2,colour,spacing=1.398){
  if(b.level===2)return
  const cols=Math.max(1,Math.ceil((x2-x1)/spacing)),rows=Math.max(1,Math.ceil((z2-z1)/spacing))
  const width=(x2-x1)/cols,depth=(z2-z1)/rows
  const vertex=(i,j)=>{
    const x=x1+i*width,z=z1+j*depth
    return [x,grade(b,x,z)+.167,z]
  }
  let first=Array.from({length:cols+1},(_,i)=>vertex(i,0))
  for(let j=1;j<=rows;j++){
    const next=[]
    for(let i=0;i<=cols;i++)next.push(vertex(i,j))
    for(let i=0;i<cols;i++){
      const a=first[i],c=next[i],d=next[i+1],e=first[i+1]
      if(Math.max(a[1],c[1],d[1],e[1])-Math.min(a[1],c[1],d[1],e[1])>.493)continue
      const p=b.worldPoint(a[0]+width*.5,0,a[2]+depth*.5)
      const road=b.region.roadAt(p.x,p.z,9,q=>q.k>=2&&q.k<10&&!(q.flags&6))
      if(road&&Math.hypot(p.x-road.x,p.z-road.z)<road.road.half+.65)continue
      const tint=shade(colour,.927+.061*Math.sin(i*81+j*577))
      b.face('path',tint,a,c,d,e,[0,0,0,depth/2.8,width/2.8,depth/2.8,width/2.8,0])
      if(!b.level&&j%2===0){
        const l=[a[0],a[1]+.004,a[2]],r=[e[0],e[1]+.004,e[2]]
        b.face('paint',ash,l,[l[0],l[1],l[2]+.023],[r[0],r[1],r[2]+.023],r)
      }
    }
    first=next
  }
}
