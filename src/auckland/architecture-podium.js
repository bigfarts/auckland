import {stepTone} from './architecture-colour.js'
import {nativeRoofs} from './architecture-native.js'
import {hash,noise,within} from './world.js'
import {frame} from './architecture-frame.js'
import {terrace,openDeck} from './architecture-terraces.js'
import {roof,eaveDrop} from './roofs.js'
import {foldedRoof} from './architecture-folds.js'
import {wingRoof} from './architecture-lower-wings.js'

// Open parking levels have a flat concrete or asphalt wearing course.
// Raised vans in the height raster can otherwise turn the slab into a
// pitched roof. Keep the original top of the slab and its surveyed holes.
export function hallRoof(b,m,ring,holes,lines,wall,peak,style,colour,h=0,source=ring){
  const plan=terrace(m)
  const exposed=openDeck(plan,h,ring)
  if(!exposed&&!h&&!holes.length&&style&&(m.r[6]===6||m.r[6]===4)){
    const sampled=foldedRoof(b,m,ring,lines,wall,peak,colour)
    if(sampled)return sampled
  }
  if(!exposed&&m.r?.[10]?.length)colour=stepTone(m.r,h,colour)
  if(h&&wingRoof(b,m,ring,h,wall,colour))return
  const old=b.mode
  const native=!h&&b.level<3?nativeRoofs[m.id]:null
  if(b.level===3&&exposed)b.mode=18
  const skin=exposed?
    roof(b,ring,holes,lines,wall,wall,0,plan.colour,false,'archDeck'):
    roof(b,ring,holes,lines,wall,peak,style,colour,b.level<2,native?.[0]<0?'panTiles':'roof',h?null:m.r[12],source,
      !h&&Array.isArray(m.r[9])?eaveDrop(m.r):0,native)
  if(b.level===3)b.mode=old
  return skin
}

function rail(b,lines,y){
  // A solid upstand with a galvanised top rail keeps the edge open above
  // the parked vehicles, including short curved sections of the ramp.
  for(const e of lines){
    if(e.w<.063||b.level===3&&e.w<4.37)continue
    const a=[e.x,y-.07,e.z],c=[e.u,y-.07,e.v]
    const pt=(t,h,d)=>[e.x+(e.u-e.x)*t-d*e.nx,y+h,e.z+(e.v-e.z)*t-d*e.nz]
    const pa=pt(0,.723,0),pc=pt(1,.723,0)
    b.face('paint',0x999a94,a,c,pc,pa,null,[.516,.516,.952,.952])
    if(b.level===3)continue
    const al=pt(0,.723,.179),cl=pt(1,.723,.179)
    b.face('paint',0x8b8d8d,pt(1,0,.179),pt(0,0,.179),al,cl,null,[.32,.32,.871,.871])
    b.face('paint',0xb3b5b1,pa,pc,cl,al)
    if(e.w<1.04||b.level===2)continue
    const a1=pt(0,1.114,.095),c1=pt(1,1.114,.095)
    b.line(...a1,...c1,.071,.071,0x788184)
    const n=Math.round(e.w/2.21)
    for(let k=0;k<n;k++){
      const t=(k+.5)/n
      b.line(...pt(t,.701,.095),...pt(t,1.139,.095),.055,.055,0x687074)
    }
  }
}

function surface(b,m,ring,holes,layers,low,wall,plan){
  const theta=plan.theta,c=Math.cos(theta),s=Math.sin(theta)
  const point=(u,v)=>[m.x+u*c-v*s,m.z+u*s+v*c]
  // A deck can meet rising terrain directly. North-west Glenfield has
  // a grade-following approach, up to 2.4 m above the eastern slab.
  const height=(u,v,y)=>{
    if(!plan.grade||y!==wall)return y
    const [l,a,r,d]=plan.grade
    if(u<l||u>r||v<a||v>d)return y
    return Math.max(y+.041,b.ground(...point(u,v))+.193)
  }
  const outer=ring.flat()
  const paths=holes.map(r=>r.flat())
  const parts=layers.map(p=>[p.path,p.h,openDeck(plan,p.h,p.ring)])
  const cores=[...plan.cores||[],...plan.closed||[]]
  const support=(u,v)=>{
    const [x,z]=point(u,v)
    const enclosed=within(outer,x,z)
    if(!enclosed&&!plan.overrun||paths.some(path=>within(path,x,z)))return
    let h=0,open=true
    for(const [path,rise,exposed] of parts){
      if(rise>h&&within(path,x,z)){h=rise;open=exposed}
    }
    if(!open||!enclosed&&!h)return
    for(const [a,d,w,l] of cores){
      if(Math.abs(u-a)<w*.5+.163&&Math.abs(v-d)<l*.5+.163)return
    }
    return h?low+h:wall
  }
  function test(u,v,w,d){
    const y=support(u,v)
    if(y==null)return
    for(const a of [-w,w])for(const t of [-d,d])if(support(u+a,v+t)!==y)return
    if(support(u+w,v)!==y||support(u-w,v)!==y||support(u,v+d)!==y||support(u,v-d)!==y)return
    return y
  }
  if(plan.grade){
    const [l,a,r,d]=plan.grade
    const at=(u,v)=>{
      const [x,z]=point(u,v)
      return [x,height(u,v,wall),z]
    }
    const step=1.25
    const s=step*.5
    for(let v=a;v<=d-step;v+=step)for(let u=l;u<=r-step;u+=step){
      if(test(u+s,v+s,s,s)!==wall)continue
      const slab=[at(u,v+step),at(u+step,v+step),at(u+step,v),at(u,v)]
      if(slab.every(p=>p[1]<wall+.046))continue
      b.face('archDeck',plan.colour,...slab,slab.flatMap(([x,y,z])=>[(x-m.x)/3.12,(z-m.z)/3.12]))
    }
  }
  return {point,support,test,height}
}

function headhouse(f,x,z,w,d,h){
  const vent=w<17&&d<17&&h>2.65
  f.box(x,-.026,z,w,h,d,0x828384,0xa2a299)
  if(f.far)return
  f.box(x,h-.017,z,w+.184,.138,d+.173,0x606668,0x9c9e9c)
  if(vent){
    const v=z+d*.5+.026
    f.box(x,.033,v,1.126,2.34,.102,0xa4a79f)
    f.box(x,.035,v+.048,.97,2.25,.083,0x414e52)
    f.box(x,.183,v+.097,.79,1.91,.052,0x546670)
    f.box(x+.29,1.16,v+.126,.047,.419,.093,0xc5c5be)
    for(let j=0;j<4;j++)f.box(x,2.431+.107*j,v,w*.64,.061,.088,0x384044)
  }else if(Math.min(w,d)>10){
    const n=Math.round(w/3.64)
    for(let k=1;k<n;k++){
      const u=x+w*(k/n-.5)
      f.strip([u,h+.131,z-d*.5],[u,h+.131,z+d*.5],.063,0x737777,[0,1,0])
    }
  }
}

const vehicle=[0,3,2,4,0,2,4,5,2,1,0,1,6,3,1,0]
function bays(b,m,yard,surface,vertical,cross,left,right,chance){
  const count=Math.max(1,Math.round((right-left)/2.582))
  const pitch=(right-left)/count
  const row=(u,v)=>vertical?[v,u]:[u,v]
  const stripe=0xd5d3c7
  const f=frame(b,[m.x,m.z,yard.theta],0)
  const grade=surface.height
  const steel=0x696d6c
  const pole=(a,d,y,dir)=>{
    const t=Math.sin(yard.theta),c=Math.cos(yard.theta)
    const [x,z]=surface.point(a,d)
    const top=y+4.724
    f.box(a,y+.023,d,.319,.841,.319,0xe1a230)
    f.line([a,y+.8,d],[a,top,d],.101,steel)
    const [da,dd]=row(0,dir)
    const u=a+.499*da,v=d+.499*dd
    f.box(u,top-.058,v,.741*Math.abs(da)+.264,.144,.741*Math.abs(dd)+.264,0x6a7070)
    const X=x+(da*c-dd*t)*.596,Z=z+(da*t+dd*c)*.596
    const yaw=Math.atan2(da*c-dd*t,da*t+dd*c)
    b.at(X,top-.082,Z,yaw,()=>b.box(0,0,0,.221,.029,.653,0xe1e4d9,'archLantern'))
    b.canopyLights??=[]
    b.canopyLights.push([X,Z,top-.107,4.617,yaw,.88])
  }
  const heading=(vertical?Math.PI*.5:0)-yard.theta
  const reverse=hash(cross,m.x,m.id)&1
  const dir=reverse?-1:1
  let last
  for(let k=0;k<count;k++){
    const centre=left+(k+.5)*pitch
    const [u,v]=row(centre,cross)
    const y=surface.test(u,v,...row(pitch*.487,2.594))
    if(y==null){last=null;continue}
    const seed=hash(u,v,m.id)
    const tick=(at,length,z,span,col,up=.061)=>{
      const [x,q]=row(at-length*.5,z)
      const [a,r]=row(at+length*.5,z)
      f.strip([x,grade(x,q,y)+up,q],[a,grade(a,r,y)+up,r],span,col,[0,1,0])
    }
    const edge=(at)=>{
      const [x,q]=row(at,cross-2.442)
      const [a,r]=row(at,cross+2.442)
      f.strip([x,grade(x,q,y)+.069,q],[a,grade(a,r,y)+.069,r],.084,stripe,[0,1,0])
    }
    if(last!==y)edge(centre-pitch*.5)
    edge(centre+pitch*.5)
    last=y
    tick(centre,pitch,cross-2.442*dir,.082,stripe)
    if(seed%5===2)tick(centre,.348,cross+2.442*dir,.111,0xbeac65)
    if(count>=10&&k===2&&hash(cross,m.id,left)%5===0){
      const [a,d]=row(centre-pitch*.5,cross-2.11*dir)
      pole(a,d,grade(a,d,y),dir)
    }
    if(noise(seed,120,58)>=chance)continue
    const offset=(noise(seed,31,271)-.5)*.199
    const depth=(noise(seed,41,92)-.5)*.286
    const [a,d]=row(centre+offset,cross+depth)
    const [x,z]=surface.point(a,d)
    const kCar=vehicle[seed%vehicle.length]
    const sign=noise(seed,420,115)<.215?-dir:dir
    const yaw=heading+(sign>0?0:Math.PI)+(noise(seed,341,389)-.5)*.051
    const h=(du,dv)=>grade(...row(centre+offset+du*sign,cross+depth+dv*sign),y)
    const roll=vertical?-1:1
    const rear=h(0,-1.39),front=h(0,1.39),l=h(-.85*roll,0),r=h(.85*roll,0)
    const base=(rear+front+l+r)*.25
    b.cars.push([seed,kCar,x,base+.015,z,yaw,Math.atan((front-rear)/2.78),(r-l)/1.7])
  }
}

// The outer building, its inset roofs and all rows use the same sheet
// owner. No vehicles are projected through a stair tower, upper storey,
// atrium or unconnected section of the deck.
export function podium(b,m,lines,ring,holes,layers,low,wall){
  const plan=terrace(m)
  if(!plan)return
  if(!plan.partial)rail(b,lines,wall)
  for(const layer of layers){
    if(openDeck(plan,layer.h,layer.ring))rail(b,layer.rails??layer.walls,low+layer.h)
  }
  if(plan.cores){
    const f=frame(b,[m.x,m.z,plan.theta],wall)
    for(const row of plan.cores)headhouse(f,...row)
  }
  if(b.level===3)return
  const surf=surface(b,m,ring,holes,layers,low,wall,plan)
  for(const vertical of [false,true]){
    const runs=vertical?plan.v:plan.u
    for(const [lanes,left,right,chance] of runs){
      for(const cross of lanes)bays(b,m,plan,surf,vertical,cross,left,right,chance)
    }
  }
}
