import {frame} from './architecture-frame.js'
import {stationStrip} from './night-lamps-strips.js'

export {libraryAxes,commonsAxes,campusLocal} from './university-library-plan.js'

export const mid=(l,r)=>(l+r)*.5
export function campusFrame(b,axes){
  const f=frame(b,axes,0),[ox,oz,t]=axes,c=Math.cos(t),s=Math.sin(t)
  const local=(u,y,v)=>[ox+c*u-s*v,y,oz+s*u+c*v]
  const place=(x,z,a,fn)=>{
    if(f.far)return
    b.at(...local(x,0,z),-t-a,()=>fn(b))
  }
  function box(l,r,a,d,y,h,col,top=col){
    if(h>y&&r>l&&d>a)f.box(mid(l,r),y,mid(a,d),r-l,h-y,d-a,col,top,true)
  }
  function face(material,col,A,B,C,D,uv,ao){
    if(f.far)f.face(col,A,B,C,D,material==='metal'?25:18)
    else b.face(material,col,local(...A),local(...B),local(...C),D&&local(...D),uv,ao)
  }
  function interior(){
    function block(l,r,a,d,y,h,col,top=col,carpet=false){
      if(h<=y||r<=l||d<=a)return
      const id='libraryAisle',c=[.753,.753,1,1]
      face(id,col,[l,y,d],[r,y,d],[r,h,d],[l,h,d],null,c)
      face(id,col,[r,y,a],[l,y,a],[l,h,a],[r,h,a],null,c)
      face(id,col,[r,y,d],[r,y,a],[r,h,a],[r,h,d],null,c)
      face(id,col,[l,y,a],[l,y,d],[l,h,d],[l,h,a],null,c)
      const uv=carpet?[512+l,d,512+r,d,512+r,a,512+l,a]:null
      face(id,top,[l,h,d],[r,h,d],[r,h,a],[l,h,a],uv)
      face(id,col,[r,y,d],[l,y,d],[l,y,a],[r,y,a])
    }
    return {...k,block,indoor:true}
  }
  const k={...f,b,axes,place,local,block:box,skin:face,near:b.level===0,detail:b.level<2,interior}
  return k
}

// World-facing sides are traversed from left to right. All offsets
// point toward the observer so the same reveal fits an oblique jamb.
export function facade(k,x,z,u,v){
  const span=Math.hypot(u-x,v-z),c=(u-x)/span,s=(v-z)/span,yaw=Math.atan2(s,c)
  const point=(a,y,d=0)=>[x+c*a-s*d,y,z+s*a+c*d]
  const place=fn=>k.place(x,z,yaw,fn)
  const quad=(a,r,y,h,d)=>[point(a,y,d),point(r,y,d),point(r,h,d),point(a,h,d)]
  const face=(a,r,y,h,d,col,id='paint',uv,ao)=>k.skin(id,col,...quad(a,r,y,h,d),uv,ao)
  function box(a,r,y,h,d,t,col,id='paint',bottom=.711){
    if(r<=a||h<=y||t<=0)return
    if(k.far){
      if(Math.min(r-a,h-y)<.065)return
      face(a,r,y,h,d,col,id)
      if(t>.331){
        const P=quad(a,r,y,h,d),Q=quad(a,r,y,h,d-t)
        k.face(col,P[1],Q[1],Q[2],P[2])
        k.face(col,Q[0],P[0],P[3],Q[3])
        k.face(col,P[3],P[2],Q[2],Q[3])
        k.face(col,Q[0],Q[1],P[1],P[0])
      }
      return
    }
    if(k.indoor&&id==='paint')id='libraryAisle'
    place(b=>b.box(mid(a,r),mid(y,h),d-t*.5,r-a,h-y,t,col,id,bottom))
  }
  function glass(a,r,y,h,d,kind=0,level=0,col=0x32424a){
    const P=quad(a,r,y,h,d)
    if(k.far)k.glass(col,0,Math.max(1,Math.round((r-a)/1.784)),1,...P,level)
    else{
      const base=kind*256+15.597
      const l=base+a,end=base+r
      k.skin('libraryPane',col,...P,[l,level,end,level,end,level+1,l,level+1])
    }
  }
  function label(text,a,y,d,w,h,col=0xf5f5eb,bg=0x223349,mode='shop'){
    if(k.coarse)return
    place(b=>b.label(text,a,y,d,w,h,col,bg,mode))
  }
  function light(a,y,d,width,floor,colour=0xffefd7){
    if(k.coarse)return
    place(b=>stationStrip(b,a,y,d,width,.036,.114,colour,floor,k.indoor))
  }
  function posts(a,r,y,h,d,n,w,t,col){
    if(k.far)return
    for(let i=0;i<=n;i++){
      const x=a+(r-a)*i/n
      box(x-w*.5,x+w*.5,y,h,d,t,col,'metal')
    }
  }
  function rail(a,r,y,h,d,thickness,col,depth=thickness){
    k.line(point(a,y,d),point(r,h,d),thickness,col,depth)
  }
  return {span,point,place,quad,face,box,glass,label,light,posts,rail}
}
