import {frame} from './architecture-frame.js'
import {loaderSite} from './architecture-loader-plan.js'
import {annexSite,monoTop} from './architecture-annex-plan.js'
import {stationStrip} from './night-lamps-strips.js'
import {frontage,thresholds} from './architecture-eastport-trim.js'
import {aisle,gap,back,join,side,north,south,lower,upper,crest,gable,eastportHost} from './architecture-eastport-plan.js'

const steel=0x8d9798,pale=0xc0c2bc,dark=0x5e686b,wall=0xccc8bb,cap=0xdcdcd5
const sill=2.42,head=8.54,left=-66.76
const at=(x,z,h)=>[x,typeof h==='number'?h:h(x,z),z]
const band=z=>[[left,z(left)],[side(z(-43)),z(side(z(-43)))]]
const face=(f,a,b,lo,hi,tone=wall,mode=25)=>
  f.face(tone,at(...a,lo),at(...b,lo),at(...b,hi),at(...a,hi),mode)
const span=(f,a,b,h,tone,mode=27)=>
  f.face(tone,at(...b[0],h),at(...b[1],h),at(...a[1],h),at(...a[0],h),mode)

function canopy(f,near,end,roof,tone,skipLip=false){
  const under=(x,z)=>roof(x,z)-.132
  span(f,near,end,roof,tone)
  f.face(steel,at(...near[0],under),at(...near[1],under),at(...end[1],under),at(...end[0],under),25)
  for(const [a,b] of [[near[1],near[0]],[near[0],end[0]],[end[0],end[1]],[end[1],near[1]]])
    if(!skipLip||a!==near[1])face(f,a,b,under,roof,steel)
}

function mouth(f,line,direction,top){
  const right=side(line(-43))
  const run=(l,r,a,b,col)=>{
    const p=[l,line(l)],q=[r,line(r)]
    if(direction>0)face(f,p,q,a,b,col)
    else face(f,q,p,a,b,col)
  }
  run(left,right,head,top,pale)
  let lo=left
  for(let j=0;j<3;j++){
    const x=aisle(j,line(aisle(j,-33)))
    run(lo,x-gap,sill,head,wall)
    lo=x+gap
    if(f.far)continue
    const z=line(x)+.042*direction
    f.box(x,head,z,4.34,.328,.24,steel,pale,true)
    if(f.coarse)continue
    for(const u of [x-gap-.046,x+gap+.046]){
      f.box(u,2.96,line(u)+.041*direction,.097,5.67,.145,steel)
      for(let i=0;i<5;i++)
        f.box(u,3.43+i*.237,line(u)+.119*direction,.098,.212,.042,i%2?dark:0xc89935)
    }
  }
  run(lo,right,sill,head,wall)
}

// The join has a slight taper. Both shed meshes terminate at identical
// coordinates, with a continuous soffit and no transverse end wall.
function gallery(b,f,a,d,stations){
  for(let j=0;j<3;j++){
    const edge=(line,offset)=>{
      let x=aisle(j,-33)+offset
      x=aisle(j,line(x))+offset
      return [x,line(x)]
    }
    const l=edge(a,-gap),r=edge(a,gap),s=edge(d,-gap),t=edge(d,gap)
    const base=f.coarse?sill:3.91
    face(f,s,l,base,head,pale,22)
    face(f,r,t,base,head,pale,22)
    f.face(0x8e9591,at(...l,head),at(...r,head),at(...t,head),at(...s,head),25)
    if(f.far)continue
    // Close the plenum inside the end walls. Run the backing over
    // both seats to avoid daylight leaks at grazing view angles.
    const seat=(p,u,v)=>[p[0]+u,head+.849,p[1]+v]
    const start=a===back?.51:0
    f.face(steel,seat(l,-.388,start),seat(r,.388,start),seat(t,.388,0),seat(s,-.388,0),25)
    for(const z of stations){
      const x=aisle(j,z)
      f.box(x,8.43,z,1.94,.118,.263,steel)
      if(b.level<2)b.at(loaderSite.axis[0],0,loaderSite.axis[1],-loaderSite.axis[2],()=>{
        stationStrip(b,x,8.421,z,1.81,.026,.194,0xf0ede4,3.3,true)
      })
      if(f.coarse)continue
      f.box(x,8.34,z+.52,gap*2,.201,.137,dark,pale,true)
      for(const u of [x-gap+.044,x+gap-.044])f.box(u,3.15,z+.52,.093,5.23,.14,steel)
    }
    if(f.coarse)continue
    for(const [p,q] of [[s,l],[r,t]]){
      face(f,p,q,sill,3.91,0x757e7d,22)
      f.line(at(...p,3.89),at(...q,3.89),.071,0xcc9e42)
      f.line(at(...p,7.67),at(...q,7.67),.104,dark)
      f.line(at(...p,8.47),at(...q,8.47),.155,steel)
    }
  }
}

export function exitWing(b,f,p){
  const end=()=>-16.86,edge=()=>-15.62
  canopy(f,join,band(edge),monoTop,p.tone)
  const under=(x,z)=>monoTop(x,z)-.132
  face(f,p.trace[0],p.trace[3],sill,under)
  face(f,p.trace[2],p.trace[1],sill,under)
  mouth(f,end,1,under)
  thresholds(b,f,end,1)
  gallery(b,f,south,end,[-19.81])
  f.box(-54.8,9.81,-15.63,24,.19,.19,dark,steel,true)
  if(f.far)return
  for(const x of [-66.48,-43.32]){
    f.line([x,3.1,-16.77],[x,9.65,-16.77],.115,pale)
    f.line([x,9.65,-16.77],[x,9.91,-15.64],.111,pale)
  }
}

// Eight upper housings. The NE one was previously represented as a
// cabinet down on the shoulder, beneath the main roof.
const housings=[[-64.01,-39.36],[-58.44,-39.43],[-53,-39.45],[-46.81,-39.54],
  [-63.86,-26.37],[-58.33,-26.4],[-52.91,-26.45],[-45.72,-26.61]]
function equipment(f){
  for(const [x,z] of housings){
    f.box(x,24.68,z,1.72,1.23,1.69,steel,pale)
    f.box(x,25.91,z,1.87,.18,1.85,pale,cap)
  }
  for(const [x,z] of [[-64.78,-45.78],[-59.39,-45.81],[-53.88,-45.93]]){
    f.box(x,12.013,z,1.106,.727,1.071,pale,cap)
  }
  if(f.far)return
  for(const [x,z] of housings)f.box(x,25.21,z,1.807,.548,1.726,dark)
  for(const z of [-38.79,-27.09])f.line([-64.9,gable(-64.9,z),z],[-45.1,gable(-45.1,z),z],.069,steel,.44)
  for(const z of [-38.78,-33.24])f.line([-51.54,gable(-51.54,z),z],[-51.54,gable(-51.54,z+5.81),z+5.81],.069,steel,.46)
}

// The three barrier nodes sit on the lane centrelines. Model each
// arm raised beside its opening and preserve the full approach width.
function barriers(b,f){
  const sheet=b.region?.at(...loaderSite.point(-58,-51))
  for(const [u,v,x,z] of [[10690,10750,-61.08,-51.35],[10737,10763,-55.96,-51.74],[10787,10782,-50.84,-51.67]]){
    if(!sheet?.p?.some(([k,i,j,h,n])=>k===21&&i===u&&j===v&&!h&&!n))continue
    const base=b.ground(...loaderSite.point(x,z))+.12
    f.box(x,base-.16,z,.462,.25,.71,0x989890)
    f.box(x,base+.08,z,.309,1.13,.463,0xc98536)
    f.box(x,base+1.21,z,.321,.061,.487,dark)
    f.box(x-.206,base+.99,z,.084,3.71,.077,cap)
    if(!f.coarse)for(let j=0;j<5;j++){
      f.box(x-.206,base+1.29+j*.691,z,.087,.28,.081,0xae392c)
    }
    const [a,h,theta]=loaderSite.axis
    b.at(a,0,h,-theta,()=>b.hit(x,z,.462,.71))
  }
}

// Each pair of tall bins serves a loading lane. The concentric feeds
// are shown stowed, with the machinery above the enclosed ceiling.
function spouts(b){
  const [x,z,a]=loaderSite.axis
  b.at(x,0,z,-a,()=>{
    for(let k=0;k<3;k++){
      const t=-33.08,u=aisle(k,t)
      const pipe=(h,H,r,R,col)=>b.pipe([u,h,t],[u,H,t],r,col,'metal',R,b.level?7:14)
      pipe(8.33,8.55,.39,.561,steel)
      pipe(7.97,8.33,.256,.331,dark)
      pipe(7.91,7.98,.282,.282,steel)
      if(b.level)continue
      pipe(7.905,7.921,.211,.211,0x262b2d)
      pipe(7.873,7.938,.137,.137,pale)
      pipe(7.858,7.889,.107,.107,0x292b2d)
      for(let j=0;j<4;j++){
        const h=8.035+.078*j,r=.296+.013*j
        pipe(h,h+.044,r,r,0x757b7a)
      }
    }
  })
}

export function eastport(b,r){
  if(!eastportHost(r))return false
  const f=frame(b,annexSite.axis,0)
  if(b.level===1)f.coarse=true
  const recess=x=>back(x)+.462,rim=x=>back(x)-2.173
  const entry=band(recess),near=band(north),ridge=band(crest),lip=band(rim)
  canopy(f,lip,entry,lower,cap,true)
  frontage(f,rim,recess)
  face(f,entry[1],entry[0],lower,upper,0xb4b6b2,18)
  span(f,entry,near,upper,cap)
  span(f,near,ridge,gable,0xd9d6ce)
  span(f,ridge,join,gable,0xd9d6ce)
  mouth(f,back,-1,(x,z)=>lower(x,z)-.132)
  thresholds(b,f,back,-1)
  gallery(b,f,back,south,[-44.95,-37.15,-29.28])
  if(b.level<2)spouts(b)
  for(const [a,d] of [[entry[0],near[0]],[near[1],entry[1]]])face(f,a,d,sill,upper)
  const doors=band(back)
  face(f,doors[0],entry[0],sill,lower)
  face(f,entry[1],doors[1],sill,lower)
  for(const [a,d] of [[near[0],ridge[0]],[ridge[0],join[0]],
    [join[1],ridge[1]],[ridge[1],near[1]]])face(f,a,d,sill,gable)
  face(f,near[1],near[0],upper,gable)
  face(f,join[0],join[1],monoTop,gable)
  // Raised side walls and the parapet along the north shoulder.
  for(const [u,v] of [[entry[1],entry[0]],[near[1],near[0]],[join[0],join[1]]]){
    const h=u===entry[1]?12.99:25.62
    face(f,u,v,u===entry[1]?upper:gable,h,pale)
    f.line(at(...u,h),at(...v,h),.116,cap)
  }
  for(const k of [0,1]){
    const u=near[k],v=join[k]
    f.line(at(...u,25.58),at(...v,25.58),.142,pale)
    if(k)face(f,v,u,24.68,25.61)
    else face(f,u,v,24.68,25.61)
  }
  equipment(f)
  for(const x of [-63.3,-59.91,-56.52,-53.13,-49.74,-46.35]){
    f.box(x,10.51,south(x)+.427,.189,14.87,.91,wall,pale)
  }
  if(f.far)return true
  barriers(b,f)
  for(const x of [-66.61,-43.36]){
    f.line([x,3.07,back(x)-.06],[x,12.78,back(x)-.06],.147,steel)
    f.line([x,12.78,back(x)-.06],[x,12.78,north(x)],.181,pale)
  }
  for(const v of [north,south])for(let k=0;k<=12;k++){
    const x=-66.51+1.936*k,z=v(x)+(v===north?-.016:.016)
    f.line([x,v===north?12.39:10.55,z],[x,25.61,z],.046,0xb2b6b0)
  }
  if(!f.coarse)for(const x of [-66.76,-43.11]){
    for(let z=-47.26;z< -25;z+=2.02){
      const u=x===left?left-.016:side(z)+.016
      f.line([u,3.15,z],[u,z< -41.9?12:25.56,z],.047,0xb4b3aa)
    }
  }
  return true
}
