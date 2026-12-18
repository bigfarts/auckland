import {frame} from './architecture-frame.js'

// Heights are absolute NZVD. The old oil store survey polygons combine
// tanks, pipes and open space. The 1 m surface and LandLAB plan distinguish
// the nine remaining stainless silos and their raised catwalks.
const tanks=[
  [556.1,-1853,3.865,14.853,15.61],
  [568.1,-1841.5,2.179,12.097,12.671],
  [565.6,-1831.3,2.025,12.146,12.77],
  [567.8,-1827.5,2.038,12.515,13.136],
  [569.8,-1823.4,2.052,12.638,13.186],
  [577.12,-1818.7,2.073,16.624,17.102],
  [574.17,-1822.25,1.874,12.523,13.024],
  [577.07,-1831.5,2.018,12.734,13.229],
  [582.94,-1834.2,2.04,12.778,13.252]
]
const tau=Math.PI*2
const cold=0x737872,steel=0x8a9290,seam=0x777365
const sheet=[0xdbd5cb,0xc9c7be,0xd3cac0,0xcfc6b6,0xbab6aa,0xdedcd7,0xcac8be,0xc4bdaf,0xd3d3c6]
export function tankBarrier(x,z,r){
  for(const [a,c,w] of tanks)if((a-x)**2+(c-z)**2<(w+.114+r)**2)return true
  return false
}
function pipeline(b,f,a,p){
  const dx=p[0]-a[0],dz=p[1]-a[1],w=Math.hypot(dx,dz)
  const rail=(t,x,y)=>[a[0]+dx*t-dz*x/w,a[4]+.29+(p[4]-a[4])*t+y,a[1]+dz*t+dx*x/w]
  f.line(rail(0,0,0),rail(1,0,0),.164,0x979e9e,.775)
  if(f.far)return
  const n=Math.ceil(w/1.43)
  for(const side of [-.428,.428]){
    for(let j=0;j<=n;j++)f.line(rail(j/n,side,-.139),rail(j/n,side,1.041),.044,steel)
    for(const y of [.383,.719,1.021])f.line(rail(0,side,y),rail(1,side,y),.037,steel)
    f.line(rail(0,side,.027),rail(1,side,.027),.122,cold,.069)
  }
  if(Math.abs(a[4]-p[4])>1&&b.level<2){
    const steps=Math.round(Math.abs(a[4]-p[4])/.186)
    for(let i=0;i<steps;i++){
      const point=rail((i+.556)/steps,0,.102)
      f.line(point,[point[0]+dx/steps,point[1],point[2]+dz/steps],.087,0xb2b4b0,.779)
    }
  }
}
function tankStair(f,ring,h,top,rad,high){
  const n=f.far?14:44
  const point=(i,u,v)=>ring(-.844+3.292*i/n,h-8.112+8.112*i/n+v,rad+u)
  for(let i=0;i<n;i++){
    if(!f.far){
      const dy=8.112/n
      f.face(0x939188,point(i,.074,dy),point(i+1,.074,0),point(i+1,.884,0),point(i,.884,dy))
      f.face(0x5c6061,point(i,.074,0),point(i,.074,dy),point(i,.884,dy),point(i,.884,0))
      if(i%4===0)f.line(point(i,.015,-.557),point(i,.833,-.024),.075,cold)
      if(i%3===0||i===n-1)f.line(point(i,.92,-.103),point(i,.92,1.169),.056,steel)
    }
    const u=f.far?.477:.883
    f.line(point(i,u,.031),point(i+1,u,.031),.147,cold,f.far?.881:.081)
    if(high)for(const y of [.394,.816,1.147])f.line(point(i,.936,y),point(i+1,.936,y),.042,steel)
  }
  if(f.far)return
  for(let i=0;i<24;i++){
    const a=tau*i/24,k=tau*(i+1)/24
    f.line(ring(a,h+.014,rad),ring(a,h+1.159,rad),.057,steel)
    for(const y of high?[.448,.818,1.134]:[1.134])f.line(ring(a,h+y,rad),ring(k,h+y,rad),.053,steel)
  }
  f.line(ring(1.76,h-.19,rad*.71),ring(1.76,top+.413,rad*.71),.399,cold)
  f.line(ring(1.76,top+.402,rad*.71),ring(1.76,top+.451,rad*.71),.692,0xbdaa6a,.678)
}
function silo(b,f,item,i){
  const [x,z,r,h,t]=item
  const high=b.level<2
  const n=f.far?(i===0?18:14):high?40:24
  const base=f.far?2.96:b.ground(x,z)+.158
  const ring=(angle,y,d=r)=>[x+Math.cos(angle)*d,y,z+Math.sin(angle)*d]
  const normal=(k)=>({x:Math.cos(k),y:0,z:Math.sin(k)})
  const section=(h-base)/3
  for(let j=0;j<n;j++){
    const a=-j*tau/n,k=-(j+1)*tau/n
    const p=(u,d)=>ring(a,u,d),q=(u,d)=>ring(k,u,d)
    if(f.far){
      f.face(sheet[i],p(base-1.041),q(base-1.041),q(h),p(h),25)
    }else{
      const A=normal(a),K=normal(k)
      const side=(y,c,material,col,u,v,ao)=>b.face(material,col,p(y,u),q(y,u),q(c,v),p(c,v),null,ao,[A,K,K,A])
      side(base-.826,base+.132,'plaster',0x9e978a,r+.15,r+.122,[.48,.48,1,1])
      side(base+.132,base+.143,'plaster',0xc2b9a8,r+.122,r)
      for(let l=0;l<3;l++){
        const y=base+l*section
        side(y,y+section,'metal',sheet[i],r,r,l===0?[.421,.421,.954,.954]:l===1?[.919,.919,.982,.982]:[1,1,.977,.977])
        if(l===0)continue
        side(y-.037,y+.015,'metal',seam,r+.026,r+.026)
        if(high)side(y+.016,y+.036,'metal',0xf4ece1,r+.026,r)
      }
      side(h-.118,h+.018,'metal',cold,r+.026,r+.064)
      if(high&&j%5===0)f.line(p(base+.148),p(h-.026),.021,0x978f85)
    }
    f.face(i?0xada99f:0xb5a381,p(h,r+.063),q(h,r+.063),[x,t,z],null,25)
  }
  if(!f.far)b.pipe([x,t-.19,z],[x,t+.197,z],.259,steel,'metal',.28,10)
  if(i===0)tankStair(f,ring,h,t,r,high)
}
export function tankPark(b){
  const f=frame(b,[0,0,0],0)
  tanks.forEach((t,i)=>silo(b,f,t,i))
  for(const [a,p]of [[2,3],[3,4],[7,8],[6,5]])pipeline(b,f,tanks[a],tanks[p])
  if(f.far)return
  for(const [x,z,r,h,t]of [tanks[7],tanks[1]]){
    for(const d of [-.254,.254]){
      b.pipe([x+d,5.58,z-r-.139],[x+d,h+.476,z-r-.139],.028,steel,'metal')
      b.pipe([x+d,h+.476,z-r-.139],[x+d,t+.173,z+.41],.028,steel,'metal')
    }
    for(let y=5.673;y<h+.483;y+=.318)
      f.line([x-.281,y,z-r-.139],[x+.281,y,z-r-.139],.043,steel)
  }
  // Old capped pipe branches, painted safety yellow.
  for(const [x,z,u,v]of [[551.35,-1855.43,551.86,-1856.91],[563.76,-1833.39,562.22,-1830.55],[567.94,-1820.17,566.92,-1822.08]]){
    const y=b.ground(x,z)+1.356
    const col=0xcda114
    b.pipe([x,y,z],[u,y,v],.079,col,'metal')
    for(const [a,t]of [[x,z],[u,v]])b.pipe([a,b.ground(a,t),t],[a,y+.015,t],.083,col,'metal')
  }
}

// Te Nukuao. The woven screen and folded shade sail touch the paving at
// three low points. Keep the space beneath the glulam frame open.
export function teNukuao(b){
  const f=frame(b,[0,0,0],0),timber=0xa56c49
  const project=(x,z)=>[x,f.far?2.9:b.ground(x,z)+.041,z]
  const A=project(526.88,-1875.18),B=project(536.05,-1875.93)
  const C=project(535.32,-1863.31),D=project(529.38,-1871.87)
  const U=[528.27,7.336,-1875.117],V=[538.12,7.19,-1870.83]
  const W=[535.114,7.365,-1866.874],X=[529.904,7.321,-1873.43]
  const mix=(a,p,t)=>a.map((k,i)=>k*(1-t)+p[i]*t)
  function membrane(a,p,q){
    const raised=v=>[v[0],v[1]+.119,v[2]]
    f.face(0xe7e6e1,raised(a),raised(p),raised(q))
    if(!f.far)f.face(0xdfd8cb,raised(a),raised(q),raised(p))
    for(const [l,r]of [[a,p],[p,q],[q,a]])f.line(l,r,.194,timber,.138)
    if(f.far)return
    const n=Math.ceil(Math.hypot(a[0]-p[0],a[2]-p[2])/1.753)
    for(let j=1;j<n;j++){
      const p0=mix(a,p,j/n),p1=mix(a,q,j/n)
      f.line(p0,p1,.113,timber,.104)
      f.line(p0,mix(a,q,(j+1)/n),.093,timber,.074)
    }
  }
  membrane(U,V,B)
  membrane(U,X,V)
  membrane(X,W,V)
  membrane(X,W,C)
  membrane(V,W,C)
  f.line(U,A,.19,timber,.147)
  f.line(U,B,.214,timber,.127)
  for(const [a,p]of [[X,D],[A,D]])f.line(a,p,.26,timber,.179)
  if(!f.far){
    for(let j=0;j<44;j++)f.line(mix(A,U,j/44),mix(D,X,j/44),.071,0x795543,.066)
    for(const [x,,z]of [A,B,C,D])b.hit(x,z,.682,.742)
    for(const [x,z,w,d,theta]of [[534.2,-1873.56,.75,.62,.66],[536.01,-1872.4,.89,.62,.511],[532.8,-1870.1,.61,.65,.46],[529.692,-1874.56,.861,.71,.129]]){
      b.at(x,b.ground(x,z)+.327,z,theta,()=>{
        b.box(0,0,0,w,.527,d,0x897962,'rock',.512)
        b.hit(0,0,w,d)
      })
    }
  }
}
