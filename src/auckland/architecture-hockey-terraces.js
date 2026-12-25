import {hockeyAxis,hockeyPoint} from './architecture-hockey-centre-plan.js'
import {thresholds} from './architecture-hockey-apron.js'
import {groundAt} from './streetscape-height.js'

const stone=0xb8b9b5,soffit=0xa0a19c,edge=0x444a4c,rail=0xd2d5d4,iron=0x757e80
const deck=36.72,terrace=34.45
const axis=hockeyAxis[2]
export const point=([u,y,v])=>{
  const [x,z]=hockeyPoint(u,v)
  return [x,y,z]
}
export function solid(b,u,v,w,d){
  if(b.level!==3)b.hit(...hockeyPoint(u,v),w,d,-axis)
}

function guard(b,f,a,q,h=1.15){
  const [l,y,v]=a,[r,t,w]=q
  const n=Math.ceil(Math.hypot(l-r,v-w)/1.937)
  const pos=(u,h)=>[l+(r-l)*u,y+(t-y)*u+h,v+(w-v)*u]
  if(f.far)return
  f.line(pos(0,h),pos(1,h),.062,rail)
  if(f.coarse)return
  f.line(pos(0,.115),pos(1,.115),.044,iron)
  b.face('screenGlass',0xc5d6d6,...[pos(0,.105),pos(1,.105),pos(1,h),pos(0,h)].map(point))
  for(let i=0;i<=n;i++)f.line(pos(i/n,-.039),pos(i/n,h),.043,rail)
}

// The fourth seat back nearly meets the upper sill from across the
// pitch. Concrete steps fill the spaces beside the blocks, with a
// narrower return at each of the two through-roof floodlight masts.
function aisles(f){
  const start=-53.276,end=-49.974
  for(const [l,r] of [[-15.92,-14.44],[-2.36,-1.314],[8.04,10.72],[17.84,20.31],
    [28.61,30.78],[36.23,37.417],[48.32,49.77]]){
    if(f.coarse){
      f.face(stone,[l,terrace,start],[l,deck,end],[r,deck,end],[r,terrace,start])
      continue
    }
    const n=12
    for(let i=0;i<n;i++){
      const y=terrace+(deck-terrace)*i/n,h=y+(deck-terrace)/n
      const v=start+(end-start)*i/n,w=v+(end-start)/n
      f.face(soffit,[l,y,v],[l,h,v],[r,h,v],[r,y,v])
      f.face(stone,[l,h,v],[l,h,w],[r,h,w],[r,h,v])
    }
  }
  f.face(stone,[-15.92,terrace,start],[-15.92,terrace,end],[-15.92,deck,end])
  f.face(stone,[49.77,terrace,start],[49.77,deck,end],[49.77,terrace,end])
}

function seats(b,f,bays,v,dir,base,n,depth,rise){
  const next=(j,q=0)=>v+dir*(j+q)*depth
  for(const [a,c] of bays){
    const count=Math.min(26,Math.round((c-a)/.508))
    const l=dir>0?a:c,r=dir>0?c:a
    const back=next(n)
    if(f.far){
      f.face(0x82898a,[l,base+.59,v],[l,base+(n-1)*rise+.756,back],
        [r,base+(n-1)*rise+.756,back],[r,base+.59,v])
      continue
    }
    for(let j=0;j<n;j++){
      const y=base+j*rise,u=next(j),t=next(j+1)
      const plate=(x,z)=>[x,y+.009,z]
      const seat=(x,z,k)=>point([x,y+k,z])
      const uv=[2,j,count+2,j,count+2,j+1,2,j+1]
      f.face(0x777d7d,plate(r,u),plate(l,u),plate(l,t),plate(r,t))
      f.face(soffit,[r,y-rise,u],[l,y-rise,u],plate(l,u),plate(r,u))
      const front=next(j,.31),rear=next(j,.82),top=next(j,.939)
      b.face('edenSeats',0xa1a39f,seat(l,front,.026),seat(r,front,.026),
        seat(r,rear,.486),seat(l,rear,.486),uv)
      b.face('edenSeats',0xb7b8b4,seat(l,rear,.427),seat(r,rear,.427),
        seat(r,top,.779),seat(l,top,.779),uv)
      if(!b.level){
        f.line([a,y+.431,rear],[c,y+.431,rear],.057,edge)
        f.line([a,y+.045,u],[c,y+.045,u],.035,0xababa5,.072)
      }
      for(const x of [l,r]){
        const hi=x===l?t:u,lo=x===l?u:t
        f.face(stone,[x,base-.028,lo],[x,base-.028,hi],plate(x,hi),plate(x,lo))
      }
    }
  }
}

// The entrance stair rises to the upper doors. The remaining flights
// in this direction carry spectators only.
function stair(b,f,start,end,v,width,y,n,entry=false,startHeight=null){
  const [x,z]=hockeyPoint(start,v)
  const grade=startHeight??(f.far?y-.17*n:groundAt(b,x,z)+.132)
  const pitch=(end-start)/n,rise=(y-grade)/n
  const half=width*.5,steps=[]
  if(f.coarse){
    f.line([start,grade-.075,v],[end,y-.075,v],.225,stone,width)
  }else{
    for(let j=0;j<n;j++){
      const t=start+(j+.5)*pitch,h=grade+(j+1)*rise
      f.box(t,h-.26,v,Math.abs(pitch)+.001,.26,width,soffit,stone,true)
      steps.push((j+1)*Math.abs(pitch),h)
    }
    f.line([start,grade-.102,v],[end,y-.222,v],.177,soffit,width-.052)
  }
  for(const w of [v-half,v+half]){
    guard(b,f,[start,grade+.05,w],[end,y+.05,w],1.05)
    if(entry&&!f.far)solid(b,(start-19.88)*.5,w,-19.88-start,.055)
  }
  if(!entry)return solid(b,(start+end)*.5,v,Math.abs(end-start),width+.06)
  if(f.coarse)return
  steps.push(-19.81-start,y)
  ;(b.gardenSteps??=[]).push({x,z,tx:Math.cos(axis),tz:Math.sin(axis),half,elevated:true,steps})
}

// The walk between pitches crosses two short flights in front of
// the building. Follow each tread with the same walking index as
// the upper stair. The guard is on the far side of the mapped route.
function plaza(b,f){
  if(f.coarse)return
  const left=-35.66,right=-33.025,u=(left+right)*.5,half=(right-left)*.5
  for(const [v,w,a,d,n] of thresholds){
    const t=(w-v)/n,[x,z]=hockeyPoint(u,v),steps=[]
    for(let i=0;i<n;i++){
      const height=a+(i+1)*(d-a)/n+.025
      f.box(u,height-.692,v+(i+.5)*t,2*half,.692,t+.001,stone,stone)
      steps.push((i+1)*t,height)
    }
    ;(b.gardenSteps??=[]).push({x,z,tx:-Math.sin(axis),tz:Math.cos(axis),half,elevated:true,steps})
    guard(b,f,[right,a,v],[right,d,w],1.041)
    solid(b,right,(v+w)*.5,.062,w-v)
  }
  // Retaining edges back the apron below the two outside landings.
  for(const [v,y,end] of [[-49.91,32.93,-20.02],[-38.346,34.09,-28.43]]){
    f.box((right+end)*.5,y-1.443,v,end-right,1.443,.179,stone)
    guard(b,f,[right,y,v],[end,y,v],1.184)
    solid(b,(right+end)*.5,v,end-right,.179)
  }
}

export function terraces(b,f){
  // 34.45 m apron facing Cello 1. The walking path runs beneath
  // it, so the exposed ends of the plate and soffit matter here.
  f.box(14.585,terrace-.214,-53.213,76.455,.214,4.014,soffit,stone,true)
  f.box(14.585,terrace-.132,-55.248,76.455,.117,.072,edge)
  guard(b,f,[-23.64,terrace,-55.2],[52.81,terrace,-55.2],1.226)
  guard(b,f,[-23.64,terrace,-55.2],[-23.64,terrace,-54.661])
  guard(b,f,[52.81,terrace,-55.2],[52.81,terrace,-55.035])
  // The lower laser points resolve both two-flight stairs, including
  // the 33.15 m landings. Follow the rendered ground at the first step.
  for(const [x,a,d,e,v,w] of [
    [-28.39,-26.54,-25.53,-23.64,-53.85,1.622],
    [57.766,55.872,54.621,52.81,-54.07,1.93]
  ]){
    const base=33.15
    stair(b,f,x,a,v,w,base,7)
    f.box((a+d)*.5,base-.246,v,Math.abs(a-d),.246,w,soffit,stone,true)
    for(const r of [v-w*.5,v+w*.5])guard(b,f,[a,base+.05,r],[d,base+.05,r],1.05)
    solid(b,(a+d)*.5,v,Math.abs(a-d),w+.06)
    stair(b,f,d,e,v,w,terrace,7,false,base)
  }
  const east=[[-14.44,-2.36],[-.54,8.04],[10.72,17.84],
    [20.31,28.61],[30.78,36.23],[38.46,48.32]]
  seats(b,f,east,-53.17,1,terrace,4,.837,.495)
  aisles(f)
  f.box(16.925,34.43,-49.088,65.69,1.827,1.79,stone,stone,true)
  f.box(16.925,36.251,-49.088,65.69,.469,1.79,stone)
  for(const x of [-1.07,37.65]){
    f.line([x,31.42,-52.01],[x,41.39,-52.01],.324,rail)
    solid(b,x,-52.01,.34,.34)
  }
  // The deck on TigerTurf 2 drops a level through the centre bay.
  const west=35.974
  f.box(11.85,west-.22,-34.18,39.9,.22,3.51,soffit,stone,true)
  f.box(-15.26,deck-.24,-34.18,14.38,.24,3.51,stone,stone,true)
  f.box(36.39,deck-.24,-34.18,9.19,.24,3.51,stone,stone,true)
  guard(b,f,[-8.1,west,-32.45],[31.8,west,-32.45],1.122)
  guard(b,f,[-22.45,deck,-32.45],[-8.1,deck,-32.45])
  guard(b,f,[31.8,deck,-32.45],[40.985,deck,-32.45])
  seats(b,f,[[-7.94,4.03],[4.91,15.63],[18.8,31.18]],-32.63,-1,west,2,.797,.363)
  stair(b,f,46.05,40.985,-33.81,1.83,deck,16)
  // Plain and glass balustrades return around the open end.
  f.box(-21.083,deck-.361,-42.36,2.734,.361,14.67,soffit,stone,true)
  const v=-36.97,half=1.378
  guard(b,f,[-22.45,deck,-49.691],[-22.45,deck,v-half])
  guard(b,f,[-22.45,deck,v+half],[-22.45,deck,-32.45])
  stair(b,f,-28.43,-23.964,v,2*half,deck,15,true,34.09)
  f.box(-23.207,deck-.264,v,1.514,.264,2*half,stone,stone,true)
  if(!f.coarse)for(const w of [v-half,v+half])guard(b,f,[-23.964,deck,w],[-19.8,deck,w])
  plaza(b,f)
}
