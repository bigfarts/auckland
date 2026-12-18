import {wood,trim,frameWhite,bead,shadow,half} from './university-house-plan.js'

const pale=0xe6e1d0,putty=0xdbd3bd
const glass=[0x415156,0x4b5352,0x435159,0x435355,0x4b5755,0x3a484c]
const number=(x,y)=>Math.abs(Math.round(157*x+439*y))%991
const clamp=(x,l,r)=>Math.max(l,Math.min(x,r))

export function arc(f,x,y,r,R,d,back,tint=trim,angle=half){
  const count=f.far?8:f.coarse?10:f.full?28:16
  const at=(j,r,z)=>{
    const a=half+angle*(2*j/count-1)
    return [x+r*Math.cos(a),y+r*Math.sin(a),z]
  }
  for(let i=0;i<count;i++){
    const j=i+1
    f.face(tint,at(i,R,d),at(i,r,d),at(j,r,d),at(j,R,d))
    if(f.far||back<=d)continue
    f.face(tint,at(i,R,d),at(j,R,d),at(j,R,back),at(i,R,back))
    f.face(tint,at(j,r,d),at(i,r,d),at(i,r,back),at(j,r,back))
  }
}

// A head and sill return continue around each opening, rather than a
// dark rectangular decal over the boarding. Cross rails and glazing
// bars stand proud of the glass, sharing a single interior behind them.
function glazing(f,x,low,w,high,d,arch,seed){
  const col=glass[seed%glass.length],r=x+w*.5,l=x-w*.5
  const spring=high-(arch?w*.5:0)
  const q=[[r,low,d],[l,low,d],[l,spring,d],[r,spring,d]]
  const id=2*(1+1024+seed)
  const height=high-low
  const shape=2*(1+Math.min(127,Math.round(w*24))+128*Math.min(95,Math.round(height*24)))
  const put=(...vertices)=>{
    const uv=vertices.flatMap(([u,y])=>[id+clamp((r-u)/w,0,1),shape+clamp((y-low)/height,0,1)])
    f.b.face('housePane',col,...vertices.map(p=>f.pos(...p)),null,uv)
  }
  if(f.far)f.glass(col,0,1,1,...q)
  else f.b.face('housePane',col,...q.map(p=>f.pos(...p)),[
    id,shape,id+1,shape,id+1,shape+(spring-low)/height,id,shape+(spring-low)/height])
  if(!arch)return
  const count=f.coarse?10:f.full?24:14
  const at=(t,d)=>[x+w*.5*Math.cos(t),spring+w*.5*Math.sin(t),d]
  for(let i=0;i<count;i++){
    const a=Math.PI*i/count,b=Math.PI*(i+1)/count
    const left=at(b,d),right=at(a,d)
    const tri=[[x,spring,d],left,right]
    if(f.far)f.face(col,...tri,null)
    else put(...tri)
    f.face(wood,at(a,d-.117),at(b,d-.117),[left[0],high+.007,d-.117],[right[0],high+.007,d-.117])
  }
}

function keystones(f,x,y,w,d){
  const count=f.coarse?3:7
  const side=w*.5+.339
  for(let i=0;i<count;i++){
    const k=i-.5*(count-1)
    const l=(2*k-1)/count,r=(2*k+1)/count
    const high=y+(Math.abs(k)<.5?.917:Math.abs(k)<2?.811:.619)
    const lip=d-.105-(Math.abs(k)<.5?.048:0)
    const p=[x+r*side,y,lip],q=[x+l*side,y,lip]
    const a=[x+l*(side+.263),high,lip],b=[x+r*(side+.263),high,lip]
    f.face(trim,p,q,a,b)
    f.face(trim,b,a,[a[0],high,d],[b[0],high,d])
    if(f.coarse)continue
    f.line(q,a,.019,shadow,.018)
    if(i===count-1)f.line(p,b,.016,shadow,.021)
  }
}

function hood(f,x,y,w,d,round){
  const l=x-w*.5-.221,r=x+w*.5+.221
  f.mould(l,r,y+.04,y+.224,d-.275,d+.012,trim)
  if(!f.coarse){
    f.mould(l+.036,r-.036,y+.202,y+.247,d-.318,d-.236,bead)
    for(const side of [-1,1]){
      const u=x+side*(w*.5+.083)
      f.mould(u-.061,u+.061,y-.453,y+.048,d-.187,d-.013,trim)
      f.mould(u-.074,u+.074,y-.498,y-.417,d-.217,d-.041,bead)
      f.line([u,y-.363,d-.106],[u,y+.018,d-.251],.091,trim)
    }
  }
  if(round){
    const chord=w*.5+.194,h=.383,R=(chord*chord+h*h)/(2*h),a=Math.asin(chord/R)
    const center=y+.213+h-R
    arc(f,x,center,R-.103,R+.035,d-.305,d-.023,trim,a)
    const steps=f.coarse?6:16
    const p=i=>[x+R*Math.cos(half+a*(i*2/steps-1)),center+R*Math.sin(half+a*(i*2/steps-1)),d-.043]
    for(let i=0;i<steps;i++)f.face(shadow,[x,y+.213,d-.043],p(i+1),p(i),null)
  }else{
    const top=[x,y+.613,d-.248],a=[l+.009,y+.246,d-.248],c=[r-.009,y+.246,d-.248]
    f.face(shadow,[c[0],c[1],d-.051],[a[0],a[1],d-.051],[x,top[1],d-.051],null)
    for(const p of [a,c])f.line(p,top,.121,trim,.275)
  }
}

export function sash(f,q,d){
  const {x,w,low,high,arch,kind,cols=2,rows=2}=q
  const a=x-w*.5,c=x+w*.5,h=high-low
  const spring=high-(arch?w*.5:0)
  const tint=kind==='side'?frameWhite:trim
  const width=kind==='side'?.071:arch?.149:.113
  const recess=f.far?.023:.117
  glazing(f,x,low,w,high,d+recess,arch,number(x,d+low))
  if(f.far)return
  // Reveals, including the stepped sash tracks.
  for(const s of [-1,1]){
    const u=x+s*(w+width)*.5
    f.mould(u-width*.5,u+width*.5,low-.097,spring+.018,d-.085,d+.127,tint)
    if(f.coarse)continue
    const v=x+s*(w-.056)*.5
    f.mould(v-.035,v+.035,low,spring,d+.003,d+.128,frameWhite)
    if(f.full){
      const beadX=x+s*(w*.5+width-.024)
      f.mould(beadX-.016,beadX+.016,low-.069,spring,d-.109,d-.061,bead)
    }
  }
  if(arch){
    arc(f,x,spring,w*.5-.039,w*.5+width,d-.093,d+.122,tint)
    if(!f.coarse)arc(f,x,spring,w*.5-.067,w*.5-.01,d-.119,d+.125,frameWhite)
  }else f.mould(a-width,c+width,high-.016,high+.078,d-.057,d+.126,tint)
  f.mould(a-width-.074,c+width+.074,low-.112,low+.018,d-.179,d+.152,tint,bead)
  if(kind==='ground')keystones(f,x,high+.071,w,d)
  if(kind==='round'||kind==='tri')hood(f,x,high+.071,w,d,kind==='round')
  if(f.coarse)return
  f.mould(a,c,low+.006,low+.062,d-.029,d+.133,frameWhite)
  if(!arch)f.mould(a,c,high-.061,high,d-.004,d+.148,frameWhite)
  const cross=(y,w)=>f.mould(a,c,y-w*.5,y+w*.5,d-.025,d+.112,frameWhite)
  for(let j=1;j<rows;j++)cross(low+h*j/rows,j*2===rows?.074:.026)
  if(arch)cross(spring,.044)
  for(let i=1;i<cols;i++){
    const t=a+w*i/cols
    const top=arch?Math.sqrt(Math.max(0,w*w*.25-(t-x)**2))+spring:high
    f.mould(t-.016,t+.016,low,top,d+.007,d+.104,frameWhite,frameWhite,false)
  }
}

// Divide the elevation only at the real aperture edges. The backing
// wall is absent behind every casement and arched window.
export function windows(f,l,r,y,h,d,openings,style=0,col=wood){
  const cuts=[...new Set([l,r,...openings.flatMap(q=>[q.x-q.w*.5,q.x+q.w*.5])])].sort((a,b)=>a-b)
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],c=cuts[i],mid=(a+c)*.5
    if(a<l-.001||c>r+.001)continue
    const band=openings.filter(q=>Math.abs(mid-q.x)<q.w*.5).sort((a,b)=>a.low-b.low)
    let bottom=y
    for(const q of band){
      f.surface(col,a,c,bottom,q.low,d,style)
      bottom=q.high
    }
    f.surface(col,a,c,bottom,h,d,style)
  }
  for(const q of openings)sash(f,q,d)
}

export function balustrade(f,l,r,base,h,d){
  f.mould(l,r,base,base+.085,d-.102,d+.154,trim)
  f.mould(l,r,base+h-.091,base+h,d-.127,d+.157,trim,bead)
  if(f.far)return
  const n=Math.max(1,Math.floor((r-l)/.231)),H=h-.174
  for(let j=0;j<n;j++){
    const x=l+(j+.5)*(r-l)/n
    const y=base+.085
    if(!f.full){
      f.face(pale,[x+.055,y,d],[x-.055,y,d],[x-.043,y+H,d],[x+.043,y+H,d])
      continue
    }
    const path=[[.078,0],[.078,.173],[.05,.259],[.066,.454],[.045,.593],[.031,.779],[.065,.876],[.068,1]]
    for(let i=1;i<path.length;i++){
      const [w,a]=path[i-1],[q,b]=path[i]
      f.face(i===2||i===4?putty:frameWhite,[x+w,y+a*H,d],[x-w,y+a*H,d],
        [x-q,y+b*H,d],[x+q,y+b*H,d])
    }
    f.line([x,y,d+.037],[x,y+H,d+.037],.051,putty,.064)
  }
}

export function urn(f,x,y,d){
  if(f.coarse){
    f.line([x,y,d],[x,y+.568,d],.198,bead)
    return
  }
  const path=[[0,.142],[.066,.168],[.128,.085],[.23,.092],[.33,.169],[.49,.137],[.53,.178],[.564,.162]]
  for(let i=1;i<path.length;i++){
    const [a,r]=path[i-1],[b,R]=path[i]
    f.b.pipe(f.pos(x,y+a,d),f.pos(x,y+b,d),r,frameWhite,'paint',R,f.full?12:7)
  }
}
