import {frame} from './architecture-frame.js'
import {loadingPlan,loadingAxis,wall,split,corner,rear,ridge,tall,low,cover,dock,posts,vents,stacks,service} from './architecture-loading-plan.js'

// Individual joints follow the same control planes at every resolution.
const steel=0x90989a,blue=0x53616c,pale=0xdedfd8,shade=0x525a5d,drip=0xa9aeaa
const side=0xb9b8b0,iron=0xbbb9b0
const top=(x,z)=>[x,tall(x,z),z]
const loft=(x,z)=>[x,low(x,z),z]
function cladding(f,l,r,foot,tone,material=22){
  f.face(tone,[l[0],foot,l[2]],[r[0],foot,r[2]],r,l,material)
}
const edge=(f,a,b,c=drip,d=.14)=>f.face(c,[a[0],a[1]-d,a[2]],[b[0],b[1]-d,b[2]],b,a,25)

function halls(f){
  const A=loft(0,rear),B=loft(split,rear),C=loft(split,0),D=loft(0,0)
  // The low, nearly flat membrane falls to its outer perimeter.
  // Overlap the high wall flashing by 47 mm. Matching x positions
  // alone leave narrow cracks after independent 1/32 m packing.
  for(const [x,w] of [[0,18],[18,split+.047]])for(const [a,b] of [[rear,-21],[-21,0]])
    f.face(0xe0dfd9,loft(x,b),loft(w,b),loft(w,a),loft(x,a),25)
  cladding(f,A,D,28.12,side)
  cladding(f,B,A,28.12,side)
  const front=(x,y)=>[x,y,-.526-.0047*x]
  const e=front(0,37.64),g=front(split,37.65)
  cladding(f,e,g,28.12,0xc4c3bc)
  const a=front(0,35.46)
  const p=e[2]-.473,q=g[2]-.473
  cladding(f,[split,g[1],q],[0,e[1],p],35.52,0xc5c2bb)
  cladding(f,[0,e[1],p],e,35.51,0xc5c2bb)
  f.face(drip,e,g,[split,g[1],q],[0,e[1],p],25)
  edge(f,D,C)
  f.face(shade,[0,D[1]-.13,0],[0,D[1]-.13,-.68],[split,C[1]-.13,-.72],[split,C[1]-.13,0],25)

  // Wall registration is inward of the drip line. The far wall meets
  // a neighbouring workshop on the true surveyed party line.
  const rd=ridge(split)
  const end=(94.09+.0976*(ridge(94.09)))/(1+.0976*.018)
  const m=top(split,rd),n=top(end,ridge(end))
  const right=corner(wall(94))
  const l=top(split,wall(split)),r=top(right,wall(right)),j=top(split,rear),k=top(corner(rear),rear)
  f.face(iron,l,r,n,m,27)
  f.face(iron,m,n,k,j,27)
  cladding(f,j,m,35.47,0xb9b8b0,25)
  cladding(f,m,l,35.47,0xb9b8b0,25)
  cladding(f,k,j,28.1,side)
  cladding(f,n,k,28.1,side)
  cladding(f,r,n,28.1,side)
  // The upper roof drains behind a sloping parapet. The outer row
  // of high returns is separated from the first sheets by 0.56 m.
  const fascia=(x,z=0)=>[x,40.326,wall(x)+z]
  const ca=fascia(split),cb=fascia(right),cc=fascia(right,-.492),cd=fascia(split,-.492)
  cladding(f,ca,cb,28.1,0xcacac6)
  cladding(f,cb,cc,39.71,side)
  cladding(f,cc,cd,39.71,steel,25)
  cladding(f,cd,ca,39.71,side)
  f.face(drip,ca,cb,cc,cd,25)
  // The metal coping overhangs the panel. Carry it past the last
  // joint so the packed cap has the same return at each corner.
  const lip=x=>[x,40.362,wall(x)+.162]
  f.face(steel,lip(split),lip(right),cb,ca,25)
  edge(f,lip(split),lip(right),steel,.135)
  edge(f,r,n,steel,.19)
  edge(f,n,k,steel,.19)
  f.line(m,n,.166,pale,.387)
  if(f.far)return
  for(const x of [51.22,55.19,73.92]){
    const width=x===73.92?1.63:.76
    for(const [p,q] of [[u=>wall(u)-.47,ridge],[ridge,rear]]){
      const mark=(u,v)=>[u,tall(u,v)+.018,v]
      const band=(u,t)=>mark(u,typeof t==='function'?t(u):t)
      f.face(x===73.92?0xaaa290:0x989890,band(x,p),band(x+width,p),band(x+width,q),band(x,q),25)
    }
  }
  f.line(e,g,.124,steel,.15)
  f.line(a,front(split,35.46),.195,steel,.2)
  // Tilt panel joints, gutter straps and downpipes. Bay finish and
  // door leaves under the awnings are estimates in shadow.
  for(let i=0;i<=12;i++){
    const x=.13+i*3.285
    f.box(x,29.62,front(x,0)[2]+.008,.028,7.91,.016,0x8c8d89)
    if(!f.coarse&&i%4===0)downpipe(f,x,0,35.65,front(x,0)[2],29.65)
  }
  for(let i=0;i<16;i++){
    const x=split+.084+i*3.38
    f.box(x,29.45,wall(x)+.014,.032,10.78,.041,0x838887)
    if(i%4===0&&!f.coarse)downpipe(f,x,wall(x)-.47,40.29,wall(x),29.53)
  }
  f.line([split,35.24,wall(split)+.039],[right,35.24,wall(right)+.039],.085,steel)
  for(let i=0;i<12;i++){
    const z=-.8-i*3.27,x=corner(z)
    f.line([x,29.25,z],[x,tall(x,z)-.13,z],.041,0x808481)
  }
}
function downpipe(f,x,z,high,wall,base){
  const d=wall+.141
  f.line([x,high-.52,d],[x,high-.14,z],.128,drip)
  f.box(x,base,d,.147,high-.5-base,.139,drip)
  for(let y=base+.46;y<high-.67;y+=2.68)f.box(x,y,d,.179,.045,.182,shade)
}

function hardware(f){
  for(const [x,z] of stacks){
    const y=low(x,z)-.034
    f.box(x,y,z,.89,37.71-y,.87,0xa9a8a0,shade)
    f.box(x,37.71,z,.998,.174,.998,steel,0xc5c3b7,true)
    if(f.coarse)continue
    f.box(x,y+.022,z,1.15,.139,1.13,shade,steel)
    f.box(x,37.39,z,.953,.24,.956,0x676b6a)
    for(const t of [37.436,37.558,37.675])f.box(x,t,z,1.016,.041,1.009,steel)
  }
  for(const [x,z,h,w,d] of vents){
    const y=tall(x,z)-.025
    f.box(x,y,z,w,h-y-.13,d,steel,shade)
    f.box(x,h-.13,z,w+.124,.13,d+.126,drip,pale,true)
    if(!f.coarse){
      f.box(x,y,z,w+.314,.138,d+.297,shade,drip)
      f.box(x,h-.655,z,w+.022,.456,d+.018,shade)
      for(let i=0;i<6;i++)f.box(x,h-.659+i*.082,z,w+.05,.042,d+.047,drip)
    }
  }
}

function shutter(f,x,z,w,foot,height){
  const l=x-w*.5,r=x+w*.5,head=foot+height
  f.face(0x666d70,[l,foot,z],[r,foot,z],[r,head,z],[l,head,z],25)
  f.box(x,head-.038,z+.041,w+.22,.232,.263,blue,drip,true)
  for(const u of [l,r])f.box(u,foot,z+.052,.133,height,.194,blue)
  if(f.coarse)return
  for(let j=1;j*.155<height;j++)f.box(x,foot+j*.155,z+.016,w-.12,.023,.036,0x888e90)
  f.box(x,foot+.048,z+.023,w-.13,.049,.072,shade)
}

function leanTo(f,l,r,back,front,y,colour){
  const p=(x,z,h=0)=>[x,y(x,z)-h,z]
  const a=p(l,front),b=p(r,front),c=p(r,back),d=p(l,back)
  f.face(colour,a,b,c,d,27)
  edge(f,a,b,steel,.221)
  edge(f,b,c)
  edge(f,d,a)
  f.face(shade,p(l,front,.132),p(l,back,.132),p(r,back,.132),p(r,front,.132),25)
}
function loading(f){
  leanTo(f,47.22,65.36,-.882,8.826,cover,0xb8b5aa)
  for(const x of posts){
    const h=cover(x,8.58)
    f.box(x,29.02,8.53,.212,h-29.12,.24,blue)
    f.line([x,h-.23,8.73],[x,cover(x,-.85)-.23,-.85],.208,steel,.213)
    if(f.coarse)continue
    f.line([x,h-1.25,8.53],[x,h-.17,7.12],.132,steel,.131)
    f.box(x,29.038,8.53,.476,.94,.486,side)
    f.box(x,29.978,8.53,.342,.071,.35,steel)
    f.line([x,cover(x,.14)+.019,.14],[x,h+.019,8.55],.129,steel,.055)
  }
  if(!f.coarse){
    f.box(56.29,cover(56.29,8.826)-.201,8.882,18.15,.202,.165,drip,shade,true)
    for(const x of [47.47,65.08])downpipe(f,x,8.934,34.36,8.676,29.379)
    for(let z=.35;z<8.3;z+=1.078)f.box(56.28,cover(56.28,z)-.218,z,18.01,.092,.088,shade)
  }
  for(const [l,r] of service){
    const x=(l+r)/2,w=r-l
    f.box(x,29.066,1.945,w,3.832,2.857,0x50636e,0x71808a)
    f.box(x,32.854,1.945,w+.081,.12,2.938,blue,0x7c8a91)
    if(f.coarse)continue
    for(const u of [l+.05,r-.05]){
      f.box(u,29.52,3.39,.144,3.313,.101,steel)
      f.box(u,29.52,.498,.144,3.313,.101,steel)
    }
    for(let k=0;k<3;k++)f.box(x,29.614+k*1.58,3.381,w,.074,.059,blue)
    for(let i=1;i<41;i++)f.box(l+w*i/41,29.629,3.378,.069,3.18,.043,0x455864)
  }
  // Fitted raised step and narrow high-level shelter at the east end.
  const a=[65.36,-.85],b=[65.36,dock(65.36)],c=[93.95,dock(93.95)],d=[93.95,-.969]
  const rim=y=>[a,b,c,d].map(([u,v])=>[u,y,v])
  f.shell(rim(28.31),rim(30.68),0x948f86,0xaaa69d,22)
  f.line([65.36,30.618,b[1]],[93.95,30.618,c[1]],.129,blue)
  leanTo(f,69.38,83.25,-.927,2.45,(u,d)=>33.86-.065*d,0x7a817d)
  f.box(90.195,30.6,2.805,7.46,3.287,7.561,0x858583,0x888883)
  f.box(90.195,33.884,2.805,7.597,.136,7.66,steel,0x979793,true)
  if(f.far)return
  for(const x of [50,56.25,62.51])shutter(f,x,wall(x)+.07,4.86,29.586,4.05)
  for(const x of [71.88,76.38,80.88])shutter(f,x,wall(x)+.07,3.65,30.682,2.665)
  if(f.coarse)return
  for(const x of [69.48,73.62,78.98,83.12])
    f.line([x,32.68,wall(x)],[x,33.534,2.22],.138,blue)
  for(let j=0;j<6;j++){
    const x=65.681+j*5.41
    f.line([x,29.4,dock(x)+.036],[x,30.54,dock(x)+.036],.051,shade)
  }
}

export function loadingYard(b,r){
  if(!loadingPlan(r))return false
  const f=frame(b,loadingAxis,0)
  if(b.level===1)f.coarse=true
  halls(f)
  hardware(f)
  loading(f)
  if(!f.far){
    const [x,z,t]=loadingAxis
    b.at(x,0,z,-t,()=>{
      for(const [l,r] of service)b.hit((l+r)*.5,1.945,r-l,2.881)
      for(const u of posts)b.hit(u,8.53,.48,.49)
      // The dock drops more than a metre onto the manoeuvring pad.
      // Follow its taper with short sections so the walk below stays open.
      for(let j=0;j<16;j++){
        const w=(93.95-65.36)/16,u=65.36+w*(j+.5)
        b.hit(u,(dock(u)-.817)/2,w,dock(u)+.817)
      }
    })
  }
  return true
}
