import {frame} from './architecture-frame.js'
import {lloydAxis,lloydPoint,isLloyd,deck,edge,rim,toe,going,rise,raised,eastLevel,westLevel,flare,padStart,
  middleLevel,lipInner,lipOuter}
  from './architecture-lloyd-plan.js'
import {landings} from './architecture-lloyd-landings.js'
import {lloydRoof,top} from './architecture-lloyd-roof.js'

const signs=[-1,1]
const concrete=0x9d9d93,rimTone=0xb6b7af,edgeTone=0xe3e4d8,steel=0x939b9a,blue=0x182d58,navy=0x162646
const floorTone=0x919da9,foot=10.01,soffit=0xc5cac7
const yaw=-lloydAxis[2]

// Place round painted columns, their larger cast sockets and the
// rain heads under the perimeter gutter. Solids follow the sockets.
function supports(b,f){
  for(const j of signs)for(const i of signs){
    for(const x of [2.61,7.82,13.01,18.27]){
      const u=i*x,v=j*7.68
      if(!f.far)b.hit(...lloydPoint(u,v),.37,.37,yaw)
      if(b.level){
        f.line([u,deck,v],[u,16.04,v],.195,blue)
        continue
      }
      b.at(lloydAxis[0],0,lloydAxis[1],yaw,()=>{
        b.pipe([u,deck,v],[u,16.001,v],.092,blue,'paint',.092,8,false)
        b.pipe([u,deck-.01,v],[u,deck+.334,v],.193,0x92999a,'paint',.193,8)
        if(x===13.01||x===2.61){
          const w=u+.26*i
          b.pipe([w,deck-.01,j*7.746],[w,15.89,j*7.746],.051,steel,'metal',.051,7,false)
          b.pipe([w,15.86,j*7.746],[w,15.934,j*8.04],.051,steel,'metal',.051,7,false)
        }
      })
    }
    if(!f.far){
      f.line([18.29*i,deck,2.66*j],[18.29*i,15.99,2.66*j],.115,blue)
      b.hit(...lloydPoint(18.29*i,2.66*j),.136,.136,yaw)
    }
  }
}

// Wide bays below the triangular clerestories. Keep a small transom
// above the long panes and the higher landing at the public entrance.
function lounge(b,f){
  f.box(0,15.904,0,37.79,.161,16.016,0xc0c5c6,soffit,true)
  for(const i of signs){
    const H=(t,h,off=0)=>[t*i,h,(5.51+off)*i]
    const G=(t,h,off=0)=>[(16.14+off)*i,h,-t*i]
    for(const side of [H,G]){
      const end=side===G,w=end?5.51:16.14,n=end?8:22
      const rail=(a,t,c,y,weight=.074,k=.045,col=blue)=>
        f.line(side(a,t,k),side(c,y,k),weight,col,.079)
      const base=deck+.044,head=15.894
      f.glass(end?0x425057:0x374751,0,n,1,side(-w,base),side(w,base),
        side(w,head),side(-w,head),end?4:6)
      rail(-w,15.54,w,15.54)
      rail(-w,base,w,base,.132)
      if(f.coarse)continue
      for(let k=0;k<=n;k++){
        const t=w*(k*2/n-1)
        rail(t,base,t,head)
      }
      if(!end)continue
      const high=i>0?raised:deck
      rail(-1.38,high,1.38,high,.129,.114)
      rail(-1.38,high+2.03,1.38,high+2.03,.125,.114)
      for(const dir of signs){
        rail(1.365*dir,high,1.365*dir,high+2.03,.098,.114)
        rail(.044*dir,high,.044*dir,high+2.03,.067,.12)
        rail(1.35*dir,high+.734,0,high+.734,.121,.132)
        rail(.213*dir,high+.785,.213*dir,high+1.16,.033,.212,steel)
      }
    }
  }
  if(!f.coarse){
    const [x,z]=lloydPoint(16.543,.87)
    b.at(x,0,z,Math.PI*.5+yaw,()=>b.label('HOME',0,19.53,0,1.747,.972,0xe5e5dc,blue,'vinyl'))
  }
}

// Each flight breaks the concrete seat risers into two treads.
// The four white aisles divide the six rows into three bays.
function bank(f,i,j){
  const V=t=>j*t,P=(x,y,w)=>[i*x,y,V(w)]
  const span=(left,right,num,isStair,light)=>{
    const increment=rise/num,g=going(j)/num
    for(let k=0;k<6*num;k++){
      const y=deck-increment*(k+1),w=rim+g*k
      const col=light?edgeTone:k%3===0?rimTone:0xacada4
      top(f,col,P(left,y,w),P(right,y,w),P(right,y,w+g),P(left,y,w+g))
      const a=i*j>0?left:right,c=i*j>0?right:left
      const z=w+g,low=k+1===6*num?foot:y-increment
      f.face(light?0xc0c1b8:0x88887e,P(a,low,z),P(c,low,z),P(c,y,z),P(a,y,z),22)
      if(!f.coarse&&isStair){
        top(f,edgeTone,P(a,y+.008,z-.102),P(c,y+.008,z-.102),P(c,y+.008,z),P(a,y+.008,z))
        top(f,0xd3b777,P(a,y+.012,z-.022),P(c,y+.012,z-.022),P(c,y+.012,z),P(a,y+.012,z))
      }
      const closure=(x,l,r)=>f.face(concrete,P(x,foot,l),P(x,foot,r),P(x,y,r),P(x,y,l),22)
      if(left===1.5)closure(left,i*j>0?w:z,i*j>0?z:w)
      if(right===18.38)closure(right,i*j>0?z:w,i*j>0?w:z)
      // Half-riser returns where stair treads meet the flanking seats.
      if(isStair&&k%2===0)for(const x of [left,right]){
        if(x===1.5)continue
        const [l,r]=(x===left)===(i*j>0)?[w,z]:[z,w]
        f.face(0x98998e,P(x,y-increment,l),P(x,y-increment,r),P(x,y,r),P(x,y,l))
      }
    }
  }
  if(f.far)span(1.5,18.38,1,false,false)
  else if(f.coarse){
    span(1.5,2.78,2,true,false)
    span(2.78,9.458,1,false,false)
    span(9.458,10.622,2,true,false)
    span(10.622,18.38,1,false,false)
  }
  else{
    span(1.5,2.78,2,true,false)
    span(2.78,7.03,1,false,false)
    span(7.03,7.48,1,false,true)
    span(7.48,9.458,1,false,false)
    span(9.458,10.622,2,true,false)
    span(10.622,12.27,1,false,false)
    span(12.27,12.72,1,false,true)
    span(12.72,18.38,1,false,false)
  }
}

function terraces(f){
  f.box(0,foot,0,3,deck-.297-foot,11.02,0xb0b1a7)
  f.box(0,deck-.306,0,edge*2,.306,rim*2,0xa9b0b1,floorTone,true)
  for(const i of signs){
    f.box(i*9.91,foot,0,16.82,deck-.31-foot,15.88,concrete)
    for(const j of signs){
      bank(f,i,j)
      if(!f.coarse){
        f.line([i*1.485,10.67,j*(toe(j)+.01)],[i*1.485,13.29,j*7.91],.084,edgeTone,.11)
        f.line([i*1.47,10.68,j*toe(j)],[i*1.47,11.59,j*toe(j)],.052,steel)
        f.line([i*1.47,11.59,j*toe(j)],[i*1.47,14.216,j*7.794],.056,steel)
      }
    }
    // Rail across the gap over the recessed ground-level opening.
    if(!f.far){
      for(const h of [deck+.52,deck+.972])f.line([-1.51,h,i*7.805],[1.51,h,i*7.805],.057,steel)
      for(const u of [-1.47,0,1.47])f.line([u,deck,i*7.806],[u,deck+.972,i*7.806],.053,steel)
    }
  }
}

function runway(f,east){
  const dir=east?1:-1,u0=dir*edge,u1=east?flare:padStart,w=east?1.76:.77
  const level=east?eastLevel:westLevel
  const a=level(u0),b=level(u1)
  top(f,floorTone,[u0,a,-w],[u0,a,w],[u1,b,w],[u1,b,-w])
  f.face(0x70736e,[u0,a-.19,w*dir],[u0,a-.19,-w*dir],[u1,b-.19,-w*dir],[u1,b-.19,w*dir])
  for(const j of signs){
    const P=(u,t,k)=>[u,level(u)+t,k*j]
    const [l,r]=dir*j>0?[u0,u1]:[u1,u0]
    f.face(rimTone,P(l,-.193,w),P(r,-.193,w),P(r,0,w),P(l,0,w))
    if(east){
      f.face(0xc6c7c1,P(l,-.006,w),P(r,-.006,w),P(r,.761,w),P(l,.761,w),22)
      f.face(0xc6c7c1,P(r,-.006,w-.163),P(l,-.006,w-.163),P(l,.761,w-.163),P(r,.761,w-.163),22)
      top(f,edgeTone,P(l,.761,w),P(r,.761,w),P(r,.761,w-.163),P(l,.761,w-.163))
      for(const u of [l,r]){
        const [p,q]=u===l?[w-.163,w]:[w,w-.163]
        f.face(0xc7c8bf,P(u,0,p),P(u,0,q),P(u,.761,q),P(u,.761,p))
      }
    }
    if(!f.coarse){
      const z=w-.096
      f.line(P(l,.958,z),P(r,.958,z),.061,steel)
      if(!east)f.line(P(l,.47,z),P(r,.47,z),.044,steel)
      const count=east?4:6
      for(let i=0;i<=count;i++){
        const u=l+(r-l)*i/count
        f.line(P(u,east?.731:0,z),P(u,.958,z),.046,steel)
      }
      const A=[u0,deck+.989,w*j],B=[u0,deck+.989,7.72*j]
      f.line(A,B,.059,steel)
      f.line([u0,deck+.51,w*j],[u0,deck+.51,7.72*j],.047,steel)
      for(let i=0;i<=4;i++){
        const z=j*(w+(7.72-w)*i/4)
        f.line([u0,deck,z],[u0,deck+.989,z],.05,steel)
      }
    }
  }
  if(east){
    const x=(16.14+edge)/2
    f.box(x,deck,0,edge-16.14,middleLevel-deck,lipOuter*2,0xb8c0c1,floorTone)
    f.box(x,middleLevel,0,edge-16.14,raised-middleLevel,lipInner*2,0xb8c0c1,floorTone)
    f.box((24.62+flare)/2,foot,0,flare-24.62,b-foot-.145,3.51,concrete)
  }
}

export function lloydStadium(b,r){
  if(!isLloyd(r))return false
  const f=frame(b,lloydAxis,0)
  terraces(f)
  lounge(b,f)
  supports(b,f)
  runway(f,true)
  runway(f,false)
  landings(b,f)
  lloydRoof(b,f)
  return true
}
