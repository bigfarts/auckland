import {ShapeUtils,Vector2} from '../../vendor/three/three.module.js'
import {facade,mid} from './university-library-kit.js'

export const white=0xd4d5d0,silver=0xadb4b6,aluminium=0x9ba2a4,slate=0x485357
export const iron=0x3d4143,shadow=0x232d32,navy=0x143455,pale=0xf4f3ea
export const inky=0x243545,seal=0x24292f,sandstone=0xbdb5a6
export const wall=0xc4c2b8,plinth=0x888783,flashing=0x898d8d

// All elevations are set on the outward left normal. OSM ways can run
// either way, so give each podium an explicit order and triangulate the
// roof instead of filling the notches between two adjoining additions.
export function plan(points){
  const contour=points.map(([x,z])=>new Vector2(x,z))
  const path=ShapeUtils.isClockWise(contour)?points:[...points].reverse()
  const triangles=ShapeUtils.triangulateShape(contour,[]).map(([a,b,c])=>[points[c],points[b],points[a]])
  const sides=path.map((p,i)=>[...p,...path[(i+1)%path.length]])
  return {points,path,sides,triangles}
}

export function cap(k,foot,y,c,under=false,id='paint'){
  const point=([x,z])=>[x,typeof y==='number'?y:y(x,z),z]
  for(const [a,b,d] of foot.triangles)k.skin(id,c,point(a),point(under?d:b),point(under?b:d))
}
export function prism(k,foot,y,h,c,top=c,bottom=null,id='paint'){
  for(const [x,z,u,v] of foot.sides){
    const f=facade(k,x,z,u,v)
    f.face(0,f.span,y,h,0,c,id)
  }
  cap(k,foot,h,top)
  if(bottom!=null)cap(k,foot,y,bottom,true)
}

export function rib(k,F,l,r,y,h,d,c,t=.073,id='metal'){
  if(k.near)F.box(l,r,y,h,d,t,c,id)
  else if(!k.far||Math.min(r-l,h-y)>.124)F.face(l,r,y,h,d,c,id)
}
export function verticals(k,F,l,r,y,h,d,c,n,w=.059,t=.073,id='metal'){
  for(let i=0;i<=n;i++){
    const x=l+(r-l)*i/n
    rib(k,F,x-w*.5,x+w*.5,y,h,d,c,t,id)
  }
}

export function shop(k,F,name,bg,stock=3,base=45.6,top=48.83,options={}){
  const {left=.012,right=F.span-.012,tint=pale,offset=0,style='shop'}=options
  const w=right-left,l=left,r=right,y=base,h=top,d=offset
  const rail=h-Math.min(.741,(h-y)*.221)
  const bays=Math.max(2,Math.round(w/1.359))
  const centre=mid(l,r),key=Math.abs(Math.round(centre*13+h*7+name.length))%8
  const bottom=y+.083
  F.face(l,r,y-.238,bottom,d,shadow)
  k.glass(0x31444a,16+stock,bays,1,...F.quad(l,r,bottom,rail,d-.076),key)
  F.box(l,r,rail-.057,h,d+.109,.217,bg,'metal')
  if(k.far)return
  verticals(k,F,l+.029,r-.029,y+.039,rail,d+.006,seal,bays,.056)
  rib(k,F,l,r,rail-.225,rail-.171,d+.008,seal)
  F.box(l,r,h-.072,h+.017,d+.143,.212,silver,'metal')
  if(k.coarse)return
  const lettering=Math.min(w-.388,Math.max(1.54,name.length*.284))
  F.label(name,centre,mid(rail,h)-.047,d+.122,lettering,Math.min(.442,(h-rail)*.657),tint,bg,style)
  const door=l+w*(bays<4?.5:key%2?1/bays:1-1/bays)
  const a=Math.max(l+.133,door-.877),q=Math.min(r-.133,door+.877)
  F.box(a-.044,a+.041,y,rail-.141,d+.033,.154,aluminium,'metal')
  F.box(q-.044,q+.041,y,rail-.141,d+.033,.154,aluminium,'metal')
  rib(k,F,a,q,y+.058,y+.143,d+.038,aluminium)
  rib(k,F,a,q,y+1.132,y+1.179,d+.047,white)
  for(const side of [-1,1]){
    const x=mid(a,q)+side*.091
    F.box(x-.017,x+.017,y+.737,y+1.431,d+.101,.046,silver,'metal')
    for(const b of [y+.773,y+1.399])rib(k,F,x-.031,x+.031,b,b+.039,d+.093,slate)
  }
  if(w>5.367){
    const x=door>centre?l+.842:r-.842
    const h=y+1.898
    F.face(x-.438,x+.437,h-1.227,h,d+.023,white,'paint')
    F.face(x-.387,x+.386,h-.746,h-.071,d+.03,bg,'paint')
    for(let i=0;i<4;i++)F.face(x-.327,x+.346-.047*(i%2),h-1.081+i*.071,h-1.062+i*.071,d+.031,slate)
  }
}

export function intake(k,F,l,r,y,h,d=0){
  F.face(l,r,y,h,d,0x353939,'metal')
  if(k.coarse)return
  const n=Math.ceil((h-y)/.133)
  for(let i=0;i<n;i++){
    const z=y+(h-y)*i/n
    rib(k,F,l,r,z,z+.047,d+.054,0x697073)
  }
  verticals(k,F,l,r,y,h,d+.072,aluminium,Math.ceil((r-l)/1.38))
}
export function condenser(k,l,r,a,d,y,h,c=0xb4b6b0){
  k.block(l,r,a,d,y,h,c,0xb5b6b1)
  if(k.far)return
  if(k.detail){
    const F=facade(k,l,d,r,d)
    intake(k,F,.129,F.span-.12,y+.123,h-.119,.034)
    const G=facade(k,r,a,l,a)
    intake(k,G,.119,G.span-.12,y+.123,h-.119,.033)
  }
  const n=Math.max(1,Math.floor((r-l)/(d-a)))
  const R=Math.min(.852,(r-l)*.421/n,(d-a)*.41)
  for(let i=0;i<n;i++){
    const x=l+(r-l)*(i+.5)/n,v=mid(a,d)
    k.place(x,v,0,b=>{
      b.pipe([0,h-.021,0],[0,h+.116,0],R,aluminium,'metal',R,k.near?16:8)
      b.pipe([0,h+.097,0],[0,h+.133,0],R*.924,iron,'metal',R*.924,k.near?16:8)
      if(k.near)b.pipe([0,h+.124,0],[0,h+.149,0],R*.226,aluminium,'metal',R*.226,8)
    })
  }
}
export function support(k,x,v,y,h,r,c=white){
  k.place(x,v,0,b=>b.pipe([0,y,0],[0,h,0],r,c,'paint',r,k.near?14:8))
}

export function railing(k,F,y,d=0,glass=true){
  const l=0,r=F.span
  F.box(l,r,y+1.073,y+1.134,d+.063,.114,silver,'metal')
  F.box(l,r,y+.089,y+.162,d+.024,.084,aluminium,'metal')
  if(k.far)return
  const n=Math.max(1,Math.ceil(r/1.783))
  verticals(k,F,.024,r-.024,y,y+1.101,d+.026,slate,n,.059,.063)
  if(glass)F.face(l,r,y+.142,y+1.072,d-.014,0x99bdc2,'balustrade')
  else if(k.detail)verticals(k,F,.033,r-.033,y+.151,y+1.084,d-.006,iron,n*10,.024,.028)
}
