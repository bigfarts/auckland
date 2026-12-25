// Port straddle carrier maintenance shelter. See cement-terminal.md for
// the builder's dimensions and photos, plus the laser fit and walk checks.
import {frame} from './architecture-frame.js'
import {maintenance as m,maintenancePlan} from './architecture-maintenance-plan.js'

const {half,span,radius,wall,out,inside,post,floor,level,head,deck,door,lintel}=m
const metal=0x83888b,aluminium=0xbabec2,dark=0x555963,grey=0xa6a9ae,light=0xc2c5c7
const sides=[-1,1]
const steel=[0x9ea2a6,0xa9acaf,0xb3b5b6,0xa4a7aa,0xacafb3]

function fabric(f){
  const n=f.far?16:f.coarse?24:40
  const pt=(x,z,h=0)=>[x,m.top(x,z)-h,z]
  const v=k=>radius*Math.sin((2*k/n-1)*Math.asin(span/radius))
  // A taut fabric skin, without iron roof seams or cabin glazing.
  for(let j=1;j<=n;j++){
    const a=v(j-1),b=v(j)
    f.face(0xe3e2dc,pt(-half,b),pt(half,b),pt(half,a),pt(-half,a))
    f.face(0xdad7cb,pt(-half,a,.075),pt(half,a,.075),pt(half,b,.075),pt(-half,b,.075))
    for(const s of sides){
      const l=s<0?a:b,r=s<0?b:a,x=s*half
      f.face(0xd4d5d2,pt(x,l,.151),pt(x,r,.151),pt(x,r),pt(x,l))
    }
  }
  for(const s of sides){
    const l=-s*half,r=-l,z=s*span
    f.face(light,pt(l,z,.151),pt(r,z,.151),pt(r,z),pt(l,z))
    f.box(0,head-.018,z-s*.046,half*2,.102,.169,metal)
  }
  if(f.far)return
  // The exposed ribs repeat twice per container, with continuous
  // tensioning runs at the crown and the two shoulders.
  for(const z of [-5.92,-3.05,0,3.05,5.92])
    f.line(pt(-wall,z,.108),pt(wall,z,.108),.066,metal)
  for(let k=-3;k<=3;k++){
    const x=k*wall/3
    for(let j=0;j<16;j++){
      const a=v(n*j/16),b=v(n*(j+1)/16)
      const p=(side,z,d=.197)=>pt(x+side*.057,z,d)
      f.face(metal,p(-1,a),p(1,a),p(1,b),p(-1,b),25)
      for(const s of sides){
        const l=s<0?a:b,r=s<0?b:a
        f.face(grey,p(s,l),p(s,r),p(s,r,.069),p(s,l,.069),25)
      }
    }
  }
}

function stacks(f){
  for(const s of sides){
    const mid=s*(inside+post)
    if(f.far){
      f.box(0,2.63,mid,wall*2,head-2.63,post*2,grey)
      continue
    }
    for(let i=0;i<5;i++){
      const y=floor+i*level,bottom=i?y:2.64
      for(let j=-1;j<=1;j++){
        const x=j*wall*2/3
        f.box(x,bottom,mid,wall*2/3-.012,y+level-bottom,2*post,steel[(i+j+5)%5])
      }
      f.box(0,y+level-.083,mid,wall*2,.083,2*post+.036,metal)
      if(f.coarse)continue
      for(const d of sides){
        const u=d*(wall+.019)
        const plate=(l,r,lo,hi,x,tone)=>f.face(tone,[x,lo,mid-d*l],[x,lo,mid-d*r],
          [x,hi,mid-d*r],[x,hi,mid-d*l],25)
        plate(-post,post,y,y+level,u,dark)
        for(const j of sides){
          const left=j<0?-1.158:.021
          plate(left,left+1.136,y+.081,y+level-.104,u+d*.017,light)
          for(let k=0;k<4;k++){
            const bottom=y+.376+.616*k
            plate(left+.055,left+1.081,bottom,bottom+.174,u+d*.029,0x838990)
          }
          for(const k of [.145,.986]){
            const v=mid-d*(left+k)
            f.strip([u+d*.049,y+.063,v],[u+d*.049,y+level-.062,v],.049,dark,[d,0,0],25)
            f.strip([u+d*.055,y+.093,v],[u+d*.055,y+level-.101,v],.027,aluminium,[d,0,0],25)
          }
        }
      }
    }
    // Full-height ribs on the long sides. The horizontal rails above
    // the folded steel sit proud of the ribs at each twistlock joint.
    for(let j=-3;j<=3;j+=2){
      const x=j*wall/3-(Math.abs(j)===3?Math.sign(j)*.058:0)
      f.box(x,floor,mid,.116,head-floor,2*post+.047,metal)
    }
    if(f.coarse)continue
    for(const side of sides){
      const z=mid+side*(post+.006)
      for(let j=0;j<132;j++){
        const x=(j+.5)*wall/66-wall
        f.strip([x,floor,z],[x,head,z],.071,0x85898c,[0,0,side],25)
        f.strip([x+.046,floor,z],[x+.046,head,z],.018,light,[0,0,side],25)
      }
    }
  }
}

function platform(f){
  // Four units across the H. The first one is pierced by a personnel
  // door visible straight through both ends in the original installation.
  for(const s of sides)
    f.box(0,2.7,s*(door+inside)/2,post*2,lintel-2.7,inside-door,0x8d9394)
  f.box(0,lintel,0,post*2,deck-lintel,inside*2,0x95999b,grey,true)
  f.box(0,deck,0,post*2+.42,.217,inside*2,aluminium,grey,true)
  if(f.far)return
  for(const s of sides){
    for(const d of sides)
      f.box(s*post,3.114,d*(door+.045),.118,lintel-3.114,.09,metal)
    for(let i=1;i<=4;i++)f.box(s*post,floor+i*level-.107,0,.062,.107,inside*2,metal)
    const x=s*(post+.158)
    for(let i=-4;i<=4;i++){
      const z=i*1.484
      f.line([x,deck+.19,z],[x,deck+1.364,z],.049,metal)
    }
    for(const h of [deck+.77,deck+1.353])f.line([x,h,-inside],[x,h,inside],.049,aluminium)
    if(f.coarse)continue
    for(let j=-21;j<=21;j++){
      const z=j*.277
      f.strip([s*(post+.008),Math.abs(z)<door?lintel:floor,z],
        [s*(post+.008),deck,z],.087,metal,[s,0,0],25)
    }
  }
}

function access(f){
  // Three runs and short landings alongside the north stack. The
  // industrial stair is equipment, independent of the walking plane.
  const [a,b,z]=m.stairs
  const h=deck+.214,run=(b-a-2*.82)/3
  for(let j=0;j<3;j++){
    const l=a+j*(run+.82),r=l+run,y=floor+(h-floor)*j/3,t=y+(h-floor)/3
    for(const d of sides){
      const v=z+d*.51
      f.line([l,y,v],[r,t,v],.112,aluminium,.219)
      f.line([l,y+1.017,v],[r,t+1.017,v],.045,light)
      for(let k=0;k<=2;k++){
        const x=l+run*k*.5,base=y+(t-y)*k*.5
        f.line([x,base,v],[x,base+1.044,v],.047,aluminium)
      }
    }
    const next=j<2?.82:-post+.052-r
    f.box(r+next*.5,t-.114,z,next,.114,1.086,metal,aluminium,true)
    if(f.coarse)continue
    for(let k=1;k<=21;k++){
      const v=l+run*k/21,w=v-run/21,u=y+(t-y)*k/21
      f.face(aluminium,[w,u,z+.476],[v,u,z+.476],[v,u,z-.476],[w,u,z-.476],25)
      f.face(metal,[w,u-.046,z-.476],[w,u-.046,z+.476],[w,u,z+.476],[w,u,z-.476],25)
    }
  }
  for(const x of [-17.37,-11.96]){
    const z=-inside+.017
    f.face(dark,[x-.484,3.1,z],[x+.484,3.1,z],[x+.484,5.33,z],[x-.484,5.33,z],25)
    if(!f.coarse)f.box(x+.386,3.179,z+.014,.826,2.058,.034,0xbfc2c4)
  }
}

export function serviceVault(b,r){
  if(!maintenancePlan(r))return false
  const f=frame(b,m.axis,0)
  if(b.level===1)f.coarse=true
  fabric(f)
  stacks(f)
  platform(f)
  if(!f.far){
    const [x,z,t]=m.axis
    b.at(x,0,z,-t,()=>{
      for(const d of sides){
        b.hit(0,d*(inside+post),wall*2,post*2)
        b.hit(0,d*(inside+door)/2,post*2,inside-door)
      }
      const [a,y,v]=m.stairs
      const length=(y-a)*.21
      b.hit(a+length*.5,v,length,1.104)
    })
    if(b.level<2)access(f)
  }
  return true
}
