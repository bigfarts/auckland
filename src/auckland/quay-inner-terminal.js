// Paired upper and lower berths in the original ferry basin. The
// hinged ramp, slip plate and pontoon are separate from the sail sheds.
import {frame} from './architecture-frame.js'
import {westRun,eastRun,centreRun,northRun,northDatum,northGate,northOpening,outerRun,outerDatum} from './quay-inner-levels.js'

const beam=0x69787c,iron=0x30383a,silver=0xb4bcbf,white=0xe2e1dc
const yellow=0xd6ac45,concrete=0x999a95,brushed=0x979f9f
const p=(x,d,y)=>[x,y,-d]

function surface(f,l,r,a,c,y,h,depth,col){
  const q=[p(l,a,y),p(r,a,y),p(r,c,h),p(l,c,h)]
  const base=q.map(([x,t,z])=>[x,t-depth,z])
  f.face(col,...q,22)
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    f.face(beam,base[i],base[j],q[j],q[i])
  }
  if(!f.far)f.face(iron,...base.reverse())
}
function rail(b,f,x,a,c,y,h,divider=false){
  const n=Math.ceil((c-a)/2.213)
  const line=(v,w,col)=>f.line(p(x,a,y+v),p(x,c,h+v),w,col)
  if(f.far){
    f.strip(p(x,a,y+.626),p(x,c,h+.626),.461,beam,[1,0,0])
    return
  }
  line(1.083,.064,silver)
  line(.116,divider?.077:.149,beam)
  for(let i=0;i<=n;i++){
    const d=a+(c-a)*i/n,t=y+(h-y)*i/n
    f.box(x,t-.086,-d,.059,1.166,.067,beam)
  }
  if(b.level<2){
    line(.883,.032,silver)
    line(.671,.025,brushed)
    line(.443,.024,brushed)
  }
}
function archedRoof(b,f,run,a,c,rise,n,base){
  const w=run.half+.064
  const steps=f.far?2:b.level?6:10
  const roof=(j,d,h=0)=>{
    const t=j*2/steps-1
    return p(w*t,d,base(d)+rise*(1-t*t)+h)
  }
  for(let j=0;j<steps;j++){
    const a0=roof(j,a),a1=roof(j+1,a),c0=roof(j,c),c1=roof(j+1,c)
    f.face(0xd9ded8,a0,a1,c1,c0)
    if(f.far)continue
    f.face(0xa4afb4,roof(j,c,-.113),roof(j+1,c,-.113),roof(j+1,a,-.113),roof(j,a,-.113))
    for(const d of [a,c])f.line(roof(j,d,-.045),roof(j+1,d,-.045),.174,white,.092)
  }
  for(const j of [0,steps]){
    f.line(roof(j,a,-.046),roof(j,c,-.046),.186,white,.117)
    const top=run.level
    const x=(j===0?-1:1)*(run.half-.036)
    const m=[run.point(x,a,top(a)+.241),run.point(x,c,top(c)+.241),
      run.point(x,c,base(c)-.086),run.point(x,a,base(a)-.086)]
    if(!f.far)b.face('screenGlass',silver,...m)
    for(let k=0;k<=n;k++){
      const d=a+(c-a)*k/n
      f.line(p(x,d,top(d)-.037),p(x,d,base(d)-.049),.082,beam)
      if(!f.far)f.line(p(x,d,base(d)-.631),p(x*.711,d,base(d)-.034),.051,silver)
    }
  }
  if(!f.coarse)for(let i=1;i<n;i++){
    const d=a+(c-a)*i/n
    for(let j=0;j<steps;j++)f.line(roof(j,d,-.139),roof(j+1,d,-.139),.078,nickel)
    f.box(0,base(d)+rise-.227,-d,.811,.087,.105,white,white,true)
  }
}
const nickel=0xbac0bd
function ramp(b,run){
  const {x,z,angle,half:w,length:d,low,high,level,reverse,heel,back}=run
  const f=frame(b,[x,z,angle],0)
  const y=level(0),h=level(d)
  surface(f,-w,w,0,d,y,h,.245,0x7d827f)
  // Join the short arm of the L. The upper return turns back along
  // the quay. The lower one leaves room to turn onto the outer pontoon.
  surface(f,-w-.48,w,reverse?d:-heel,reverse?d+heel:0,low,low,.284,0x697274)
  surface(f,reverse?-4.1:-w-.147,4.981,reverse?-back:d,reverse?0:d+back,high,high,.524,concrete)
  if(!reverse)rail(b,f,-w-.104,d,d+back,high,high)
  rail(b,f,w-.051,reverse?d:-heel,reverse?d+heel:0,low,low)
  for(const s of [-1,1]){
    const u=s*(w-.051)
    rail(b,f,u,0,d,y,h)
    f.line(p(u,0,y-.21),p(u,d,h-.21),.335,beam,.185)
    if(f.far)continue
    f.line(p(u-s*.141,0,y+.007),p(u-s*.141,d,h+.007),.013,yellow,.087)
    for(const v of [0,d]){
      const t=level(v)
      f.box(u,t-.141,-v,.242,.341,.627,iron)
      f.line(p(u-.12,v,t-.113),p(u+.12,v,t-.113),.128,silver)
    }
  }
  if(reverse)rail(b,f,0,.224,d-.221,level(.224),level(d-.221),true)
  const a=reverse?.079:.138,c=d-.151
  archedRoof(b,f,run,a,c,.316,Math.ceil(d/3.93),d=>level(d)+2.467)
  if(f.far)return
  for(const v of [0,d]){
    f.box(0,level(v)+.003,-v,w*2-.216,.022,.43,silver)
    if(!b.level)f.box(0,level(v)+.024,-v+.145,w*2-.274,.007,.064,yellow)
  }
  if(b.level<2){
    for(let i=0;i<13;i++){
      const v=(i+.5)*d/13,t=level(v)
      f.line(p(-w,v,t-.251),p(w,v,t-.251),.117,iron,.11)
    }
    if(!reverse){
      const v=-heel+.067
      f.line(p(-w-.443,v,low+1.054),p(w,v,low+1.054),.073,silver)
      for(let j=0;j<4;j++)f.line(p(-w-.443,v,low+.117+j*.233),p(w,v,low+.117+j*.233),.037,beam)
      for(const u of [-w-.443,-.184,w-.041])f.line(p(u,v,low-.092),p(u,v,low+1.087),.066,beam)
    }
  }
}

function transferRoof(b,site,width,length,y){
  const f=frame(b,site,y),w=width*.5
  const a=-length*.5,r=length*.5
  for(const s of [-1,1]){
    f.line([s*w,2.408,a],[s*w,2.408,r],.154,silver,.134)
    const p=[[s*w,2.486,a],[s*w,2.486,r],[0,2.627,r],[0,2.627,a]]
    if(f.far)f.face(0x838f9a,...p)
    else b.at(site[0],y,site[1],-site[2],()=>{
      b.face('screenGlass',silver,...p)
      b.line(s*w*.5,2.529,a,s*w*.5,2.529,r,.028,.043,brushed)
    })
  }
  const n=Math.ceil(length/2.734)
  for(let j=0;j<=n;j++){
    const d=a+(r-a)*j/n
    for(const s of [-1,1]){
      f.line([s*w,2.439,d],[0,2.582,d],.094,silver)
      if(j%2===0||j===n)f.line([s*w,-.357,d],[s*w,2.439,d],.078,beam)
      if(b.level===0&&j<n)f.line([s*w,2.472,d+(r-a)/(2*n)],[0,2.617,d+(r-a)/(2*n)],.036,white)
    }
  }
  f.line([0,2.589,a],[0,2.589,r],.089,nickel)
}

function north(b){
  const {x,z,angle,length:d,half:w,point}=northRun
  const y=northDatum
  const f=frame(b,[x,z,angle],0)
  surface(f,-w,w,0,d,y,y,.462,concrete)
  for(const u of [-w,-.19]){
    if(u===-w&&!f.far){
      rail(b,f,u,1.11,northGate-northOpening,y,y)
      rail(b,f,u,northGate+northOpening,d-1.11,y,y)
    }else rail(b,f,u,1.11,d-1.11,y,y)
    f.line(p(u,0,y+2.319),p(u,d,y+2.319),.101,silver)
  }
  for(const [u,width] of [[-1.393,2.424],[1.19,2.729]]){
    const [a,,c]=point(u,d*.5,0)
    transferRoof(b,[a,c,angle],width,d,y)
  }
  // Protective fascia on the higher of the two baggage lanes.
  for(const side of [-1,1]){
    f.line(p(1.19+side*1.198,.018,y+2.377),p(1.19+side*1.198,d,y+2.377),.178,white)
  }
}
function outer(b){
  const {x,z,angle,half,point}=outerRun
  const y=outerDatum,site=[x,z,angle],f=frame(b,site,0)
  surface(f,-half,half,-5.21,5.77,y,y,.394,concrete)
  surface(f,half,4.493,2.937,5.77,y,y,.394,concrete)
  transferRoof(b,site,2.63,10.245,y)
  rail(b,f,-half+.057,-5.18,5.694,y,y)
  rail(b,f,half-.057,-5.18,2.937,y,y)
  for(const [u,d] of [[-half+.06,5.673],[half-.075,5.673]]){
    if(f.far)f.line(p(u,d,-1.485),p(u,d,y),.31,iron)
    else b.pipe(point(u,d,-1.485),point(u,d,y),.188,iron,'plaster',.188,9)
  }
  for(const h of [.143,.945,1.087]){
    f.line(p(-half,5.706,y+h),p(4.423,5.706,y+h),h===.945?.041:.064,beam)
  }
  for(const u of [-1.365,.024,1.47,2.97,4.392])f.line(p(u,5.706,y),p(u,5.706,y+1.073),.065,silver)
}
export function innerTerminal(b,west){
  if(west){
    ramp(b,westRun)
    outer(b)
  }else{
    ramp(b,eastRun)
    ramp(b,centreRun)
    north(b)
  }
}
