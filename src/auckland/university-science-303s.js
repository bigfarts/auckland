// Wellesley Street elevation of 303S and the 305 light court.
// https://cdn.architecturenow.co.nz/articles/social-pathways-university-of-auckland-science-centre-architectus/
// https://www.archdaily.com/620142/building-303-architectus
import {elevation,walls,roof,rectangle,duct,steel,slate,silver,zinc,ivory} from './university-science-parts.js'
import {princesBlocked} from './university-science-princes.js'

const face=[[-109.611,-16.725],[-55.772,-1.479],[-51.222,-19.193],[-67.393,-24.004],[-106.908,-22.489]]
const plant=[[-99.642,-15.696],[-64.104,-5.515],[-59.843,-21.649],[-68.072,-24.468],[-99.642,-24.143]]
const upper=68.067
const blue=0x4f777a,basalt=0x675047,aluminium=0x82959a
const inside=(u,v,r)=>face.every(([x,z],i)=>{
  const [a,b]=face[(i+1)%face.length]
  return (u-x)*(b-z)-(v-z)*(a-x)> -r*Math.hypot(a-x,b-z)
})
export function westBlocked(u,v,r){
  if(u> -50-r||v> -1+r||v< -96-r)return false
  if(u< -90.973+r&&princesBlocked(u,v,r))return true
  if(u>= -91.107-r&&u<= -53.458+r&&v> -94.031-r&&v< -59.799+r){
    if(v< -80.096-r&&u< -87.701-r)return false
    return true
  }
  return u> -91.094-r&&u< -70.414+r&&v< -31.646+r&&v> -67.932-r||
    u> -91.094-r&&u< -78.921+r&&v< -22.959+r&&v> -31.865-r||
    u> -78.74-r&&u< -66.414+r&&v< -23.107+r&&v> -30.318-r||inside(u,v,r)
}

function braces(f,e,a,b){
  const y=40.012,t=67.674
  for(const p of [a,b]){
    e.bar(p,y,p,t,.338,.333,silver,.327)
    if(!f.coarse)e.panel(p-.055,p+.055,y,t,.509,0xd1d4d0,25)
  }
  for(let j=0;j<4;j++){
    const x=j%2?b:a,X=j%2?a:b
    const h=y+j*(t-y)/4
    e.bar(x,h,X,h+(t-y)/4,.306,.244,silver,.245)
    if(!f.coarse)e.bar(x,h+.057,X,h+(t-y)/4+.057,.434,.046,ivory,.039)
  }
}
function glazedSlab(f){
  const [s,e,n,k,w]=walls(f,face)
  for(const side of [s,e,n,k,w]){
    const w=side.w
    side.panel(0,w,35.475,upper,0,basalt,22)
    for(let j=0;j<7;j++){
      const h=40.006+j*3.956
      const p=side===s?(j>4?1.73:7.837):.197
      side.pane(p,w-.184,h+.482,h+3.424,.054,blue,Math.max(1,Math.round((w-p)/1.679)),1,0,38+j)
      side.panel(p,w-.184,h+.213,h+.606,.069,0x587471,25)
      if(!f.coarse){
        side.bar(p,h+.567,w-.168,h+.567,.089,.086,aluminium)
        side.bar(p,h+3.405,w-.168,h+3.405,.117,.069,aluminium)
      }
    }
    if(side===s)continue
    if(!f.far)side.posts(.106,w-.104,39.449,upper,Math.max(1,Math.round(w/6.119)),.167,.178,zinc,.221)
  }
  const width=s.w
  // The lighter-green window extends across the end wall as a glass
  // box, projecting beyond the bronze precast levels on the street.
  const right=width-19.612
  s.pane(0,right,56.934,upper-.314,.326,0x548583,22,3,0,112)
  s.panel(0,right,56.63,56.94,.326,aluminium)
  s.panel(0,right,upper-.314,upper,.326,zinc)
  if(!f.far){
    const w=width-8.162
    s.posts(8.024,width-.138,38.815,upper,10,.228,.241,aluminium,.378)
    s.posts(.092,right-.046,56.93,upper,22,.407,.068,steel,.11)
    for(let j=0;j<3;j++)s.bar(0,57.022+j*3.536,right,57.022+j*3.536,.421,.12,aluminium)
    for(let j=0;j<=10;j++){
      const p=8.024+j*w/10
      s.panel(p-.114,p+.116,37.274,40.591,.064,0x383635)
      if(!f.coarse)s.bar(p,37.868,p,j>5?upper:56.661,.434,.073,silver,.054)
    }
    braces(f,s,width-w/10-.138,width-.138)
    if(!f.coarse){
      s.posts(.486,7.484,37.826,44.289,2,.211,.136,aluminium)
      s.pane(.311,7.737,37.849,44.318,.078,0x414c4e,5,2,1,85)
      s.panel(0,7.754,46.932,47.107,.091,slate)
      s.panel(0,7.754,51.084,51.27,.091,slate)
      s.panel(0,7.754,54.995,55.179,.091,slate)
      e.sign(e.w*.56,43.949,.318,2.824,.468,'Science   303S')
    }
  }
  roof(f,face,upper,0xaaaead)
  for(const side of walls(f,plant)){
    side.panel(0,side.w,upper-.058,72.514,0,0xc7c6be,22)
    side.panel(0,side.w,72.515,72.709,.022,silver)
    side.panel(side.w*.54,side.w-.618,69.441,71.551,.043,0x717779,25)
    if(!f.coarse){
      side.posts(.206,side.w-.211,upper,72.518,Math.max(2,Math.round(side.w/3.91)),.113,.092,zinc)
      for(let j=0;j<14;j++)side.panel(side.w*.54,side.w-.619,69.469+.146*j,69.54+.146*j,.134,zinc,25)
    }
  }
  roof(f,plant,72.694,0xa9afae)
  if(!f.far){
    duct(f,-91.149,-19.702,72.643,2.712,3.942,.912)
    duct(f,-74.586,-18.217,72.641,4.582,3.891,.87)
    f.box(-71.069,upper-.053,-26.948,8.448,4.675,5.87,0x9d9892,0xa7a5a1)
    f.box(-71.07,40.117,-26.939,8.522,28.031,5.881,basalt,zinc)
    f.box(-94.09,72.632,-20.87,18.453,.295,.431,0xa1a5a4)
  }
}

function extraction(f,v,double){
  const x=-88.251,y=55.294,t=double?84.619:82.669
  const half=double?1.481:.71
  if(f.far){
    f.box(x,y,v,2.746,t-y+.985,half*2,0x929996,zinc)
    return
  }
  for(let j=0;j<(double?3:2);j++)for(let i=0;i<4;i++){
    const a=x-.983+i*.668,z=v+(j-(double?1:.5))*.575
    const h=(i===1||i===2)&&double?t+1.427:t+.903
    if(!f.coarse)f.placed(a,z,0,()=>{
      const b=f.b,r=double&&i===1?.296:.199
      b.pipe([0,y,0],[0,h,0],r,silver,'metal',r,8)
      b.pipe([0,h,0],[0,h+.078,0],r*1.076,steel,'metal',r*1.076,8)
      b.pipe([0,h+.078,0],[0,h+.083,0],r*.83,slate,'paint',r*.83,8)
    })
    else f.box(a,y,z,.448,h-y,.448,steel,zinc)
  }
  for(const dir of [-1,1]){
    for(const sign of [-1,1])f.box(x+dir*1.469,y,v+sign*half,.11,t-y,.11,steel)
    if(!f.coarse)for(let j=0;j<6;j++){
      const z=v+dir*half,a=x+dir*1.468
      const h=t-(j+1)*(t-y)/6,p=t-j*(t-y)/6
      f.box(x,p,z,3.033,.084,.082,zinc)
      f.box(a,p,v,.096,.083,2*half,steel)
      const l=j%2?1:-1
      f.line([x-l*1.422,h,z],[x+l*1.422,p,z],.079,steel)
      if(f.close)f.line([a,h,v-half*l],[a,p,v+half*l],.067,steel)
    }
  }
}

function bridge(f){
  const a=[-90.882,-55.968],b=[-70.595,-51.119]
  const dx=b[0]-a[0],dz=b[1]-a[1],w=Math.hypot(dx,dz)
  const ox=-dz/w*1.321,oz=dx/w*1.321
  const ring=[[a[0]+ox,a[1]+oz],[b[0]+ox,b[1]+oz],[b[0]-ox,b[1]-oz],[a[0]-ox,a[1]-oz]]
  const y=60.018,t=63.589
  for(const e of walls(f,ring)){
    e.pane(0,e.w,y,t,0,0x963f32,Math.max(2,Math.round(e.w/2.183)),1,1,31)
    e.panel(0,e.w,y,t,.133,0x91271b,26)
    for(const h of [y+.185,t-.132])e.bar(0,h,e.w,h,.174,.377,0x962721,.183)
    if(!f.coarse)e.posts(0,e.w,y,t,Math.max(1,Math.round(e.w/2.186)),.205,.066,0xa43b2c)
  }
  roof(f,ring,y,0x713629,true)
  roof(f,ring,t,0x814c43)
}

function court(f){
  const shape=rectangle(-90.951,-67.991,-70.51,-31.538)
  for(const side of walls(f,shape)){
    side.panel(0,side.w,39.541,55.371,0,0x746b64,22)
    side.pane(.217,side.w-.22,45.802,54.812,.055,0x425151,Math.round(side.w/2.101),2,1,65)
    if(!f.coarse)side.posts(.217,side.w-.221,46.058,54.967,Math.round(side.w/4.074),.131,.142,steel)
  }
  roof(f,shape,55.363,0x8e8881)
  const greenhouse=rectangle(-79.237,-67.315,-71.273,-31.625)
  roof(f,greenhouse,56.214,0xbec7c7)
  for(const side of walls(f,greenhouse))side.panel(0,side.w,55.251,56.271,0,steel)
  if(!f.coarse){
    for(let j=0;j<17;j++){
      const a=-67.245+j*2.076,b=a+2.059
      f.line([-79.22,56.421,a],[-71.286,56.421,a],.111,silver)
      for(let c=0;c<3;c++){
        const x=-79.207+c*2.642
        const l=x+1.328,r=x+2.627
        f.face(0xb5c5c9,[x,56.347,b],[l,56.537,b],[l,56.537,a],[x,56.347,a],25)
        f.face(0xa9babe,[l,56.537,b],[r,56.347,b],[r,56.347,a],[l,56.537,a],25)
      }
    }
  }
  const stacks=[-62.49,-56.308,-50.171,-44.078,-38.097,-29.992]
  f.box(-85.432,38.913,-27.274,12.319,16.487,8.737,basalt,0x88827f)
  for(const v of stacks){
    extraction(f,v,v===stacks.at(-1))
    const ductShape=rectangle(-86.106,v-1.759,-79.738,v+1.834)
    for(const side of walls(f,ductShape)){
      side.panel(0,side.w,55.195,58.383,0,0x807e76,25)
      side.panel(.218,side.w-.22,57.097,58.016,.014,0x444743,25)
      if(!f.coarse)for(let i=0;i<6;i++)side.panel(.216,side.w-.218,57.11+i*.154,57.18+i*.154,.044,0x81817d,25)
    }
    roof(f,ductShape,58.389,0xa9a7a1)
  }
  bridge(f)
}
export function scienceSouth(f){
  glazedSlab(f)
  court(f)
}
