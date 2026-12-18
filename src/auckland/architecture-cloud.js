// Queens Wharf. Section heights follow the longitudinal and transverse
// survey profiles. The white envelope is a continuous skewed arch with
// a double lateral undulation, not a cylinder.
// https://www.redsteel.co.nz/projects/the-cloud-auckland
// https://www.aucklandlive.co.nz/venue/the-cloud-queens-wharf
// https://www.aucklandconventions.co.nz/news/venue-spotlight-queens-wharf
// https://bestawards.co.nz/spatial/sustainable-spatial-design/jasmax/shed-10/
import {frame} from './architecture-frame.js'

const axis=[1663.38,-1802.47,.3416],length=179.28,bays=30
const glass=0x5f818e,membrane=0xe5e6e5,ivory=0xd8d9d7
const rim=0xbec5c6,shadow=0x4d5357,fascia=0x4a3f39
const interval=length/bays,entrance=2*interval,west=3.437,east=25.521
const c=Math.cos(axis[2]),s=Math.sin(axis[2])
export function underCloud(x,z,r){
  const u=(x-axis[0])*c+(z-axis[1])*s,v=(z-axis[1])*c-(x-axis[0])*s
  return u<west-r||u>east+r||v<entrance-r||v>length-entrance+r
}
const lower=(p,h)=>[p[0],p[1]-h,p[2]]
const arch=(v,a)=>{
  const phase=Math.cos(v*Math.PI*4/length),u=Math.sin(a),w=Math.cos(a)
  const slack=Math.sin(v*Math.PI/interval)**2
  const offset=phase*u
  const x=14.284+(13.44-.114*slack)*u-1.567*phase*w
  const y=4.05+6.39*w-3.64*offset+1.197*offset*offset-.197*slack
  return [x,y,v]
}
const point=(v,t)=>arch(v,(t-.5)*Math.PI)
function endWall(f,sign,n){
  const z=sign>0?length-entrance:entrance
  const end=sign>0?length:0
  const upper=t=>point(z,t)
  const outer=t=>point(end,t)
  const h=3.21
  const x=t=>sign>0?west+(east-west)*t:east-(east-west)*t
  const facade=(t,y,d=0)=>[x(t),y,z+sign*d]
  const grain=f.far?1:6
  for(let j=0;j<n;j++){
    const l=j/n,r=(j+1)/n
    for(let k=0;k<grain;k++){
      const a=outer(l),b=outer(r)
      const low=k*.97/grain,high=(k+1)*.97/grain
      const tint=f.far?fascia:k%2?0x4e3c33:0x604032
      const a0=lower(a,low),b0=lower(b,low),a1=lower(a,high),b1=lower(b,high)
      if(sign>0)f.face(tint,a1,b1,b0,a0)
      else f.face(tint,b1,a1,a0,b0)
    }
    for(const depth of [.04,.967]){
      const a=lower(outer(l),depth),b=lower(outer(r),depth)
      if(!f.far){
        f.line(a,b,.081,rim)
        const inner=[a[0],a[1],a[2]-sign*.31]
        const p=[b[0],b[1],b[2]-sign*.31]
        f.face(fascia,a,inner,p,b)
      }
    }
  }
  // Close the narrow spandrels between the vertical facade and fabric.
  for(const [t,x0] of [[0,west],[1,east]]){
    const near=t?1:0
    let a=0,d=1
    for(let k=0;k<10;k++){
      const m=(a+d)*.5
      if(upper(m)[0]<x0)a=m;else d=m
    }
    const mid=(a+d)*.5
    const origin=[x0,upper(t)[1]-.114,z]
    for(let j=0;j<7;j++){
      const p=upper(near+(mid-near)*j/7),q=upper(near+(mid-near)*(j+1)/7)
      const A=t===1?p:q,B=t===1?q:p
      f.face(0xbac5ca,origin,A,B)
      f.face(0xbac5ca,origin,B,A)
      if(!f.far)f.line(A,B,.093,rim)
    }
  }
  const cols=f.far?7:12
  for(let i=0;i<cols;i++){
    const l=i/cols,r=(i+1)/cols
    // Intersect each mullion with the underside of the asymmetrical rib.
    const at=t=>{
      let a=0,b=1
      for(let k=0;k<11;k++){
        const m=(a+b)/2
        if(upper(m)[0]<x(t))a=m;else b=m
      }
      return facade(t,upper((a+b)/2)[1],0)
    }
    const left=at(l),right=at(r)
    const frame=i%3===0?rim:0x98a4aa
    f.glass(glass,0,1,1,facade(l,-.1),facade(r,-.1),facade(r,h),facade(l,h))
    f.glass(0x75949e,0,1,2,facade(l,h),facade(r,h),right,left)
    f.line(facade(l,-.13),left,i%3===0?.169:.085,frame)
    if(!f.far){
      f.line(facade(l,h-.32,.024),facade(r,h-.32,.024),.104,rim)
      f.line(facade(l,.13,.029),facade(r,.13,.029),.137,rim)
      f.line(facade(l,1.18,.013),facade(r,1.18,.013),.069,ivory)
      f.line(facade(l,h,.022),facade(r,h,.022),.256,rim)
      if(i>1&&i<10){
        const u=(l+r)*.5
        f.line(facade(u,.076,.028),facade(u,h-.237,.028),.063,rim)
        f.line(facade(u-.006,.94,.071),facade(u-.006,1.71,.071),.035,0x777e83)
      }
    }
  }
  f.line(facade(sign>0?0:.07,6.184,.024),facade(sign>0?.93:1,6.184,.024),.128,rim)
  f.box(14.18,-.12,z,22.33,.33,.5,rim)
}
function sides(b,f){
  for(let i=2;i<=bays-2;i++){
    const v=i*interval
    for(const side of [-1,1]){
      const u=side<0?west:east
      const cut=side<0?0:1
      const p=point(v,cut)
      const foot=[u,-.58,v]
      f.line(foot,p,.192,ivory)
      if(i===bays-2)continue
      const q=point(v+interval,cut)
      const t=side<0?v:v+interval,h=side<0?v+interval:v
      const top=side<0?p:q,edge=side<0?q:p
      const left=[u,-.49,t],right=[u,-.49,h]
      const a=[u,top[1]-.14,t],r=[u,edge[1]-.14,h]
      if(i%4===3&&Math.min(a[1],r[1])>3.14)f.glass(glass,0,4,1,left,right,r,a)
      else f.face(i%3===0?0xbbc3c4:0xc8ced0,left,right,r,a)
      f.face(membrane,a,r,edge,top)
      if(!f.far){
        f.face(ivory,top,edge,r,a)
        f.line([u,0,t],[u,0,h],.179,shadow)
        f.line([u,0,t],a,.112,rim)
        f.line(a,r,.106,ivory)
      }
    }
  }
  for(const i of [0,1,bays-1,bays]){
    const z=i*interval
    for(const side of [-1,1]){
      const x=side<0?west:east
      const foot=[x,-.464,z],p=point(z,side<0?0:1)
      f.line(foot,p,.204,rim)
      if(!f.far){
        b.hit(axis[0]+x*c-z*s,axis[1]+x*s+z*c,.229,.229,-axis[2])
        f.box(x,-.421,z,.389,.772,.414,shadow)
        f.line(foot,p,.153,ivory)
      }
    }
  }
}
export function theCloud(b,y){
  const f=frame(b,axis,y)
  const n=f.far?10:b.level===0?25:17,step=f.far?2:b.level===0?4:3
  const side=step*bays
  for(let i=0;i<side;i++){
    const z=i*length/side,t=(i+1)*length/side
    const end=i<step*2||i>=side-step*2
    for(let j=0;j<n;j++){
      const l=j/n,r=(j+1)/n
      const a=point(z,l),p=point(t,l),q=point(t,r),d=point(z,r)
      f.face(membrane,a,p,q,d)
      if(end&&!f.far){
        f.face(0xd8dcdb,lower(d,.196),lower(q,.196),lower(p,.196),lower(a,.196))
        if(i%step===0)f.line(lower(a,.224),lower(d,.224),.11,rim)
      }
      if(i%step===0&&!f.far&&b.level===0)f.line(a,d,.051,0xf0efed)
    }
  }
  endWall(f,1,n)
  endWall(f,-1,n)
  sides(b,f)
}
// Raised photovoltaic array and nine roof lights along the ridgeline.
const shed=[1671.9,-1692.8,.3374],width=24.72,depth=98.23,height=10.204,peak=15.039
const tin=0xc7c8c5,clad=0xdedcd6,battens=0xb1b3b2,black=0x23262b
function panels(f){
  const Y=x=>height+(peak-height)*x/(width*.5)
  const pv=(x,z,h=.112)=>[x,Y(x)+h,z]
  const glazing=0x36415b
  const n=f.far?9:36
  for(let i=0;i<n;i++){
    const v=6.133+i*85.49/n,t=6.133+(i+1)*85.49/n-.043
    f.face(glazing,pv(2.81,v),pv(2.81,t),pv(9.327,t),pv(9.327,v))
    if(!f.far){
      f.line(pv(2.72,v),pv(9.39,v),.058,battens)
      for(let j=1;j<7;j++)f.line(pv(1.737+j*1.084,v),pv(1.737+j*1.084,t),.027,0x6e798d)
    }
  }
  for(let i=0;i<9;i++){
    const z=6.71+10.604*i
    f.box(width*.5,peak-.709,z,3.83,.807,2.97,tin,0x747c80)
    if(!f.far)for(const dx of [-1,0,1]){
      f.box(width*.5+dx*1.177,peak+.092,z,.058,.052,2.93,battens)
    }
  }
}
function ten(f,x,z,sign){
  const face=(colour,l,y,r,t,d=.054)=>{
    f.face(colour,[x+l*sign,y,z+sign*d],[x+r*sign,y,z+sign*d],
      [x+r*sign,t,z+sign*d],[x+l*sign,t,z+sign*d])
  }
  face(black,0,.047,2.012,7.211)
  face(black,-.19,6.184,.15,7.211)
  const p=[[3.71,0],[5.69,0],[6.77,1.23],[6.77,5.92],[5.69,7.211],[3.71,7.211],[2.56,5.92],[2.56,1.23]]
  const q=[[4.54,1.36],[4.85,1.36],[5.25,1.924],[5.25,5.271],[4.85,5.861],[4.54,5.861],[4.13,5.271],[4.13,1.924]]
  const pt=([u,y])=>[x+u*sign,y,z+sign*.055]
  for(let i=0;i<p.length;i++){
    const j=(i+1)%p.length
    f.face(black,pt(p[i]),pt(p[j]),pt(q[j]),pt(q[i]))
  }
}
function gable(f,sign){
  const z=sign>0?depth:0
  const left=sign>0?0:width,right=width-left
  f.face(clad,[left,-.854,z],[right,-.854,z],[right,height,z],[left,height,z],22)
  f.face(clad,[left,height,z],[right,height,z],[width*.5,peak,z])
  ten(f,left+sign*.553,z,sign)
  const d=z+sign*.163
  for(const u of [12,21]){
    const x=left+u*sign
    f.box(x,-.392,d,4.29,4.58,.19,battens)
    f.box(x-.11*sign,-.248,d+sign*.104,3.91,4.17,.11,u===12?0x949999:0x5a6166)
    if(!f.far)for(let j=0;j<13;j++)f.box(x-.11*sign,.225+j*.282,d+sign*.164,3.888,.046,.021,battens)
  }
  for(const x of [0,width]){
    f.line([x,height,z],[width*.5,peak,z],.24,ivory)
    f.box(x,.033,z,.255,height,.49,ivory)
  }
  if(f.far)return
  for(const u of [1.81,4.817]){
    const x=left+u*sign
    f.line([x,.008,d],[x,9.241,d],.089,0xc9c9c7)
  }
  for(let j=0;j<4;j++){
    const x=left+(1.02+j*1.824)*sign
    f.box(x,7.911,d,.397,.642,.055,battens)
    for(let k=0;k<4;k++)f.box(x,7.98+k*.159,d+sign*.026,.393,.043,.041,ivory)
  }
}
export function shedTen(b,y){
  const f=frame(b,shed,y)
  for(const sign of [-1,1]){
    const x=sign<0?0:width
    const z=sign<0?0:depth,t=depth-z
    f.face(tin,[x,height,z],[x,height,t],[width*.5,peak,t],[width*.5,peak,z])
    f.face(clad,[x,-.72,z],[x,-.72,t],[x,height,t],[x,height,z],22)
    f.line([x,height,z],[x,height,t],.278,ivory)
    f.line([x,5.521,z],[x,5.521,t],.187,ivory)
    gable(f,sign)
    for(let i=0;i<14;i++){
      const gap=depth/14
      const v=(i+.5)*gap
      f.box(x,-.118,i*gap,.279,height,gap*.033,ivory)
      if(i%4===0)continue
      const w=gap*.631
      const u=x+sign*.033
      f.box(u,.023,v,.098,4.665,w,battens)
      f.box(u+sign*.053,.113,v,.057,4.317,w-.22,i%3===0?0x848789:0xb3b3ae)
      if(!f.far){
        f.box(u+sign*.083,4.417,v,.123,.299,w,ivory)
        for(let j=1;j<5;j++)f.box(u+sign*.089,.118,v+w*(j/5-.5),.035,4.293,.067,clad)
        const offset=v+.5*gap
        f.box(u+sign*.066,.031,offset,.179,height,.186,rim)
        if(b.level<2){
          for(let k=1;k<13;k++)f.box(u+sign*.093,.014,v+gap*(k/13-.5),.032,9.818,.023,0xc6c7c3)
        }
      }
    }
  }
  panels(f)
}
