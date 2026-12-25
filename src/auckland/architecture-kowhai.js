// The garden walk crosses the pavilion. Model both faces of the CLT
// wall and the room between them.
import {frame} from './architecture-frame.js'
import {finishUV,counter,contact} from './architecture-showroom-room.js'
import {facade} from './architecture-survey-wall.js'
import {gardens,axis,kowhaiPoint,floor,roofHeight,shell,gaps,kowhaiID} from './architecture-kowhai-plan.js'
import {gardenRoof} from './architecture-kowhai-roof.js'
import {kowhaiApron} from './architecture-kowhai-grounds.js'
import {quailApartments} from './architecture-quail.js'

const cedar=0x885d45,gold=0xdda331,pine=0xc79e73
const head=floor+2.268
const chips=[0x81583d,0x996345,0x8a5839,0x775544,0x9f6b47,0x81583d,0x956949,0x925e3d]
function elevation(b,A,B){
  const [x,z]=kowhaiPoint(A),[u,v]=kowhaiPoint(B),width=Math.hypot(u-x,v-z)
  return facade(b,{x,z,w:width,nx:(z-v)/width,nz:(u-x)/width},
    {body:cedar,material:'paint',frame:gold,trim:gold,base:floor})
}
function inside(w,l,r,y,h,t=h,col=pine){
  if(w.far||r-l<.001||h<=y)return
  const pt=(u,v)=>w.pos(u,v,-.052)
  w.b.face('archAisle',col,pt(r,y),pt(l,y),pt(l,h),pt(r,t),
    finishUV(40,r-l,h-y),[.862,.862,.953,.953])
}
function solid(w,l,r,y,h,key){
  if(r<=l||h<=y)return
  w.fill(l,r,y,h,0,w.close?0x513727:cedar)
  inside(w,l,r,y,h)
  if(!w.close)return
  for(let j=0;y+.202*j<h-.016;j++){
    const a=y+.202*j,d=Math.min(h,a+.193)
    let u=l,k=j*7+key
    while(r-u>.023){
      k++
      let t=Math.min(r,u+.158+((k*19+key*j)%7)*.032)
      if(t>r-.062)t=r
      w.fill(u,t-.006,a,d,.011,chips[(k*5+j*6)%8])
      u=t
    }
  }
}

function glazing(w,left,right,sill,top,n,gap){
  // An opaque reveal behind each external frame, a transparent pane
  // at mid-depth and a second painted face visible from the room.
  function bar(l,r,y,h){
    if(r-l<.001)return
    w.band(l,r,y,h,.035,-.087,gold,true,!w.far)
    inside(w,l,r,y,h,h,gold)
  }
  bar(left,right,top-.058,top)
  if(gap){
    bar(left,gap[1],sill,sill+.058)
    bar(gap[2],right,sill,sill+.058)
    bar(gap[1],gap[2],sill,sill+.009)
  }else bar(left,right,sill,sill+.058)
  const stations=[]
  for(let i=0;i<=n;i++){
    const t=left+(right-left)*i/n
    if(!gap||t<gap[1]+.001||t>gap[2]-.001)stations.push(t)
  }
  if(gap&&n===1)stations.splice(1,0,gap[1],gap[2])
  for(const [i,t] of stations.entries()){
    bar(Math.max(left,t-.034),Math.min(right,t+.034),sill,top)
    if(!i)continue
    const u=stations[i-1]
    if(gap&&Math.abs(t-gap[2])<.001&&Math.abs(u-gap[1])<.001)continue
    w.fill(u,t,sill+.053,top-.053,-.024,w.far?0x44484a:0xaebbbd,w.far?'paint':'screenGlass')
    if(!w.close||sill>floor+.23)continue
    for(let v=u+.092;v<t-.06;v+=.156)w.fill(v-.026,v+.027,floor+.906,floor+.936,-.014,0xd2d3cc,'paint')
  }
}
function wall(b,i){
  const A=shell[i],B=shell[(i+1)%shell.length]
  const w=elevation(b,A,B),width=w.e.w
  const gap=gaps.find(q=>q[0]===i)
  const low=roofHeight(...A)-.137,high=roofHeight(...B)-.137
  w.fill(0,width,24.27,floor,0,0x514339)
  w.poly([[0,head],[width,head],[width,high],[0,low]])
  inside(w,0,width,head,low,high)
  if(i===3||i===9||i===8){
    glazing(w,0,width,floor,head,i===8?1:6,gap)
  }else if(i===1||i===2||i===5||i===10||i===11){
    const a=width*.5-.314,d=a+.628,sill=floor+.294
    solid(w,0,a,floor,head,i*11)
    solid(w,d,width,floor,head,i*13)
    solid(w,a,d,floor,sill,i)
    glazing(w,a,d,sill,head,1)
  }else solid(w,0,width,floor,head,i)
}

// Use the existing timber, carpet and lamp finishes with the same
// changing indoor light as other rooms visible from the street.
function room(b,f){
  const carpet=0x48454b
  const uv=([x,y,z])=>[-2*128-12-x,z]

  for(const [i,[x,z]] of shell.entries()){
    const [u,v]=shell[(i+1)%shell.length]
    const p=[[0,floor,0],[x,floor,z],[u,floor,v]]
    if(f.far)f.face(carpet,...p)
    else b.face('archAisle',carpet,...p,null,p.flatMap(uv),[1,.769,.769])
  }
  if(f.far)return
  // A white island and paired pendants sit off the axis between the
  // two open doors. The private rooms remain behind the timber divider.
  const cabinet=0xddd9ce,edge=0xedece8
  function box(x,y,z,w,h,d,tone){
    counter(b,x,y+h*.5,z,w,h,d,tone,.855)
  }
  function fixed(x,z,w,h,d,col){
    box(x,floor,z,w,h,d,col)
    b.hit(x,z,w,d)
  }
  fixed(-3.23,-1.933,.637,2.49,3.344,cabinet)
  fixed(-2.848,-3.73,1.017,2.383,.655,cabinet)
  fixed(-2.873,-1.682,.387,.902,1.882,0xc5c1b8)
  fixed(-1.623,-1.076,.751,.912,2.931,0xd4d1c9)
  box(-1.623,floor+.909,-1.078,.813,.049,3.008,edge)
  box(-2.801,floor+.896,-1.68,.469,.046,1.928,edge)
  box(-2.83,floor+1.675,-1.68,.283,.793,1.939,cabinet)
  if(!f.coarse){
    contact(b,-1.623,-1.076,.751,2.931,carpet)
    box(-2.901,floor+.944,-1.68,.032,.729,1.894,0xf6eacb)
    const strip=-2.823,y=floor+1.658
    b.face('archAisle',0xffecc0,[strip,y,-.786],[strip,y,-2.574],
      [strip,y+.021,-2.574],[strip,y+.021,-.786],finishUV(5,1.788,.021))
    box(-2.862,floor+.935,-2.137,.351,.018,.548,0x797b7c)
    box(-2.794,floor+.952,-2.494,.031,.299,.031,0xd6d5cf)
    box(-2.794,floor+1.226,-2.395,.031,.031,.203,0xd6d5cf)
    box(-2.309,floor+.709,-3.674,.082,.629,.663,0x2d2d2e)
    box(-2.249,floor+1.215,-3.674,.047,.029,.574,0x929390)
    for(let j=0;j<=6;j++){
      box(-2.672,floor+1.686,-2.628+j*.315,.022,.767,.017,0x99968f)
      box(-2.676,floor+.04,-2.61+j*.314,.013,.844,.011,0x96948b)
    }
    const ribs=b.level?19:38
    for(let j=0;j<ribs;j++)box(-1.252,floor+.021,-2.504+j*2.926/ribs,.051,.882,b.level?.052:.029,edge)
    function light(x,y,z,h,r){
      const uv=b.batch('archAisle').u,start=uv.length
      const curve=h>.141&&!b.level?.04:0
      const ring=(a,d,w,u)=>b.pipe([x,y+a,z],[x,y+d,z],w,0xfff1d3,'archAisle',u,b.level?6:10)
      ring(curve,h-curve,r,r)
      if(curve){
        ring(0,curve,.056,r)
        ring(h-curve,h,r,.056)
      }
      for(let i=start;i<uv.length;i+=2)uv[i]=-5*128-uv[i]
    }
    for(const z of [-1.892,-.365]){
      box(-1.634,27.712,z,.016,.921,.016,0x3f3d36)
      light(-1.634,27.458,z,.275,.089)
    }
    for(const z of [-1.7,1.7])for(const x of [-4.75,-2.485,.27,3.25,5.77]){
      light(x,roofHeight(x,z)-.202,z,.035,.071)
    }
    if(!b.level)b.at(-1.622,floor+.958,.149,0,()=>{
      b.pipe([0,0,0],[0,.127,0],.068,0xceac86,'archAisle',.082,10)
      for(let j=0;j<20;j++){
        const t=j*2.4,d=.116+j%5*.035,h=.337-j%5*.031
        const c=Math.cos(t),s=Math.sin(t)
        const a=[0,.115,0],l=[d*c*.51-s*.026,h,d*s*.51+c*.026]
        const r=[d*c*.51+s*.026,h,d*s*.51-c*.026],p=[d*c,h+.074-d*.5,d*s]
        b.face('archAisle',0x52713a,a,l,p,r)
        b.face('archAisle',0x426033,a,r,p,l)
      }
    })
  }
}

export function gardenBuildings(b,r){
  const u=gardens.unit(r)
  if(!u)return false
  if(u.id!==kowhaiID)quailApartments(b)
  else{
    const f=frame(b,axis,0)
    for(let i=0;i<shell.length;i++)wall(b,i)
    if(f.far)room(b,f)
    else b.at(axis[0],0,axis[1],-axis[2],()=>{
      room(b,f)
      kowhaiApron(b)
    })
    gardenRoof(b,f,shell)
  }
  return true
}
