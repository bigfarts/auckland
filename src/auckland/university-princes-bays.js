import {bay} from './university-clock-plan.js'
import {sash,dentils,roundArch,timberDoor,returned,white,plaster,cut} from './university-classical.js'
import {body,hip,chimney,elevation,hood,bowWindow,cream,pine,sandstone,putty,iron,slate} from './university-princes-timber.js'

const stucco=0xd6cbb4,ash=0xaaa79a,linen=0xe8e1cf,rust=0x874d39

// Canted and round windows are real plan returns, including the outer
// room behind the glass. Cap the bow with a metal cone joining the hip.
function oriel(f,points,y,mid,t,colour,style,bars,projection){
  const apex=[(points[0][0]+points.at(-1)[0])*.5,t+.642,points[0][1]-.282]
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i]
    const [g,w]=returned(f,...a,...b)
    g.plane(colour,-w,w,y-1.866,t,0)
    g.string(-w-.043,w+.042,y-.032,y+.143,.113,cut,-.108,true)
    g.string(-w-.032,w+.033,mid-.294,mid-.088,.125,linen,-.139,true)
    g.string(-w-.058,w+.069,t-.109,t+.054,.192,linen,-.144,true)
    if(!f.coarse){
      g.string(-w-.043,w+.046,mid+.109,mid+.201,.192,cut,-.066)
      g.string(-w-.021,w+.047,t-.186,t-.111,.131,sandstone,-.05)
      g.string(-w-.083,w+.084,t+.036,t+.105,.204,iron,-.047,true)
    }
    if(bars.includes(i)){
      for(const [low,high] of [[y,mid],[mid,t]]){
        const span=w*2-projection
        if(style==='arched')bowWindow(g,0,span,low+.801,high-.698,.014,white)
        else sash(g,0,span,low+.791,high-.621,.011,{colour:white,hood:false,split:.825})
        if(!g.far)g.string(-w-.021,w+.023,low+.637,low+.759,.205,cream)
      }
      if(style==='arched'&&!g.coarse)dentils(g,-w,w,t-.305,.147,.279)
    }
    f.face(slate,[a[0],t,a[1]],[b[0],t,b[1]],apex,null,27)
    if(!f.far)f.line([a[0],t+.046,a[1]],apex,.054,ash)
  }
}
function curve(x,z,r,from,to,count){
  return Array.from({length:count+1},(_,i)=>{
    const a=from+(to-from)*i/count
    return [x+Math.sin(a)*r,z+Math.cos(a)*r]
  })
}

export function twentySeven(f,s){
  const y=s.floor,z=s.door,upper=52.347,t=55.893
  const main=[-6.984,-10.462,2.213,z]
  const walls=body(f,main,y,t,stucco,false)
  hip(f,main,t+.064,57.994,slate,.021,.246)
  const side=[2.136,-11.941,6.552,-.541]
  const wing=body(f,side,y,55.401,stucco,false)
  hip(f,side,55.458,57.163,slate,.047,.178)
  const rear=[-1.834,-17.593,11.48,-10.23]
  const tail=body(f,rear,47.952,55.158,stucco,false,3.882)
  hip(f,rear,55.178,57.78,slate,0,.263)
  const elbow=[5.981,-11.15,9.272,-3.829]
  const annex=body(f,elbow,y,55.217,stucco,false)
  hip(f,elbow,55.259,56.149,slate,.03,.243)
  const low=[8.323,-13.525,9.99,-7.481]
  const short=body(f,low,48.221,52.17,sandstone,false)
  hip(f,low,52.221,52.398,slate,.211,.17)
  // Front bay has four tall lights per storey. The additional cheeks close
  // against the older wall, leaving a reveal either side.
  const points=curve(-4.327,-1.971,2.494,-1.475,1.475,8)
  oriel(f,points,y,upper,56.164,cream,'plain',[3,4,5,6],.266)
  f.string(-6.921,2.183,upper-.189,upper+.027,z+.165,cream,z-.012)
  f.string(-6.841,2.015,upper+.094,upper+.177,z+.107,cut,z-.012)
  timberDoor(f,s.entry,1.283,y,2.841,z+.038,0x60422f,false)
  sash(f,.794,1.162,upper+.77,t-.501,z+.017,{colour:cream,hood:true})
  for(const side of [-1,1])bowWindow(f,3.537+.622*side,1.004,y+.773,51.327,-.531,cream,true)
  sash(f,3.548,1.11,upper+.705,54.731,-.528,{colour:cream})
  elevation(walls[3],y,t,3.976,pine,3.221,.987)
  elevation(wing[1],y,55.364,3.561,pine,3.494,.918)
  elevation(tail[1],48.149,55.12,3.427,cream)
  elevation(tail[2],48.034,55.129,3.473,cream)
  elevation(tail[3],48.034,55.129,3.473,cream)
  elevation(annex[0],y,55.221,3.467,cream,2.89)
  if(!f.far)elevation(short[1],48.336,null,3.52,cream)
  if(f.far)return
  // Open side arch above the sloping pedestrian ramp.
  const x=7.769,d=-.674
  roundArch(f,x,50.541,1.728,.965,d+.187,.321,.273,cream,52.114)
  for(let side of [-1,1]){
    f.box(x+side*1.066,47.981,d,.429,4.118,.527,cream)
    f.box(x+side*1.066,50.393,d,.481,.144,.629,plaster)
    f.box(x+side*1.055,47.259,d+1.243,.383,1.764,2.887,sandstone)
    f.box(x+side*1.055,48.977,d+1.244,.427,.087,2.928,cream)
  }
  for(let j=0;j<5;j++)f.box(x,47.122,d+1.013+j*.327,1.758,1.227-j*.137,.338,cut,plaster)
  f.string(x-1.32,x+1.32,52.036,52.224,d+.359,plaster,d-.373,true)
  const l=curve(-1.556,.057,1.912,-1.366,.181,9)
  for(let i=1;i<l.length;i++){
    const [a,h]=l[i-1],[c,k]=l[i]
    f.line([a,48.207,h],[c,48.207,k],.179,cut,.242)
  }
}

export function pembridge(f,s){
  const y=s.floor,z=-3.637,upper=53.445,t=57.265
  const bounds=[-8.268,-13.74,6.925,z]
  const walls=body(f,bounds,y,t,stucco,false,3.21)
  hip(f,bounds,t+.083,59.637,ash,.017,.387)
  const rear=[-9.636,-24.219,6.393,-13.611]
  const out=body(f,rear,49.313,56.513,stucco,false)
  hip(f,rear,56.587,59.29,ash,0,.382)
  elevation(walls[3],y,t,3.956,white,3.106)
  elevation(out[1],49.493,56.461,3.489,cream)
  elevation(out[2],49.354,56.461,3.638,cream)
  elevation(out[3],49.354,56.461,3.638,cream)
  for(const side of [-1,1]){
    const x=side*4.374
    const plan=[[x-1.918,z-.013],[x-.879,-2.367],[x+.872,-2.367],[x+1.917,z-.013]]
    oriel(f,plan,y,upper,t,stucco,'arched',[1,2,3],.363)
    chimney(f,x,-10.014,58.132,60.978,.931,stucco)
    f.string(x-1.671,x+1.71,upper-.161,upper+.027,z+.123,plaster,z-.012)
  }
  // Rounded northern side return beside the main bay.
  const flank=curve(6.045,-7.091,3.035,.138,Math.PI-.061,8)
  oriel(f,flank,y,upper,57.142,stucco,'plain',[2,4,6,7],.327)
  bayReturn(f)
  for(let a of [y,upper]){
    bowWindow(f,-7.146,1.169,a+.809,a+3.068,z+.029,white)
    bowWindow(f,6.591,.819,a+.86,a+3.076,z+.029,white)
  }
  for(const x of [-7.982,-6.486,6.129]){
    f.post(x,y,t,.312,z+.094,plaster,z-.012)
    if(!f.coarse)for(let i=0;i<17;i++)f.insert(x,y+.374+i*.429,.471,.021,z+.124,putty)
  }
  f.string(-8.391,7.092,t-.237,t+.052,z+.183,cream,z-.012)
  f.string(-8.319,7.163,upper-.133,upper+.076,z+.164,cream,z-.012)
  if(!f.far)dentils(f,-8.241,6.911,t-.351,z+.181,.329)
  // The open portico supports a projecting enclosed upper verandah.
  f.box(0,y-.016,-3.174,3.93,3.914,.935,stucco)
  timberDoor(f,0,1.647,y,2.891,s.door+.041,pine)
  roundArch(f,0,y+2.536,1.964,.911,s.door+.211,.112,.21,cream)
  f.box(0,upper-.408,-1.934,4.843,3.957,3.757,cream,cut,true)
  for(let side of [-1,1]){
    f.box(side*1.994,y-.513,-.501,.693,4.353,.907,stucco)
    f.box(side*1.995,y-.172,-.523,.826,.678,1.039,cream)
    f.box(side*1.991,y+2.062,-.514,.816,.207,1.079,plaster)
    const [g,w]=side>0?returned(f,2.425,-.096,2.425,z):returned(f,-2.425,z,-2.425,-.096)
    if(!f.far){
      for(let i=-1;i<=1;i++)sash(g,.92*i,.741,upper+.678,t-.589,.031,{colour:white,hood:false,split:.813})
      g.string(-w,w,upper+.47,upper+.624,.277,pine,-.119,true)
      g.string(-w,w,t-.304,t-.061,.286,pine,-.113,true)
      roundArch(g,0,51.712,2.559,1.038,-.064,.217,.216,cream,53.149)
    }
  }
  roundArch(f,0,51.713,3.404,1.199,.034,.241,.727,cream,53.193)
  for(let i=-2;i<=2;i++){
    sash(f,.733*i,.566,upper+.693,t-.638,.022,{colour:white,hood:false,split:.798})
  }
  hood(f,0,4.157,t-.524,.076,plaster,true)
  f.string(-2.449,2.455,upper+.42,upper+.633,.186,white,-.241,true)
  f.string(-2.612,2.61,t-.214,t+.053,.264,white,-.301,true)
  f.stone(putty,[[-2.462,t],[2.462,t],[0,58.433]],.017)
  f.rod([[-2.758,t-.041],[0,58.572],[2.758,t-.041]],.192,.276,cream)
  for(let side of [-1,1]){
    const a=[side*2.722,t-.016,.25],b=[0,58.537,.25],c=[0,58.747,-5.599],d=[side*2.742,t+.068,-5.599]
    if(side<0)f.face(ash,a,b,c,d,27)
    else f.face(ash,b,a,d,c,27)
  }
  if(f.far)return
  f.line([0,58.547,.254],[0,58.756,-5.671],.109,cut)
  f.string(-2.406,2.416,upper-.331,upper-.087,.111,cut)
  if(!f.coarse){
    for(let i=-7;i<=7;i++)f.post(i*.298,upper-.093,upper+.458,.098,.126,white,-.038)
    for(let j=0;j<3;j++)f.string(-2.473,2.457,upper-.239+j*.125,upper-.177+j*.125,.138,cream)
    for(let i of [-1,1]){
      const x=i*1.583
      const h=49.839,d=.36,e=2.837
      f.line([x,h,d],[x,h-1.069,e],.216,cream,.269)
      f.box(x,48.054,e,.409,.831,.457,plaster)
      f.face(cream,[x-.094,47.972,d],[x-.094,47.972,e],[x-.094,h-1.069,e],[x-.094,h,d])
      f.face(cream,[x+.094,47.972,e],[x+.094,47.972,d],[x+.094,h,d],[x+.094,h-1.069,e])
    }
  }
}
function bayReturn(f){
  const [g,w]=returned(f,6.935,-7.484,6.935,-13.781)
  sash(g,1.115,.967,50.174,52.731,.021,{colour:cream})
  sash(g,1.115,.981,54.148,56.524,.021,{colour:cream})
  g.string(-w,w,57.024,57.263,.164,cream)
}

export function stables(b){
  const f=bay(b,-81.098,-84.067)
  const A=[-5.277,-5.192,.107,6.853],B=[-.105,-5.16,6.108,.819]
  const g=body(f,A,44.919,50.05,rust,false,4.814,putty,0)
  const h=body(f,B,44.919,50.021,rust,false,4.814,putty,1)
  const wing=body(f,[.051,.677,3.631,4.936],45.291,47.311,cream,false)
  function gable(front,w,y,ridge){
    if(f.far)front.stone(rust,[[-w,y],[w,y],[0,ridge]],0)
    else front.b.face('brick',0x5b5149,front.xyz(-w,y,.009),front.xyz(w,y,.009),front.xyz(0,ridge,.009),null,
      [0,3.007,1.167*w,3.007,.5835*w,3.007+.601*(ridge-y)])
    front.rod([[-w,y],[0,ridge],[w,y]],.138,.062,putty)
  }
  for(const [span,y,ridge,axis] of [[A,50.004,51.858,0],[B,49.997,51.893,1]]){
    const [l,z,r,d]=span
    const u=(l+r)*.5,v=(z+d)*.5
    if(axis===0){
      f.face(slate,[l,y,d],[u,ridge,d],[u,ridge,z],[l,y,z],27)
      f.face(slate,[u,ridge,d],[r,y,d],[r,y,z],[u,ridge,z],27)
      for(const k of [0,2]){
        const [front,w]=g[k]
        gable(front,w,y,ridge)
        sash(front,0,.87,48.774,50.375,.022,{colour:iron,hood:false})
      }
    }else{
      f.face(slate,[l,y,d],[r,y,d],[r,ridge,v],[l,ridge,v],27)
      f.face(slate,[l,ridge,v],[r,ridge,v],[r,y,z],[l,y,z],27)
      const [front,w]=h[1]
      gable(front,w,y,ridge)
      sash(front,0,.924,48.584,50.335,.017,{colour:iron,hood:false})
    }
  }
  hip(f,[.047,.614,3.626,4.924],47.347,47.761,ash,0,.096)
  if(f.far)return
  for(const [q,w] of [g[3],h[2],h[0]]){
    const n=Math.round(w*2/1.825)
    for(let i=0;i<n;i++){
      const x=-w+2*w*(i+.5)/n
      sash(q,x,.673,46.489,47.238,.019,{colour:iron,hood:false,split:0})
      q.string(x-.429,x+.429,47.219,47.336,.094,putty)
    }
  }
  const [a]=wing[0]
  timberDoor(a,0,1.692,45.338,1.96,.074,iron)
  for(const [q,w] of [...g,...h]){
    if(q.far)continue
    q.string(-w,w,47.436,47.492,.091,cut)
    if(!q.coarse)q.line([w-.271,44.858,.113],[w-.271,50.038,.113],.076,iron)
    q.b.face('brick',0x5b5149,q.xyz(-w,44.948,.009),q.xyz(w,44.948,.009),q.xyz(w,49.942,.009),q.xyz(-w,49.942,.009),
      [0,0,1.167*w,0,1.167*w,3.007,0,3.007])
  }
}
