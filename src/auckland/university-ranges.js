// Long gabled ranges and intersecting transepts of the Old Arts Building.
// Horizontal dimensions follow the eastern and western roof edges and
// ridge lines in the NZ24 Auckland point cloud, projected into local axes.
import {bay,front,pale,cap,cut,dress,reveal,deep,iron,lead,roof,roofedge} from './university-clock-plan.js'
import {arch,lancet,tracery} from './university-clock-window.js'

const stone=0xd6cbb7,rough=0xd8ccbc
const tin=0x8b8981,slate=0x4b5159,eaves=57.156
const pi=Math.PI

function gable(f,w,y,h,rise,deep,wall,back=false){
  const l=-w*.5,r=w*.5,t=h+rise
  const span=w*.332
  f.plane(rough,l,r,y,h,0,true,.751)
  if(f.far)f.face(stone,[-span,h,0],[span,h,0],[0,t,0])
  else f.b.face('oldArtsStone',rough,f.xyz(-span,h,0),f.xyz(span,h,0),f.xyz(0,t,0),null,
    [200-span,h,200+span,h,200,t])
  const bar=.146
  for(const s of [-1,1]){
    const a=s*span,b=s*w*.5
    f.rod([[0,t+.037],[a,h+.041]],bar,.05,cap,.197)
    f.string(Math.min(a,b),Math.max(a,b),h-.026,h+.089,.119,pale,-.143,true)
    // Reverse side of the stepped parapet, visible from above.
    if(!f.far){
      const u=s>0?0:a,v=s>0?a:0
      const h0=s>0?t:h,h1=s>0?h:t
      f.face(pale,[u,h0,0],[v,h1,0],[v,h1,-deep],[u,h0,-deep])
      f.face(cut,[u,h0,-deep],[v,h1,-deep],[v,h1-1.036,-deep],[u,h0-1.036,-deep])
      const l=Math.min(a,b),r=Math.max(a,b)
      f.face(cut,[l,h,-deep],[r,h,-deep],[r,h-.837,-deep],[l,h-.837,-deep])
    }
    if(!f.coarse){
      f.rod([[0,t-.092],[a,h-.087]],.065,.074,reveal,.152)
      f.string(Math.min(a,b),Math.max(a,b),h-.153,h-.051,.101,reveal)
    }
  }
  if(wall){
    f.string(l,r,47.497,47.68,.201,cap,-.131,true)
    for(const s of [-1,1]){
      const centre=s*w*.347
      if(!back&&!f.far){
        f.string(s<0?l:centre-.453,s<0?centre+.453:r,54.62,54.754,.183,dress)
        f.string(s<0?l:centre-.453,s<0?centre+.453:r,54.553,54.62,.141,deep)
      }
      if(back&&!f.coarse)lancet(f,centre,1.504,44.1,46.539,.021,{fan:false})
      else if(!back&&!f.far){
        f.insert(centre,46.416,1.618,.817,.048,0x2a2929)
        f.string(centre-.817,centre+.816,46.817,46.912,.126,pale)
        for(const i of [-1,1])f.post(centre+i*.324,45.99,46.857,.092,.117,dress)
        if(f.detail)for(let j=-8;j<=8;j++)f.insert(centre+j*.094,46.416,.019,.817,.063,lead)
      }
    }
  }
}

function broadLight(f,width,back){
  const centre=width*.277
  const l=-centre,r=centre
  const base=47.742,lintel=50.819,upper=52.383
  const spring=54.938
  const crest=spring+.932
  f.plane(pale,l-.115,r+.115,base-.039,spring,.038)
  arch(f,0,spring,centre*2+.089,crest-spring,.236,.169,cap,pale)
  for(let k=-1;k<=1;k++){
    const x=k*centre*.657
    const w=centre*.625
    lancet(f,x,w,base,lintel,.053,{fan:false,frame:false})
    lancet(f,x,w,upper,spring+(k?.109:.472),.054,{frame:false})
  }
  if(f.far)return
  f.string(l-.34,r+.34,47.665,47.759,.282,cap,-.074,true)
  f.string(l,r,lintel,lintel+.106,.128,dress)
  for(const s of [-1,1])for(const u of [.336,.991]){
    const x=s*centre*u,h=(u<.5?crest-.207:spring-.051)
    f.post(x,base-.043,h,.154,.234,dress,.017)
    f.post(x,base-.057,h,.071,.272,cap,.213)
    if(!f.coarse&&u<.5){
      f.rod([[x,h],[x,h+.284],[x-s*.108,h+.569]],.078,.292,dress)
      f.insert(x,h+.194,.223,.061,.344,pale)
    }
  }
  if(f.coarse)return
  for(const s of [-1,1]){
    f.rod([[0,spring+.438],[s*centre*.291,spring+.81]],.061,.233,cap)
    f.rod([[0,spring+.801],[s*centre*.291,spring+.396]],.068,.235,dress)
  }
  if(back)f.string(l,r,base-1.013,base-.904,.171,cut)
}

function transeptSide(f,length,facingOuter,isNorth){
  const l=-length*.5,r=-l
  const deepEdge=56.953
  f.plane(rough,l,r,42.214,deepEdge,0,true,.748)
  f.string(l,r,47.568,47.749,.171,pale,-.147)
  f.string(l,r,deepEdge-.072,deepEdge+.125,.079,cap,-.218)
  const quiet=f.coarse?f:bay(f.b,f.u,f.v,isNorth?pi:0,true)
  const pitch=(r-l)/7
  for(let k=0;k<7;k++){
    if(k===0||k===6)continue
    const x=l+(k+.5)*pitch
    if(facingOuter&&k>1&&k<5)continue
    const behind=(isNorth?k<2:k>4)
    const w=facingOuter?2.508:2.157
    tracery(quiet,x,w,47.851,55.124,.038)
    if(behind&&!f.far)lancet(quiet,x,w-.35,43.787,46.411,.029,{fan:false})
  }
  if(!f.far)for(const sign of [-1,1]){
    const x=sign*(r-.913)
    f.post(x,42.981,56.35,.097,.144,lead)
    f.rod([[x,56.31],[x,56.791]],.104,.192,lead,.127)
  }
}

function transept(b,north){
  const v=north?-11.615:10.779
  const w=north?10.47:10.35
  const a=north?-6.194:-5.956,c=north?28.943:28.621
  const x=(a+c)*.5
  const west=bay(b,a,v,front),east=bay(b,c,v,-front)
  for(const [f,back] of [[west,false],[east,true]]){
    gable(f,w,back?42.081:44.171,eaves+.369,1.78,.249,true,back)
    broadLight(f,w,back)
  }
  // Stepped roof over the north range, open light well in its opposite
  // number. Both are distinct in the roof survey above the side walls.
  const span=north?[[a,7.663,0],[7.663,15.724,.581],[15.724,c,0]]:
    [[a,9.637,0],[13.486,c,0]]
  const roofFrame=bay(b)
  for(const side of [-1,1]){
    const z=v+w*.5*side
    const f=bay(b,x,z,side<0?pi:0)
    transeptSide(f,c-a,(north?-1:1)===side,side<0)
    const l=-(c-a)*.5,r=-l
    f.face(cut,[l,56.678,-.209],[r,56.678,-.209],[r,57.031,-.209],[l,57.031,-.209])
    if(!f.coarse)f.box(0,56.649,-.281,r-l,.197,.211,lead)
    for(const [start,end,lift] of span){
      const top=59.156+lift,low=56.662+lift
      const x0=start+(start===a?.092:0),x1=end-(end===c?.091:0)
      const u=side>0?x0:x1,h=side>0?x1:x0
      const edge=v+side*(w*.5-.369)
      roofFrame.tile(roof,[u,low,edge],[h,low,edge],[h,top,v],[u,top,v])
      if(side===1)roofFrame.line([u,top,v],[h,top,v],.17,roofedge,.238)
      if(lift){
        roofFrame.box((u+h)*.5,low-.621,edge,Math.abs(h-u),.689,.21,cut,dress)
      }
    }
  }
  if(!north){
    roofFrame.box(11.561,55.314,10.779,3.856,1.427,10.379,cut,lead)
    for(const t of [9.629,13.496])roofFrame.box(t,56.713,10.74,.206,2.461,10.396,reveal,cap)
  }
  if(roofFrame.far)return
  roofFrame.box(11.548,57.463,north?-7.456:6.646,8.166,1.285,1.83,dress,lead)
  roofFrame.box(11.548,58.698,north?-7.456:6.646,8.372,.19,1.963,cut,reveal)
  if(!north){
    roofFrame.box(11.597,56.745,9.77,3.05,.257,4.763,iron,slate)
  }
  if(roofFrame.coarse)return
  for(const t of north?[7.643,15.733]:[9.608,13.51]){
    for(const s of [-1,1]){
      const ridge=north?59.814:59.246
      roofFrame.line([t,ridge,v],[t,ridge-2.412,v+s*4.672],.104,tin,.162)
      if(north){
        const u=t<11?-s:s
        const e=v+4.764*s
        const p=[t,ridge-.754,v],q=[t,ridge-3.163,e],d=[t,ridge,e],h=[t,ridge,v]
        d[1]-=2.473
        if(u>0)roofFrame.face(cut,q,p,h,d)
        else roofFrame.face(cut,p,q,d,h)
      }
    }
  }
  // A bank of glazed lights on each inner slope and rectangular vents
  // alongside the upstand. Frames have their own lead flashings.
  const d=north?1:-1
  for(const [u,w,z] of north?[[5.374,1.41,1.695],[21.44,1.113,1.256]]:
       [[5.469,1.372,1.681],[18.53,1.143,1.879]]){
    const y=59.164-.529*z
    roofFrame.box(u,y-.416,v+z*d,w,.881,1.199,iron,tin)
    roofFrame.box(u,y+.434,v+z*d,w+.079,.087,1.323,tin,slate)
  }
  if(north){
    const f=roofFrame,l=9.876,r=12.424,t=59.834
    f.face(slate,[l,t,-11.717],[r,t,-11.717],[r,t-.943,-13.495],[l,t-.943,-13.495])
    for(const u of [l,l+.851,r-.851,r])f.line([u,t+.017,-11.717],[u,t-.943,-13.495],.059,tin)
    f.line([l,t-.446,-12.589],[r,t-.446,-12.589],.062,tin)
  }
}

function wingEnd(b,v,sign){
  const f=bay(b,11.519,v,sign>0?0:pi)
  const w=13.092
  gable(f,w,42.307,55.598,2.114,.227,false)
  f.string(-w*.5,w*.5,47.244,47.419,.147,pale)
  for(const x of [-3.997,0,3.997]){
    tracery(f,x,x?2.189:2.824,47.793,54.744,.027)
    if(!f.far)lancet(f,x,2.011,43.967,46.532,.033,{fan:false})
  }
}

function wingSide(b,north,west,v1,v2){
  const v=(v1+v2)*.5,n=9
  const r=(v2-v1)*.5,l=-r,w=r*2/n
  const f=bay(b,west?4.977:18.029,v,west?front:-front)
  const q=f.coarse?f:bay(b,west?4.977:18.029,v,west?front:-front,true)
  f.plane(dress,l,r,42.411,55.409,0,false,.664)
  f.plane(stone,l,r,42.419,47.378,.013,true,.739)
  f.string(l,r,47.362,47.546,.194,pale)
  f.string(l,r,54.393,54.561,.146,pale)
  f.string(l,r,55.383,55.532,.183,cap,-.141)
  for(let k=0;k<n;k++){
    const x=l+(k+.5)*w
    const end=k===0||k===n-1
    if(end){
      f.plane(rough,x-.5*w,x+.5*w,47.533,55.359,.018,true,.946)
      if(!f.far)tracery(q,x,w*.598,47.867,54.175,.074)
    }else tracery(q,x,w-.727,47.842,54.167,.062)
    if(k&&!f.far)f.post(x-w*.5,47.461,54.535,.219,.165,pale)
    if(!f.far){
      lancet(q,x,w*.661,43.933,46.583,.073,{fan:false})
      if(!f.coarse&&!end){
        f.string(x-w*.393,x+w*.393,47.733,47.861,.208,cap)
        f.post(x-w*.5,47.513,54.534,.083,.232,cap,.097)
      }
    }
  }
  const top=57.531
  f.tile(roof,[l,54.264,-.368],[r,54.264,-.368],[r,top,-6.518],[l,top,-6.518])
  f.face(cut,[l,55.478,-.201],[r,55.478,-.201],[r,54.207,-.201],[l,54.207,-.201])
  f.box(0,54.128,-.298,r-l,.192,.263,lead)
  if(!f.coarse){
    for(let i=1;i<=2*n;i++){
      const x=l+(i-.5)*w*.5
      f.line([x,54.373,-.412],[x,55.361,-2.316],.042,tin,.058)
      f.box(x,55.307,-2.291,.154,.141,.158,tin)
    }
  }
  if(west){
    f.line([l,top,-6.518],[r,top,-6.518],.138,roofedge,.187)
    return
  }
  // The covered walk at the eastern side continues past the windows.
  const depth=north?2.764:2.348
  f.face(cut,[l,53.318,depth],[r,53.318,depth],[r,54.426,-.085],[l,54.426,-.085],27)
  f.string(l,r,53.136,53.327,depth,cut,-.059,true)
  f.string(l,r,47.189,47.412,depth-.04,reveal,-.045,true)
  const posts=Math.max(4,Math.round((r-l)/4.128))
  for(let i=0;i<=posts;i++){
    const x=l+(r-l)*i/posts
    if(f.coarse)f.post(x,42.327,53.229,.378,depth,pale,depth-.284)
    else{
      f.box(x,42.327,depth-.232,.31,10.832,.358,dress)
      f.box(x,47.248,depth-.212,.45,.241,.426,cap)
      f.box(x,52.714,depth-.212,.434,.418,.43,pale)
    }
  }
}

export function ranges(b){
  for(const north of [true,false]){
    transept(b,north)
    const start=north?-50.516:15.918,end=north?-16.82:49.748
    wingSide(b,north,true,start,end)
    wingSide(b,north,false,start,end)
    wingEnd(b,north?start:end,north?-1:1)
  }
}
