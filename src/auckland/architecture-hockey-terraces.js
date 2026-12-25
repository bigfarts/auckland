import {hockeyAxis,hockeyPoint} from './architecture-hockey-centre-plan.js'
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

// Permanent banks only. Use the stadium seats on individually stepped
// risers. Leave the openings between groups clear of the shader aisles.
function seats(b,f,bays,v,dir,base,n,depth,rise){
  const next=(j,q=0)=>v+dir*(j+q)*depth
  for(const [a,c] of bays){
    const count=Math.min(26,Math.round((c-a)/.508))
    const l=dir>0?a:c,r=dir>0?c:a
    const back=next(n)
    if(f.far){
      f.face(0x82898a,[l,base+.59,v],[l,base+n*rise+.59,back],
        [r,base+n*rise+.59,back],[r,base+.59,v])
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

// The public stair beside the village green is the only one here
// with a single walking level from street grade to the entry doors.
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
    [20.31,28.61],[30.78,36.68],[38.46,48.32]]
  seats(b,f,east,-53.17,1,terrace,4,.837,.375)
  f.box(16.86,34.46,-49.088,63.51,1.797,1.79,stone)
  f.box(16.86,36.251,-49.088,63.51,.469,1.79,stone)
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
  guard(b,f,[-22.45,deck,-49.691],[-22.45,deck,-39.8])
  guard(b,f,[-22.45,deck,-37.39],[-22.45,deck,-32.45])
  stair(b,f,-28.43,-22.45,-38.595,2.41,deck,19,true)
  if(!f.coarse)for(const w of [-39.8,-37.39])guard(b,f,[-22.45,deck,w],[-19.8,deck,w])
}
