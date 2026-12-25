import {shade} from '../mesh.js'
import {clamp} from './world.js'
import {elevationUV} from './architecture-elevation.js'

// Form 5 uses apartment curtains, furnishings and evening lights.
// Its meeting rail is at x=.5. Keep it behind a measured mullion,
// or just beside the clear opening in a single light.
export function apartmentUV(seed,width,height,lights){
  let salt=seed*97&511
  // A larger key would add two synthetic side rails. Keep the
  // actual pane divisions in the geometric frame.
  while(salt*.618034%1>.57)salt++
  const n=Math.max(1,lights),left=Math.ceil(n*.5)
  const step=Math.min(width*.284/n,.433/left)
  const x=5*512+.5+(n===1?.019:0)
  const l=x-step*(n-left),r=x+step*left
  const y=salt*128+.4545,v=Math.min(.368,height*.137)
  return [l,y-v,r,y-v,r,y+v,l,y+v]
}

// The reveal, sash and meeting rail are modelled in metres. Sample
// only the clear opening inside a furnished bay. Preserve its scale
// on narrow or short lights instead of shrinking the room to fit.
export function roomUV(seed,width,height,p){
  const wide=width>height*1.27&&height<2.12
  // Negative tags are local to forms 2 and 3. Reserve one bank for
  // teaching rooms and the other for assembly halls and churches.
  const salt=seed&511
  // The windows of one open hall share the same lighting schedule.
  const tag=p?.kind===8||p?.hall?-513-((p.hallSalt??p.salt??salt)&511):p?.teaching?-1-salt:salt
  const x=(wide?2:3)*512+.5,y=tag*128+(wide?.535:.515)
  const u=Math.min(wide?.468:.347,width*.157)
  const v=Math.min(wide?.253:.384,height*.151)
  const l=x-u,r=x+u,bottom=y-v,top=y+v
  return [l,bottom,r,bottom,r,top,l,top]
}

// Metres along the observed edge, NZVD2016 elevation, offset out of
// the wall. This convention also works on interior courts and roof steps.
export function facade(b,e,p,inset=0){
  const {nx,nz,x,z}=e
  const far=b.level===3,close=b.level===0
  const pigment=(col,k)=>{
    const tone=shade(col,k)
    return far?tone.getHex():tone
  }
  const pos=(u,y,h=0)=>[x+u*nz+(h-inset)*nx,y,z-u*nx+(h-inset)*nz]
  const uv=(x,y,mat)=>{
    const t=y-p.base
    if(mat==='archBlock'&&p.course)return [x*.2/p.course,t*.2/p.course]
    if(mat==='archBrick'||mat==='archBlock'||mat==='batten')return [x,t]
    if(mat==='siding')return [t/3.4,x/2.4]
    return [x*.5,t*.5]
  }
  function poly(points,body=p.body,h=0,mat=p.material,ao){
    const [a,c,d,f]=points.map(([u,y,v=h])=>pos(u,y,v))
    b.face(far?'far':mat,body,a,c,d,f,far?null:points.flatMap(([u,y])=>uv(u,y,mat)),ao)
  }
  function fill(l,r,y,v,h=0,tone=p.body,material=p.material,ao){
    if(r-l<.0001||v-y<.0001)return
    poly([[l,y],[r,y],[r,v],[l,v]],tone,h,material,ao)
  }
  // A projecting sill or string course with a visible top and soffit.
  // Caps matter on projecting ends, but never cover the buried back.
  function band(l,r,y,v,front,back,colour,caps=true,full=true){
    if(v-y<.0001||r-l<.0001)return
    const a=pos(l,y,front),c=pos(r,y,front),d=pos(r,v,front),f=pos(l,v,front)
    b.face('paint',colour,a,c,d,f,null,[.76,.76,1,1])
    if(front-back<=.001||!full)return
    const A=pos(l,y,back),C=pos(r,y,back),D=pos(r,v,back),F=pos(l,v,back)
    b.face('paint',colour,f,d,D,F)
    b.face('paint',pigment(colour,.72),a,A,C,c)
    if(caps){
      b.face('paint',colour,A,a,f,F)
      b.face('paint',colour,c,C,D,d)
    }
  }
  function bar(u,y,v,t,h,d,colour){
    if(Math.hypot(u-v,y-t)<.001)return
    b.line(...pos(u,y,h),...pos(v,t,h),d,d,colour)
  }
  function window(l,r,floor,head,options={}){
    const {sill=floor,rise=0,top=head,offset=0,depth=.146,seed=p.salt,door=false,
      sash=p.frame,trim=p.trim,old=p.old,edge=.06,stack=false,alcove=false,open=false}=options
    const a=(l+r)*.5,w=r-l,H=head-sill
    if(w<.14||H<.14)return
    const radius=w*.5,round=Math.min(rise,H-.021)
    const jamb=head-round,back=offset-depth,bottom=sill
    const steps=!round?1:far?6:close?14:b.level===1?10:8
    const curve=(i,thickness=0)=>{
      if(!round)return [i?r:l,jamb+thickness]
      const t=i*Math.PI/steps
      return [a-(radius+thickness)*Math.cos(t),jamb+(round+thickness)*Math.sin(t)]
    }
    const rim=Array.from({length:steps+1},(_,i)=>curve(i))
    const unlit=alcove?0x302d26:door?0x383a39:0x475156
    const colour=pigment(p.body,alcove?.57:.82)
    // The wall above a head ends at the intrados. No mask or dark
    // rectangle is superimposed on the masonry in front of a window.
    for(let i=0;i<steps;i++){
      const [x,y]=rim[i],[u,v]=rim[i+1]
      if(top>Math.max(y,v)+.001)poly([[x,y],[u,v],[u,top],[x,top]],p.body,offset)
      else if(y<top-.001)poly([[x,y],[u,top],[x,top]],p.body,offset)
      else if(v<top-.001)poly([[x,top],[u,v],[u,top]],p.body,offset)
      if(round&&edge>.002){
        const [c,d]=curve(i+1,edge),[m,n]=curve(i,edge)
        poly([[x,y],[u,v],[c,d],[m,n]],trim,offset+.033,'paint')
      }
    }
    fill(l,r,floor,sill,offset)
    const soffit=pigment(colour,.77)
    const outside=[[l,sill],[r,sill],...rim.slice().reverse()]
    // The observed outer jamb is the mouth of a splayed reveal. Narrow
    // the back face only, retaining both opening corners in the wall.
    const [left,right,drop]=options.splay??[0,0,0]
    const tail=u=>u+left-(left+right)*(u-l)/w
    const lower=y=>drop?y-(y-sill)*drop/H:y
    for(let i=0;i<outside.length;i++){
      const [u,y]=outside[i],[v,t]=outside[(i+1)%outside.length]
      if(i===0&&open)continue
      b.face('paint',i>=2&&i<=steps+1?soffit:colour,pos(u,y,offset),pos(v,t,offset),
        pos(tail(v),lower(t),back),pos(tail(u),lower(y),back),null,[.98,.98,.53,.53])
    }
    if(open)return
    if(options.insert)return options.insert(l+left,r-right,sill,lower(head),back,lower(jamb))
    if(alcove||far)fill(l-.004,r+.004,bottom-.004,head+.004,back,unlit,'paint')
    else{
      const count=options.lights??clamp(Math.round(w/(old?.905:1.122)),1,9)
      // A generic display also shows retail stock on its side walls.
      // Reserve it for low commercial openings and the fitted portals.
      const room=options.room||p.kind===7||p.kind===8||!door&&sill>p.base+2.75
      const tex=room?roomUV(seed,w,H,p):elevationUV(door?16:24,seed,1,count)
      b.face('urbanGlass',0x333a3b,pos(l,bottom,back),pos(r,bottom,back),
        pos(r,head,back),pos(l,head,back),tex,[.66,.66,round?.62:.93,round?.62:.93])
      if(b.level<2){
        const thick=door?.069:old?.045:.055,z=back+.037,light=shade(sash,.87)
        const panes=old&&close?Math.max(count,Math.round(w/.425)):count
        const pitch=w/panes
        const transom=options.meeting?sill+(jamb-sill)*options.meeting:
          door?Math.min(jamb-.2,sill+2.11):jamb-Math.min(.49,(jamb-sill)*.259)
        for(let k=0;k<=panes;k++){
          const m=l+k*pitch
          const t=round?Math.sqrt(Math.max(0,1-((m-a)/radius)**2))*round:0
          const wide=!k||k===panes||Math.abs(k*count/panes-Math.round(k*count/panes))<.01
          const dx=wide?thick:.023
          fill(m-dx*.5,m+dx*.5,sill,jamb+t,z,wide?sash:light,'paint')
        }
        const rail=(y,h)=>fill(l,r,y-h*.5,y+h*.5,z+.006,sash,'paint')
        rail(sill+.033,.067)
        rail(jamb-.026,.056)
        if(jamb-sill>1.098){
          rail(transom,door?.088:.059)
          if(stack||old&&!door)rail((sill+transom)*.5,.045)
          if(close&&old&&!door&&transom-sill>1.52){
            for(const q of [.25,.75])rail(sill+(transom-sill)*q,.021)
          }
        }
        if(close&&door){
          fill(l,r,sill,sill+.308,back+.05,light,'paint')
          for(const s of [-1,1])bar(a+s*.121,sill+.78,a+s*.121,sill+1.19,back+.094,.024,0xbeb9ab)
        }
        if(round&&close&&old)for(const s of [-1,1])bar(a,jamb,a+s*radius*.707,jamb+round*.707,z+.009,.025,sash)
      }
    }
    if(!door&&!far){
      const lip=old?.103:.056
      band(l-.065,r+.065,sill-lip,sill+.014,offset+(old?.104:.06),back-.01,trim,true,b.level<2)
    }
    if(round&&edge>.002){
      for(const x of [l-edge,r])fill(x,x+edge,sill,jamb,offset+.033,trim,'paint')
    }
  }
  return {b,e,p,pos,poly,fill,band,bar,window,far,close}
}
