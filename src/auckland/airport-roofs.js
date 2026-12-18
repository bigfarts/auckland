import {steel,zinc,silver} from './airport-frame.js'

// Break up the sunlit long-run roof with its raised lanterns, weather
// hoods, louvred return grilles and the shadow lines of shallow ducts.
const grey=0x8f9998,grille=0x555e60
function plant(f,u,v,y,width,depth,count=2){
  f.box(u,y-.04,v,width+.413,.329,depth+.412,steel,zinc)
  for(let i=0;i<count;i++){
    const x=u-width*.5+(i+.5)*width/count,w=width/count-.176
    const h=1.092+(i%2)*.283
    f.box(x,y+.271,v,w,h,depth,grey,0xb7c0c0)
    const fan=Math.min(w,depth)*.766
    f.box(x,y+h+.271,v,fan,.083,fan,grille,steel)
    if(f.far)continue
    for(let j=0;j<5;j++)f.box(x,y+.402+j*.168,v+depth*.503,w*.862,.042,.061,grille)
    if(f.coarse)continue
    for(let j=0;j<4;j++)
      f.box(x,y+h+.355,v+fan*(j-1.5)*.22,fan,.041,.039,grey)
  }
}
function grilleRun(f,x,z,y,w,d,n){
  for(let i=0;i<n;i++){
    const u=x+i*w*1.13
    f.box(u,y-.029,z,w,.482,d,zinc,0x61747a)
    if(f.far)continue
    for(let k=-1;k<2;k++)f.box(u,y+.446,z+d*.273*k,w,.059,.108,silver)
  }
}
export function internationalRoofs(f){
  roofRun(f,[-678,-119.27],[-508,-119.27],12.37,22.83,22,4)
  roofRun(f,[-514,-101.47],[-386.71,-101.47],29.06,22.492,18,2)
  roofRun(f,[-315.67,-32],[-310.27,44],12.18,19.746,12,4)
  roofRun(f,[-277.87,26.56],[-258.83,69.22],15.67,19.746,7,3)
  roofRun(f,[-297.628,379],[-297.628,314.46],22.165,23.234,10,2)
  roofRun(f,[-297.62,312.8],[-201.802,214.289],13.987,23.234,17,5)
  roofRun(f,[-146.42,166.14],[-111.2,120.72],11.42,29.62,7,3)
  roofRun(f,[-113.73,167.21],[-80.21,188.432],7.166,24.108,6,3)
  duct(f,[[-652.62,-115.899],[-637.01,-115.899],[-627.55,-118.939],[-618.94,-118.939]],22.83,.841)
  duct(f,[[-274.692,20.633],[-285.176,20.633],[-285.176,43.993],[-273,43.993]],19.746,.702)
  duct(f,[[-200,150.836],[-177.31,151.913],[-168.85,157.819]],25.079,.901)
  duct(f,[[-304.373,366.674],[-304.373,346.478],[-297.459,346.478],[-297.459,337.61]],23.234,.834)
  for(const p of [[-269,21,19.746,10.1,3.7,3],[-256,37.6,19.746,6.3,2.47],
    [-290,-15,19.746,4.17,7.1],[-210,153.5,25.079,12.22,3.32,3],
    [-190,165.3,25.079,8.16,2.361],[-133,146,29.62,4.307,5.519],
    [-125.2,137.26,29.62,5.746,4.108],[-79,194.47,24.108,9.77,3.63],
    [-100,179,24.108,5.359,2.352],[-144.54,192.86,23.556,7.16,2.847],
    [-299.4,354.55,23.234,10.628,4.339,3],[-619,-119,22.83,9.245,3.413],
    [-519.22,-119,22.83,7.46,2.732],[-463.77,-91,22.492,8.224,3.792],
    [-399.5,-111.39,22.492,5.777,2.758]])plant(f,...p)
  grilleRun(f,-490,-110.92,22.492,4.375,2.426,7)
  grilleRun(f,-475.92,-96.633,22.492,3.904,1.818,4)
  grilleRun(f,-446.73,-93.616,22.492,2.563,1.981,8)
  grilleRun(f,-316.48,65.54,19.746,3.516,9.122,4)
  grilleRun(f,-211.85,144.13,25.079,2.118,5.882,6)
  grilleRun(f,-80,200.15,24.108,1.816,3.448,7)
  for(const v of [-124.87,-113.51])f.line([-678.62,22.93,v],[-512.19,22.93,v],.28,grey,.117)
  f.line([-311.391,23.46,315],[-311.391,23.46,383.12],.64,silver,.711)
  f.line([-311.391,23.46,315],[-211.51,23.46,214.01],.64,silver,.711)
}
export function domesticRoofs(f){
  roofRun(f,[330.24,484.17],[355.418,484.17],13.82,13.212,5,2)
  roofRun(f,[360.002,491.156],[411.914,491.156],7.48,16.086,10,2)
  roofRun(f,[426.17,485.539],[448.88,485.539],7.361,18.126,4,2)
  roofRun(f,[468.767,486.813],[618.246,486.813],13.32,14.66,24,4)
  roofRun(f,[628.321,482.369],[663.065,482.369],13.412,13.212,5,2)
  duct(f,[[492.137,481.543],[527.311,481.543],[533.371,484.423]],14.66,.752)
  duct(f,[[576.292,483.447],[576.292,489.698],[609.062,489.698]],14.66,.653)
  for(const p of [[335.2,475.13,13.212,9.11,3.11],[413.69,469.834,13.48,5.63,3.278],
    [470.551,480.254,13.212,9.617,2.986],[504.691,486.635,14.66,7.993,3.149],
    [586.314,479.631,13.212,11.813,2.476],[598.196,469.155,13.48,7.981,3.593],
    [632.493,483.622,13.212,4.326,4.723]])plant(f,...p)
  for(let i=0;i<8;i++)grilleRun(f,465.122+i*22.54,492.536,13.212,1.837,2.157,4)
  for(let j=0;j<3;j++)grilleRun(f,371.331+15.291*j,483.82,13.212,1.785,4.713,4)
  for(const v of [473.62,496.561])f.line([332.56,13.422,v],[624.675,13.422,v],.418,zinc,.373)
}

// Raised eaves, gutters and stepped runs of skylights on the apron side.
// A panel never leaves its particular roof level, even at the bend in
// Pier A. Narrow ribs resolve into a broader joint on the distant shell.
function roofRun(f,a,b,w,y,n,light=0){
  const [x,z]=a,[u,v]=b,L=Math.hypot(u-x,v-z)
  const c=(u-x)/L,s=(v-z)/L,half=w*.5
  const pt=(t,d,h=0)=>[x+c*t-s*d,y+h,z+s*t+c*d]
  const area=(t,l,r,h,d,shade)=>f.face(shade,pt(t,r,d),pt(h,r,d),pt(h,l,d),pt(t,l,d))
  const rail=(l,r,d,width,height,col)=>f.strip(pt(l,d,height),pt(r,d,height),width,col,[0,1,0])
  const seam=(t,a,b,width,h,col)=>f.strip(pt(t,a,h),pt(t,b,h),width,col,[0,1,0])
  for(const sign of [-1,1]){
    rail(0,L,sign*(half-.38),.426,.052,0x878d8c)
    if(!f.far)f.line(pt(0,sign*half,.137),pt(L,sign*half,.137),.353,silver,.188)
  }
  for(let i=0;i<n;i++){
    const t=i*L/n,r=(i+1)*L/n
    seam(t,-half,half,f.far?.174:.092,.081,0x939e9d)
    if(i%5===2)area(t+.17,-half+.661,half-.661,r-.164,.043,0xabaeaa)
    if(!f.coarse){
      for(let k=1;k<4;k++){
        const s=t+(r-t)*k*.25
        seam(s,-half+.611,half-.611,.034,.067,0xc8c9c3)
      }
    }
    if(light&&i%light===0){
      const m=t+.667,e=r-.647
      const q=(a,h,d)=>pt(a,d,h)
      const side=(h,col)=>f.face(col,q(m,.298,-h),q(m,.298,h),q(e,.298,h),q(e,.298,-h))
      area(m-.43,-1.697,1.697,e+.43,.063,0x6b716f)
      side(1.528,0x5a7278)
      f.line(pt(m,-1.476,.204),pt(e,-1.476,.204),.414,steel,.213)
      f.line(pt(m,1.476,.204),pt(e,1.476,.204),.414,steel,.213)
      for(const d of [m,e])seam(d,-1.51,1.51,.147,.323,silver)
      if(!f.far)for(let j=1;j<=3;j++)seam(m+(e-m)*j*.25,-1.441,1.441,.091,.339,silver)
    }
  }
}

function duct(f,points,y,width){
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i]
    f.line([x,y+.538,z],[u,y+.538,v],.729,0xa0a8a9,width)
    if(f.far)continue
    const l=Math.hypot(u-x,v-z),a=(u-x)/l,b=(v-z)/l
    for(let t=.861;t<l;t+=3.377){
      const p=x+t*a,q=z+t*b
      f.line([p-b*width*.52,y+.536,q+a*width*.52],
        [p+b*width*.52,y+.536,q-a*width*.52],.837,steel,.081)
    }
  }
}

export function frontageRoof(f,b,top,international){
  const y=top+.055,w=b.length,a=international?-4.788:1.17
  for(let k=0;k<3;k++){
    const t=(k+.5)*w/3
    f.strip(b.pt(t,y,a),b.pt(t,y,b.depth-1.17),.114,0x8b9192,[0,1,0])
  }
  if(!international){
    f.strip(b.pt(.061,y,1.01),b.pt(w-.061,y,1.01),.661,0x8c9395,[0,1,0])
    for(const t of [1.126,w-1.118]){
      f.strip(b.pt(t,y,4),b.pt(t,y,14.76),.826,0x79888d,[0,1,0])
      if(!f.far)for(let k=0;k<5;k++)
        f.strip(b.pt(t-.42,y+.037,4+2.153*k),b.pt(t+.42,y+.037,4+2.153*k),.087,silver,[0,1,0])
    }
    return
  }
  const x=w*.54
  const point=(u,v,h)=>b.pt(x+u,top+h,v)
  const ridge=point(0,3.39,2.182)
  const back=point(0,15.9,.075)
  for(const k of [-1,1]){
    const corner=point(k*4.9,1.34,.083)
    f.line(ridge,corner,.158,silver,.163)
    if(!f.far)f.line(back,corner,.193,0x92a0a1,.168)
    for(const j of [.326,.652]){
      const a=ridge.map((t,i)=>t+(back[i]-t)*j)
      const d=corner.map((t,i)=>t+(back[i]-t)*j)
      f.strip(a,d,.12,0x9fa9a6,[0,1,0])
    }
  }
  f.strip(ridge,back,.096,silver,[0,1,0])
  const h=top+.131
  for(let k=0;k<4;k++){
    const l=.177+w*k/4,r=-.177+w*(k+1)/4
    const left=b.pt(l,h,17.193),right=b.pt(r,h,17.193)
    f.face(0x687f85,b.pt(l,h,19.374),b.pt(r,h,19.374),right,left)
    if(!f.far){
      f.line(left,right,.242,zinc,.137)
      f.line(left,b.pt(l,h,19.374),.137,silver)
    }
  }
}
