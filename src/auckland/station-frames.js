import {sign} from './station-furniture.js'

const steel=0x5e666c,bright=0xc1c4c3,black=0x202731
export function curtain(b,A,B,low,high,step=1.469,post=steel){
  const [x,z]=A,[u,v]=B,span=Math.hypot(x-u,z-v)
  const n=Math.ceil(span/(b.level===2?step*2.4:step))
  const get=(h,t)=>typeof h==='function'?h(t):h
  const point=(t,h)=>[x+(u-x)*t,get(h,t),z+(v-z)*t]
  const l=point(0,low),r=point(1,low),m=point(0,high),p=point(1,high)
  b.face('screenGlass',0xa6bfc8,l,r,p,m)
  b.line(...l,...r,.198,.184,post,'metal')
  b.line(...m,...p,.124,.116,post,'metal')
  for(let i=0;i<=n;i++){
    const t=i/n,a=point(t,low),c=point(t,high),h=c[1]-a[1]
    if(h>.01)b.box(a[0],a[1]+h*.5,a[2],.079,h,.102,post,'metal')
  }
  if(!b.level&&m[1]-l[1]>3.274&&p[1]-r[1]>3.274){
    b.line(l[0],l[1]+2.641,l[2],r[0],r[1]+2.641,r[2],.061,.083,post,'metal')
    b.line(l[0],l[1]+1.121,l[2],r[0],r[1]+1.121,r[2],.024,.012,bright,'paint')
  }
}

// The two entrance frames of a lift sit on their own floor levels.
export function lift(b,x,z,base,y,yaw,options={}){
  const w=options.w||2.527,d=options.d||2.83
  const h=y-base+2.973,finish=options.color||0x8d948e
  b.at(x,base,z,yaw,()=>{
    b.box(0,h*.5-.251,0,w,h+.502,d,finish,'pierFace',.514)
    b.box(0,h-.119,0,w+.174,.273,d+.16,steel,'metal')
    for(let side of [-1,1]){
      b.box(side*(w*.5-.067),h*.5,d*.5,.121,h,.206,steel,'metal')
      if(b.level<2){
        b.box(side*w*.5,h*.5,-d*.47,.121,h,.158,steel,'metal')
        b.box(side*w*.5,h*.5,.042,.041,h,d-.363,0x1e3c45,'metal')
        for(let i=1;i<5;i++)b.box(side*w*.5,h*i/5,0,.101,.068,d-.098,black,'metal')
      }
    }
    for(let i=0;i<=1;i++){
      b.at(0,i*(y-base),0,i&&options.reverse?Math.PI:0,()=>{
        b.box(0,1.143,d*.5+.049,1.839,2.294,.143,steel,'metal')
        b.box(0,1.092,d*.5+.124,1.637,2.184,.033,black)
        if(b.level===2)return
        for(let side of [-1,1]){
          b.box(side*.404,1.093,d*.5+.147,.795,2.151,.044,bright,'metal',.454)
          b.box(side*.398,1.42,d*.5+.173,.626,1.204,.028,0x284245,'metal')
          b.box(side*.401,1.003,d*.5+.19,.751,.045,.012,0xe6c73b)
        }
        b.box(0,2.431,d*.5+.051,1.01,.233,.125,black)
        sign(b,'name','Lift',0,0,2.431,d*.5+.118,.973,.204)
        b.box(.987,1.08,d*.5+.061,.128,.232,.109,black,'metal')
        b.box(.987,1.092,d*.5+.118,.057,.058,.009,0x4ec297,'stationLight')
      })
    }
  })
}

export function roofLeaf(b,edge,face,uv,options={}){
  const {cap=0x4b535a,trim=0x2a3034,cedar=0xb47c55,left=false,right=false}=options
  // Four corners run around the ceiling in a downward-facing winding.
  const [A,B,C,D]=edge
  const [a,c,d,f]=face
  b.face('stationTimber',cedar,A,B,C,D,uv)
  b.face('metal',cap,a,f,d,c,null,[.918,.976,1,.974])
  b.face('metal',trim,A,a,c,B)
  b.face('metal',trim,C,d,f,D)
  if(left)b.face('metal',trim,A,D,f,a)
  if(right)b.face('metal',trim,C,B,c,d)
}
