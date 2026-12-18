import {stationStrip} from './night-lamps-strips.js'
import {stations,groundPoint,section,surface} from './station-index.js'
import {puhinuiHall} from './station-transfer.js'
import {curtain,lift,roofLeaf} from './station-frames.js'
import {ticketGates,exitSign,beacon,entranceSign} from './station-entrance-details.js'
import {sign} from './station-furniture.js'

const s=stations.get('Puhinui')[0]
const upper=puhinuiHall
const mid=(l,r)=>(l+r)*.5
const steel=0x4e585e,stand=0x292f38,warm=0xffeccd,cast=0x9e9e98
const at=(b,u,v=0)=>b.covers(...groundPoint(s,u,v))
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t)

// Jasmax's three folded ribbons have different lengths. The shoulders
// rise away from each low central spine, then roll down towards platform
// level on the south side. Each board follows its own fold continuously.
const folds=[-20.563,-12.673,-5.574,-.429,4.922,12.712,20.647]
const north=[-94.576,-92.101,-91.233,-96.241,-91.558,-92.102,-94.561]
const south=[-54.156,-59.061,-66.215,-36.151,-66.489,-58.279,-55.694]
function eave(u,k){
  const middle=k===2||k===3||k===4
  const roll=middle?ease((-u-36.168)/41.867):ease((-u-48.275)/34.74)
  const flare=k%2===0?1.428:0
  const high=31.192+(k===0||k===6?.348:0)
  return (middle?24.324:24.537)+(high-(middle?24.324:24.537)+flare)*roll
}
function leaf(b,i){
  const centre=i===2||i===3,k=i+1
  const L=north[i],R=centre?-36.151:south[i],U=north[k],V=centre?-36.151:south[k]
  const a=folds[i],d=folds[k],n=centre?24:16
  const point=(j,f,h=0)=>{
    const u=(f?U:L)+(f?V-U:R-L)*j/n
    return [u,eave(u,i+f)+h,f?d:a]
  }
  const profile=(j,h)=>[point(j,0,h),point(j+1,0,h),point(j+1,1,h),point(j,1,h)]
  const tint=i%2?0xa87549:0xbb8759
  for(let j=0;j<n;j++){
    const corners=profile(j,0),outer=profile(j,.416)
    const [A,B,C,D]=corners
    if(!at(b,mid(A[0],C[0]),mid(a,d)))continue
    const uv=corners.flatMap(([x,,v])=>[x,v])
    roofLeaf(b,corners,outer,uv,{left:!j,right:j===n-1,cedar:tint})
    if(b.level===2)continue
    // Dark linear service trough and recessed strips down each valley.
    if(i%2){
      b.line(A[0],A[1]-.051,a,B[0],B[1]-.051,a,.122,.286,stand,'metal')
      if(j%4!==2){
        const x=mid(A[0],B[0])
        const z=mid(A[1],B[1])-.119
        const pitch=Math.atan2(B[1]-A[1],B[0]-A[0])
        const w=Math.hypot(B[0]-A[0],B[1]-A[1])
        const floor=x< -83?upper:x> -67?20.071:20.071+(upper-20.071)*(-67-x)/16
        b.at(x,z,a,0,()=>stationStrip(b,0,0,0,w,.023,.071,warm,floor,true),0,pitch)
      }
    }
    if(!b.level){
      const seams=Math.round((d-a)/.563)
      for(let m=0;m<seams;m++){
        const t=m/seams
        const between=(q,r)=>[q[0]+(r[0]-q[0])*t,q[1]+(r[1]-q[1])*t+.429,q[2]+(r[2]-q[2])*t]
        b.line(...between(A,D),...between(B,C),.038,.032,0x656f77,'metal')
      }
      if(!i||i===5){
        const start=!i?A:D,end=!i?B:C
        b.line(...start,...end,.137,.178,steel,'metal')
      }
    }
  }
}
function flank(b,d){
  const x=-84.619,z=d*19.8,k=d>0?6:0
  const u=d>0?-55.783:-54.214
  const base=t=>26.883-4.083*ease((t-.112)*1.13)
  const count=12
  for(let j=0;j<count;j++){
    const a=j/count,c=(j+1)/count
    const l=x+(u-x)*a,r=x+(u-x)*c
    if(!at(b,mid(l,r),z))continue
    const A=[l,base(a),z],C=[r,base(c),z]
    const U=[l,eave(l,k),z],V=[r,eave(r,k),z]
    // A standing-seam apron flows up the side of the escalator.
    const f=(a,b,c,e)=>d>0?[a,b,c,e]:[b,a,e,c]
    b.face('metal',0x353e49,...f(A,C,V,U))
    b.face('metal',steel,...f(C,A,U,V))
    b.line(...A,...C,.181,.172,steel,'metal')
    if(!b.level){
      for(let m=0;m<8;m++){
        const p=(a+(c-a)*m/8),t=x+(u-x)*p
        b.box(t,mid(base(p),eave(t,k)),z,.039,eave(t,k)-base(p),.113,stand,'metal')
      }
    }
  }
  if(at(b,x,z)){
    curtain(b,[-93.93,z],[x,z],upper,t=>eave(-93.93+(x+93.93)*t,k)-.124)
    b.box(-89.237,upper-.322,z,9.519,.684,.289,stand,'metal')
    const m=d*16.06
    for(const sign of [-1,1]){
      const v=m+sign*2.296
      b.line(-84.609,upper-.437,v,-68.118,19.625,v,.961,.306,steel,'metal')
      b.line(-84.609,upper+1.063,v,-68.118,21.126,v,.135,.254,stand,'metal')
    }
    lift(b,-92.369,d*17.146,d>0?19.39:20.737,upper,Math.PI/2,{w:3.71,d:3.178})
  }
  if(at(b,-70.361,z)){
    b.at(-70.361,28.022,z+d*.081,d>0?0:Math.PI,()=>{
      b.box(0,0,-.024,7.937,2.04,.057,stand,'metal')
      sign(b,'name','Puhinui',0,0,0,.02,7.822,1.991)
    })
  }
}
function transition(b){
  // The central landing flares from the narrow lower flight to the
  // full width of the raised gallery. Close the underside and exposed
  // ribs, while retaining a view to the running line from each landing.
  for(const d of [-1,1]){
    const inner=d<0?-1.495:.938,outer=d<0?-3.578:2.184
    const p=section(s,-59.412),y=surface(p,inner)
    const z=inner+d*.974,v=outer+d*.974
    b.line(-59.408,y-.165,z,-69.119,upper-.165,v,.527,.14,steel,'metal')
    b.line(-59.412,y+.699,z,-69.119,upper+.699,v,.059,.067,0xadb7bb,'metal')
    const h=upper-.586
    const left=d>0?3.437:-4.738
    const rail=d*10.959-.45
    const beam=(v)=>b.line(-84.793,h,v,-69.083,h,v,.343,.461,cast,'pierFace')
    beam(left);beam(rail)
    const a=Math.min(left,rail),c=Math.max(left,rail)
    b.box(-76.942,upper-.221,mid(a,c),15.721,.446,c-a,0xb3b4b2,'pierFace',.636)
    for(let i=0;i<7;i++){
      const x=-69.212-i*2.518
      b.box(x,h,mid(a,c),.378,.348,c-a,0xa4a5a2,'pierFace',.62)
      if(!b.level){
        b.box(x,h-.189,mid(a,c),.363,.057,c-a+.054,steel,'metal')
        stationStrip(b,x,h-.227,mid(a,c),.093,.022,2.799,0xffefdc,20.026)
      }
    }
    b.box(-76.717,upper+.423,rail,16.191,1.528,.172,0x586379,'metal')
    b.box(-69.112,upper+.433,mid(a,c),.184,1.547,c-a,0x586379,'metal')
    b.box(-68.989,upper+1.205,mid(a,c),.132,.132,c-a,0xc3c5c5,'metal')
    if(!b.level){
      for(let v=a;v<c;v+=.188)b.box(-69.009,upper+.419,v,.035,1.402,.022,steel,'metal')
      const y0=surface(section(s,-58.879),0)
      for(let v=-5.177;v<4.12;v+=.29){
        b.box(-58.872,y0+.006,v,.366,.009,.274,0xe3b629)
      }
      for(let j=0;j<11;j++){
        const z0=inner+d*.887+(v-z)*j/10,h0=y+(upper-y)*j/10,x0=-59.455-.966*j
        b.box(x0,h0+.375,z0,.038,.689,.035,0xafb5b8,'metal')
      }
    }
  }
}
function concourse(b){
  if(at(b,-89.138,-.429)){
    for(let k=0;k<6;k++){
      const a=folds[k],c=folds[k+1]
      curtain(b,[-93.836,a],[-93.836,c],upper,t=>eave(-93.836,k)*(1-t)+eave(-93.836,k+1)*t)
    }
    lift(b,-92.314,-.825,20.342,upper,Math.PI/2,{w:3.529,d:3.138})
    b.box(-90.538,upper-.553,0,6.905,.638,38.713,cast,'pierFace',.541)
    for(const d of [-1,1]){
      const v=d*11.381
      b.box(-89.158,23.081,v,2.262,8.369,1.951,cast,'pierFace',.532)
      b.box(-89.158,26.916,v,4.834,.752,2.539,cast,'pierFace')
      b.box(-89.158,upper-.434,d*7.941,9.387,.509,.312,steel,'metal')
      b.line(-88.07,upper,d*10.973,-88.07,31.094,d*12.622,.233,.242,stand,'metal')
      b.line(-88.07,upper,d*10.973,-88.07,31.631,d*8.595,.233,.242,stand,'metal')
    }
    for(let v of [6.668,6.832])for(let u of [-89.11,-87.063]){
      b.box(u,upper+3.622,v,.056,1.889,.056,stand,'metal')
    }
    ticketGates(b,-88.074,upper,6.68,0,5)
    exitSign(b,'Airport buses',-88.112,upper+2.698,6.638,Math.PI,1,3.659)
    entranceSign(b,'Platforms 1 and 2',-87.962,upper+2.733,6.829,0,4.734)
  }
  if(at(b,-71.34,-.433)){
    // Widened shoulders of the paired stairs leave continuous boarding
    // paths along both platform edges, with passage under the bridge.
    for(const d of [-1,1]){
      const z=d>0?3.43:-4.749
      b.box(-76.876,upper+.357,z,15.863,1.687,.172,0x7e8991,'metal')
      b.box(-76.876,upper-.412,z,15.864,.316,.257,steel,'metal')
      const v=d>0?2.248:-3.521
      b.box(-76.875,upper-.452,v,15.923,.464,.334,steel,'metal')
      for(const u of [-83.018,-70.47]){
        b.pipe([u,20.338,v],[u,upper-.387,v],.292,cast,'pierFace',.32,b.level?6:14)
        b.line(u,upper,z,u-1.991,31.414,z,.14,.146,stand,'metal')
      }
      if(!b.level)for(let j=0;j<48;j++){
        b.box(-84.511+j*.323,upper+.354,z,.033,1.673,.187,steel,'metal')
      }
    }
    b.pipe([-65.124,21.133,-.528],[-65.124,29.439,-.528],.226,steel,'metal',.194,13)
    b.line(-65.124,28.424,-.528,-68.12,30.271,-.528,.221,.219,steel,'metal')
    b.line(-65.124,28.421,-.528,-61.827,29.112,-.528,.221,.219,steel,'metal')
    transition(b)
    b.line(-65.123,25.094,-.528,-58.922,25.094,-.528,.104,.112,stand,'metal')
    b.box(-58.918,25.106,-.481,.142,.194,2.494,stand,'metal')
    for(const d of [-1,1])b.box(-58.918,24.68,-.481+d*.848,.046,.708,.046,stand,'metal')
    exitSign(b,'Way out',-58.918,24.163,-.481,Math.PI/2,1)
  }
}

export function puhinui(b){
  if(Math.abs(s.x-b.cx)>141||Math.abs(s.z-b.cz)>141)return
  b.at(s.x,0,s.z,s.yaw,()=>{
    for(let k=0;k<6;k++)leaf(b,k)
    flank(b,-1);flank(b,1)
    concourse(b)
    if(at(b,-62.989,20.155)){
      b.box(-67.822,23.413,15.791,.192,.227,5.179,steel,'metal')
      for(const d of [-1,1]){
        b.box(-67.822,21.432,15.791+d*2.478,.147,4.208,.153,steel,'metal')
      }
      entranceSign(b,'Puhinui',-67.822,22.952,15.791,Math.PI/2,4.981)
      beacon(b,-64.878,19.37,19.672,Math.PI/2)
    }
  })
}
