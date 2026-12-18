// Princes Wharf. Two rows of buildings on a common timber pier have a
// through road, bridges between sheds and an open loading court at each
// end. Their combined footprint includes the roofs above those openings.
// https://www.built.com.au/projects/hilton-auckland/
// https://www.bayleys.co.nz/news/passive-investment-with-royal-box-seat-views
// https://www.bayleys.co.nz/listings/residential/auckland/auckland/23-139-quay-street-auckland-central-1651566
// https://property.jll.nz/retail-lease/auckland-central/area-1-shed-22-princes-wharf-137-quay-street-mlnzl0011872
import {frame} from './architecture-frame.js'

const axis=[1415.14,-1910.43,.3307],c=Math.cos(axis[2]),s=Math.sin(axis[2])
const enamel=0xe3e4df,white=0xf3f2eb,soffit=0x838886,deck=0xc5c3b9,cream=0xcecfc8
const slate=0x505a60,rail=0x839699,glass=0x668c8a,insulated=0x78a39b,dark=0x3d5660
const lower=4.471,transfer=8.737
const halls=[
  // start, end, outer edge, road edge, high-rise start & end, top
  [[.26,99.1,1.01,29.71,18.37,92.07,27.77],
    [120.3,220.6,.871,28.1,126.91,214.74,19.989],
    [242.56,305.08,.387,27.64,249.16,304.07,19.891]],
  [[.1,99.21,72.12,43.51,18.21,92.56,27.946],
    [119.9,220.7,72.02,43.67,127.74,215.11,19.814],
    [242.51,288.16,70.251,43.82,249.1,289.26,19.92]]
]
const signs=[
  [['Wahlburgers',259],['Somm',288],['Buffalo',159],['Off The Hook',181],['Neptune Cafe and Bar',214]],
  [['FISH',59],['Bellini',71],['Wharfside Eatery & Bar',284]]
]
export function underPrinces(x,z,r){
  const u=(x-axis[0])*c+(z-axis[1])*s,v=(z-axis[1])*c-(x-axis[0])*s
  if(u>29.8+r&&u<42.97-r)return true
  const col=u>36?1:0,d=col?1:-1
  for(const [a,t,edge,inside] of halls[col]){
    if(v<a-r||v>t+r)continue
    return (u-edge)*d> -2.91+r||(u-inside)*d<.19-r||v<a+(a<1?4.35:1.31)-r
  }
  if(v>=(col?288:305))return false
  return true
}
function solid(f,x,z,w,d){
  if(f.far)return
  f.b.hit(axis[0]+x*c-z*s,axis[1]+x*s+z*c,w,d,-axis[2])
}
function signboard(f,name,x,y,z,dx,dz,w,h,ink=white,bg=slate){
  if(f.far)return
  const b=f.b
  b.at(axis[0]+x*c-z*s,f.y+y,axis[1]+x*s+z*c,-axis[2]-Math.atan2(dz,dx),()=>{
    b.box(0,0,0,w+.14,h+.16,.13,bg)
    b.label(name,0,0,.074,w,h,ink,bg,'shop')
  })
}
function panel(f,col,a,p,y,h,cols=0,rows=1,salt=43){
  const A=[a[0],y,a[1]],B=[p[0],y,p[1]],C=[p[0],h,p[1]],D=[a[0],h,a[1]]
  if(cols)f.glass(col,0,cols,rows,A,B,C,D,salt)
  else f.face(col,A,B,C,D)
}
function horizontal(f,col,ring,y,mode=18){
  const a=ring.map(([x,z])=>[x,y,z])
  for(let i=1;i+1<a.length;i++)f.face(col,a[0],a[i],a[i+1],null,mode)
}
function beam(f,p,q,width,colour,n=[0,0,1],depth=width){
  if(f.far)f.strip(p,q,width,colour,n)
  else f.line(p,q,width,colour,depth)
}
// Orient a long party wall towards the harbour or the central street.
function long(f,d,x,z,t,y,h,col,cols=0,rows=1,salt=37){
  const a=[x,d>0?t:z],p=[x,d>0?z:t]
  panel(f,col,a,p,y,h,cols,rows,salt)
}
function ends(f,l,r,z,t,y,h,col,cols=0,rows=1){
  panel(f,col,[r,z],[l,z],y,h,cols,rows)
  panel(f,col,[l,t],[r,t],y,h,cols,rows)
}
function plate(f,x,p,z,t,y,h,col=enamel,top=deck){
  const l=Math.min(x,p),r=Math.max(x,p)
  f.box((l+r)*.5,y,(z+t)*.5,r-l,h,t-z,col,top,!f.far)
}
function post(f,x,z,y,h,w,col=enamel){
  if(f.far){
    f.strip([x,y,z],[x,h,z],w,col,[1,0,0])
    f.strip([x,y,z],[x,h,z],w,col,[0,0,1])
  }else f.box(x,y,z,w,h-y,w,col)
}
function parapet(f,d,x,z,t,y){
  if(f.far){
    long(f,d,x,z,t,y,y+.917,rail)
    long(f,d,x,z,t,y+.917,y+.998,cream)
    return
  }
  const count=Math.ceil((t-z)/2.217)
  const n=f.b.level===0?4:2
  f.line([x,y+.112,z],[x,y+.112,t],.062,soffit)
  f.line([x,y+1.082,z],[x,y+1.082,t],.063,rail)
  for(let j=1;j<n;j++){
    const h=y+.16+j*.873/n
    f.line([x,h,z],[x,h,t],.024,rail)
  }
  for(let j=0;j<=count;j++){
    const v=z+(t-z)*j/count
    f.line([x,y-.14,v],[x,y+1.117,v],.05,rail)
  }
}
function gallery(f,d,x,edge,z,t,y,count,pitch){
  const n=Math.ceil((t-z)/7.47)
  for(let j=0;j<=count;j++){
    const h=y+pitch*j
    if(f.far)long(f,d,edge,z,t,h-.298,h+.103,enamel)
    else{
      plate(f,x,edge,z,t,h-.291,.389,enamel,soffit)
      long(f,d,edge+d*.011,z,t,h-.286,h-.216,slate)
    }
    if(j<count)parapet(f,d,edge-d*.108,z+.117,t-.117,h+.093)
  }
  for(let j=0;j<=n;j++){
    const v=z+(t-z)*j/n
    post(f,edge-d*.14,v,y-.319,y+count*pitch+.122,j===0||j===n?.476:.215)
    if(!f.far){
      for(let k=0;k<count;k++){
        const h=y+k*pitch
        f.line([edge,h+1.413,v],[x,h+1.413,v],2.55,0xb6c5bf,.056)
        f.line([edge,h+2.719,v],[x,h+2.719,v],.037,rim)
      }
    }
  }
}
const rim=0xb1bcbb
function concourse(f,d,j,hall){
  const [z,t,edge,inside]=hall
  const face=edge-2.94*d,back=inside+.23*d,a=z+(j?1.31:4.35)
  const n=Math.round((t-a)/6.78)
  const near=face+d*.037
  long(f,d,face,a,t,-1.06,lower,dark,n*3,1,26+j)
  long(f,-d,back,a,t,-1.06,lower,0x5c7479,n*3,1,96+j)
  ends(f,Math.min(face,back),Math.max(face,back),a,t,-1.06,lower,0x507079,11)
  plate(f,edge,inside,z,t,lower-.413,.454)
  long(f,d,near,z+.743,t-.546,lower,transfer,glass,n*3,1,119+j)
  long(f,-d,inside,z+.743,t-.546,lower,transfer,glass,n*2,1,91+j)
  ends(f,Math.min(face,inside),Math.max(face,inside),z+.743,t-.546,lower,transfer,glass,9)
  plate(f,edge,inside,z,t,transfer-.414,.521)
  const x=edge-d*.271
  parapet(f,d,x,z+.38,t-.38,lower+.063)
  for(let k=0;k<=n;k++){
    const v=z+.34+(t-z-.68)*k/n
    post(f,x,v,-.961,transfer,.464)
    solid(f,x,v,.481,.481)
    if(f.far)continue
    const q=inside+.244*d
    post(f,q,Math.max(a,v),-.714,transfer,.597)
    post(f,face,Math.max(a,v),-.714,lower,.281,rim)
    f.line([x,lower-.344,v],[face,lower-.344,v],.554,enamel,.398)
    f.line([x,transfer-.343,v],[face,transfer-.343,v],.456,enamel,.398)
    if(k<n){
      const b=v+(t-z-.68)/n
      for(const h of [.254,2.927,3.866])long(f,d,near,Math.max(v,a),Math.max(a+.069,b),h,h+.102,rim)
      const m=(v+b)*.5
      if(m>a+.521){
        f.line([near,.102,m],[near,3.803,m],.093,rim)
        f.line([near+d*.058,1.117,m-.125],[near+d*.058,1.801,m-.125],.041,white)
      }
    }
  }
  if(!j){
    const l=Math.min(edge,inside),r=Math.max(edge,inside)
    for(const x of [l+.229,(l+r)*.5,r-.229]){
      post(f,x,z+.491,-.683,transfer,.708)
      solid(f,x,z+.491,.71,.71)
    }
    const u=(edge+inside)*.5
    for(const v of [u-4.832,u+4.832]){
      post(f,v,z+.099,-.48,5.473,.768)
      solid(f,v,z+.099,.78,.78)
    }
    f.box(u,4.943,z+.099,10.414,.746,.754,enamel)
    signboard(f,d>0?'Hilton Auckland':'Shed 24',u,5.327,z-.336,-1,0,6.163,.581,dark,enamel)
  }
  for(const [name,v] of signs[d>0?1:0]){
    if(v<=z||v>=t)continue
    const w=Math.min(5.512,1.551+name.length*.258)
    signboard(f,name,edge+.083*d,3.62,v,0,-d,w,.599)
  }
}
function rooms(f,d,j,hall){
  const [,,edge,inside,z,t,h]=hall
  const high=!j,x=edge-d*(high?4.43:3.61),back=inside+d*.89
  const n=Math.round((t-z)/3.38),rows=high?5:3
  const pitch=(h-transfer)/rows
  const left=Math.min(x,back),right=Math.max(x,back)
  long(f,d,x,z,t,transfer,h,insulated,n,rows,58+j)
  long(f,-d,back,z,t,transfer,h,0x537479,n,rows,79+j)
  ends(f,left,right,z,t,transfer,h,glass,high?6:7,rows)
  gallery(f,d,x,edge-d*.491,z+(high?10.432:0),t-1.12,transfer,rows,pitch)
  if(high)long(f,d,x+d*.091,z,z+1.101,transfer,h,white)
  for(let k=0;k<=rows;k++){
    const y=transfer+pitch*k
    for(const v of [z-.135,t+.132]){
      beam(f,[left,y,v],[right,y,v],.413,enamel)
    }
    long(f,-d,back-d*.039,z,t,y-.174,y+.172,enamel)
  }
  const count=Math.ceil((t-z)/8.743)
  for(let i=0;i<=count;i++){
    const v=z+(t-z)*i/count
    post(f,back-d*.059,v,transfer,h,.361)
  }
  plate(f,x,back,z,t,h-.237,.392)
  const outer=x-d*(high?6.826:1.567)
  const roof=h+(high?4.27:3.751)
  const a=z+(high?6.1:.734),b=t-(high?3.239:.732)
  const inner=inside+3.532*d
  long(f,d,outer,a,b,h,roof,glass,n,1,52+j)
  long(f,-d,inner,a,b,h,roof,glass,n,1,81+j)
  ends(f,Math.min(outer,inner),Math.max(outer,inner),a,b,h,roof,0x6b9691,6)
  plate(f,outer+.742*d,inner-.747*d,a-.312,b+.514,roof-.277,.32,white,0xbcbfb9)
  if(high)gallery(f,d,outer,outer+d*2.957,a,b,h,1,roof-h)
  const nVent=high?2:3
  for(let i=0;i<nVent;i++){
    const v=a+(b-a)*(.153+i*.261)
    const centre=inner*.33+outer*.67
    f.box(centre,roof+.03,v,3.184,.771,4.881,0xabada9,0x8c9496)
    if(!f.far){
      for(let k=0;k<4;k++){
        f.box(centre+d*1.604,roof+.114+k*.174,v,.048,.099,4.526,slate)
      }
    }
  }
  const core=inside+d*3.33
  plate(f,core+2.947,core-2.947,t-9.127,t+1.114,transfer,roof+1.48-transfer,0xd5d6d1,0x898b8b)
  if(high)f.mast(core,roof+1.49,t-4,5.217,white)
}
function bow(f,d){
  const u=x=>d>0?73.1-x:x
  const front=[[12.74,1.91],[20.978,11.718],[23.517,15.211],[27.721,21.684],[30.05,27.019]]
  const ring=[...front,[12.74,27.019]].map(([x,z])=>[u(x),z])
  const top=31.948,h=top-transfer
  const base=[u(12.74),27.019]
  for(let j=0;j<front.length-1;j++){
    const a=ring[j],p=ring[j+1]
    const left=d>0?a:p,right=d>0?p:a
    panel(f,insulated,left,right,transfer,top,j===0?3:2,6,96)
    const centre=ring[0]
    for(let k=0;k<=6;k++){
      const y=transfer+h*k/6
      const n=[p[1]-a[1],0,a[0]-p[0]]
      beam(f,[a[0],y,a[1]],[p[0],y,p[1]],k===6?.333:.28,white,n,.279)
    }
    post(f,a[0],a[1],transfer,top,.467)
    if(j===0)post(f,centre[0],centre[1],transfer,top,.758)
  }
  const x=u(12.74)
  long(f,d,x,1.91,19.2,transfer,top,glass,5,6)
  for(let k=0;k<=6;k++){
    const y=transfer+h*k/6
    long(f,d,x+.029*d,1.91,19.21,y-.105,y+.267,white)
  }
  horizontal(f,0x959b99,d>0?ring:ring.slice().reverse(),top+.041,19)
  horizontal(f,0x777d80,d>0?ring.slice().reverse():ring,top-.12)
  for(let j=0;j<front.length-1;j++){
    const p=ring[j],q=ring[j+1]
    const dx=d*.715,dz=-.497
    const l=[p[0]-dx,top+.938,p[1]+dz],r=[q[0]-dx,top+.938,q[1]+dz]
    const a=[p[0],top,p[1]],t=[q[0],top,q[1]]
    f.face(cream,l,r,t,a)
    if(!f.far)f.face(soffit,a,t,r,l)
    f.line(l,r,.114,enamel)
    f.line([p[0],top-4.151,p[1]],[p[0],top+2.76,p[1]],.13,white)
  }
  f.line([x,top,-.191],[x,top+5.837,-.191],.096,white)
  f.line([x,top,1.91],[x,top,-.191],.161,white)
  post(f,base[0],base[1],27.62,top,.679)
}
const terminals=[
  [[.387,305.08],[1.2,310],[3.7,319.5],[6.4,326.4],[8.7,330.9],[11.2,335.2],[14,339.3],[18.6,334.7],[21.6,330.7],[24.5,325.1],[26.2,320.2],[27.64,312.6],[27.64,305.08]],
  [[43.82,288.16],[43.4,312],[48.8,312.1],[53.1,311.3],[57.1,309.7],[60.8,307.5],[64,304.5],[66.6,301.1],[68.7,297.3],[70.4,291.1],[70.25,288.16]]
]
function portico(f,d){
  const q=terminals[d>0?1:0]
  const inset=q.map(([x,z])=>[x*.87+(d>0?55:14)*.13,z*.9+(d>0?288.16:305.08)*.1])
  const ys=[0,lower,transfer,12.749]
  const face=d>0?0x698783:0x638c92
  for(let k=0;k<3;k++){
    const y=ys[k],h=ys[k+1]
    const wall=k===0?q:inset
    for(let i=0;i<q.length-1;i++){
      const a=q[i],p=q[i+1]
      panel(f,face,wall[i],wall[i+1],k?y:-.68,h,2,1,46+k)
      if(k===0&&i%2===0)post(f,a[0],a[1],-.37,12.72,.323)
      panel(f,k?enamel:cream,a,p,h-.337,h+.137)
      if(!f.far){
        const t=wall[i],r=wall[i+1]
        beam(f,[t[0],y+1.047,t[1]],[r[0],y+1.047,r[1]],.102,rim)
        beam(f,[t[0],y+3.669,t[1]],[r[0],y+3.669,r[1]],.106,cream)
        f.face(soffit,[a[0],h-.284,a[1]],[t[0],h-.284,t[1]],[r[0],h-.284,r[1]],[p[0],h-.284,p[1]])
      }
    }
    horizontal(f,k===2?deck:slate,q,h+.114,19)
  }
  if(d<0){
    const dx=.46,dz=.88792
    const x=7.128,z=328.996
    signboard(f,'PRINCES WHARF',x,8.087,z,dx,dz,14.139,1.163,0x242f40,enamel)
    beam(f,[x-dx*8.31,8.087,z-dz*8.31],[x+dx*8.31,8.087,z+dz*8.31],1.423,enamel,[-dz,0,dx],.137)
  }
}
function bridges(f){
  for(const [a,z] of [[65.91,79.48],[149.7,159.1],[279.4,288.1]]){
    plate(f,26.11,46.49,a,z,9.13,.531,soffit)
    ends(f,26.11,46.49,a,z,9.66,14.103,dark,10)
    plate(f,26.11,46.49,a,z,14.102,.528,enamel)
  }
  for(const x of [13.98,58.12]){
    for(const [z,t] of [[97.2,122],[217.3,246.74]]){
      plate(f,x-4.417,x+4.417,z,t,8.31,.38)
      ends(f,x-4.417,x+4.417,z,t,8.69,14.08,glass,4)
      for(const d of [-1,1])long(f,d,x+4.27*d,z,t,8.69,14.08,dark,7)
      plate(f,x-4.53,x+4.53,z,t,14.08,.413)
    }
  }
}
export function princesWharf(b,y){
  const f={...frame(b,axis,y),b,y}
  for(let i=0;i<halls.length;i++){
    const d=i===0?-1:1
    halls[i].forEach((hall,j)=>{
      concourse(f,d,j,hall)
      rooms(f,d,j,hall)
    })
    bow(f,d)
    portico(f,d)
  }
  bridges(f)
}
