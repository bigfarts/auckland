// Connect a front gate to the foot of its house stairs. A footway or
// vehicle apron is never part of the stair run. Garden steps rise with
// the ground, and their landings extend to the exact porch footprint.
import {shade,rgb,V,TAU} from '../mesh.js'
import {clamp,hash,mix,nearSegment,noise} from './world.js'
import {vehicleAccess} from './streetscape-verge.js'
import {groundAt} from './streetscape-height.js'
import {nearCut} from './streetscape-retaining.js'
import {wallTone} from './streetscape-masonry.js'

const concrete=[0xb7b3a5,0xc4bfb3,0xbcb7ad,0xaaa59f]
const rail=[0x424443,0x555957,0x333f3b,0x363635]
const clearance=(p,x,z,r)=>nearSegment(x,z,p.ax,p.az,p.bx,p.bz)<(p.half+r)**2

// Adjacent brick corners and tread samples mostly share the same few
// terrain triangles. A worker job owns one short-lived vertex cache.
const profiles=new WeakMap()
function terrain(b){
  if(!profiles.has(b)){
    const cache=new Map()
    const profile=Object.create(b)
    profile.ground=(x,z)=>{
      if(!Number.isInteger(x)||!Number.isInteger(z))return b.ground(x,z)
      const k=x*1048576+z
      if(!cache.has(k))cache.set(k,b.ground(x,z))
      return cache.get(k)
    }
    profiles.set(b,profile)
  }
  return profiles.get(b)
}
export {terrain as gardenTerrain}

function margin(q,t){
  const profile=q.lot?.outline
  if(profile)for(let i=1;i<profile.length;i++){
    const [a,low]=profile[i-1],[c,high]=profile[i]
    if(t<a||t>c||c-a<.001)continue
    return mix(low,high,(t-a)/(c-a))
  }
  return q.rim
}

function approach(b,q,p){
  if(!p||p.joined&&!p.courtLink||p.observed||!p.drive&&!q.entry)return
  const ax=p.drive?p.ax:q.entry.x,az=p.drive?p.az:q.entry.z
  const {bx,bz,half}=p
  const dx=ax-bx,dz=az-bz,len=Math.hypot(dx,dz)
  if(len<1.04||len>27||!p.drive&&!clearance(p,ax,az,-.34))return
  const tx=dx/len,tz=dz/len
  const facing=q.nx*tx+q.nz*tz
  if(!p.courtLink&&facing<.682)return
  const d=(bx-q.x)*q.nx+(bz-q.z)*q.nz
  // At an interior turn the driveway edge replaces the road setback.
  const inside=p.courtLink??(margin(q,p.t)-d)/facing
  const start=p.courtLink??Math.max((q.path+.945-d)/facing,inside+.226,.341)
  const end=len-(p.drive?.352:.068)
  if(end-start<.733)return
  const X=(t,u=0)=>bx+t*tx+u*tz
  const Z=(t,u=0)=>bz+t*tz-u*tx
  const surface=terrain(b)
  const h=(t,u=0)=>groundAt(surface,X(t,u),Z(t,u))+.132
  const w=b.region
  const drives=[]
  const lateral=[]
  for(const r of w.segments((ax+bx)*.5,(az+bz)*.5,len*.5+half+2)){
    if(r.flags&6)continue
    if(vehicleAccess(r))drives.push(r)
    else if(r.k===11||r.k===12||r.k===13||r.k===14)lateral.push(r)
  }
  for(const r of q.allPaths||q.paths)if(r!==p&&!r.porch)(r.drive?drives:lateral).push(r)
  const clear=(t,u,r,all)=>{
    const x=X(t,u),z=Z(t,u)
    for(const p of drives)if(clearance(p,x,z,r))return false
    if(all)for(const p of lateral)if(clearance(p,x,z,r))return false
    return true
  }
  return {X,Z,h,tx,tz,start,end,span:end-start,half,inside,clear,court:p.courtLink!=null}
}

function layout(b,path){
  const {X,Z,span,h,start,end,clear,court}=path
  const a=h(start),c=h(end),rise=Math.abs(a-c)
  if(rise<.197||rise<span*.118||rise>span*.72||span<.816)return
  const up=c>a
  const ticks=Math.ceil(span/.209)
  const levels=[]
  let high=-Infinity
  for(let i=0;i<=ticks;i++){
    const d=span*i/ticks,t=up?start+d:end-d
    if(!clear(t,0,.694,false)||nearCut(b.region,X(t),Z(t),1.21))return
    const l=h(t,-.565),r=h(t,.565),m=h(t)
    const top=Math.max(l,r,m)
    if(Math.abs(l-r)>(court?.524:.352)||top<high-.168)return
    high=Math.max(top,high)
    levels.push({d,high,low:Math.min(l,r,m)})
  }
  const initial=levels[0].high,climb=high-initial
  const n=Math.min(Math.floor(span/.229),Math.round(climb/.161))
  if(n<2||climb/n>.223)return
  const hs=climb/n
  const runs=[]
  let last=0,prev=initial,k=1
  for(let i=1;i<=n;i++){
    // Find the horizontal distance at the next equal rise, sampling
    // both edges. Where the slope eases, the tread becomes a landing.
    const level=initial+i*hs
    while(k<ticks&&levels[k].high<level)k++
    const u=levels[k-1],v=levels[k]
    const fraction=clamp((level-u.high)/Math.max(.0001,v.high-u.high),0,1)
    const limit=span-(n-i)*.229
    // Across a court bank use regular treads with retaining cheeks
    // and leave excess length as a landing against the threshold.
    const d=i===n?span:court?Math.min(i*.233,limit):clamp(mix(u.d,v.d,fraction),last+.229,limit)
    const from=up?start+last:end-d,to=up?start+d:end-last
    const top=Math.max(level,h(from,-.557),h(from,.557),h(to,-.557),h(to,.557))+.018
    if(top-prev>.26||top-prev<.032)return
    let bottom=top-.183
    for(let j=Math.floor(last*ticks/span);j<=Math.min(ticks,Math.ceil(d*ticks/span));j++)
      bottom=Math.min(bottom,levels[j].low-.132)
    runs.push({from,to,top,bottom})
    prev=top
    last=d
  }
  if(!up)runs.reverse()
  return {runs,up,rise}
}

// Bend the top rail continuously into its end posts. Sharing normals
// around each bend removes the hairline gaps between separate cylinders.
export function handrail(b,x,profile,tint){
  const g=b.batch('metal'),col=rgb(tint)
  const n=8,radius=.021,position=V(),normal=V()
  let previous=-1
  function ring(y,z,dy,dz){
    const len=Math.hypot(dy,dz)
    if(len<1e-5)return
    const first=g.p.length/3
    for(let k=0;k<n;k++){
      const t=k*TAU/n,m=Math.sin(t)/len
      normal.set(Math.cos(t),m*dz,-m*dy)
      position.set(x,y,z).addScaledVector(normal,radius)
      b.vert(g,position,normal,col,0,0)
      if(previous<0)continue
      const next=(k+1)%n
      g.i.push(previous+k,previous+next,first+k,first+k,previous+next,first+next)
    }
    previous=first
  }
  const first=profile[0],last=profile.at(-1)
  ring(first.y+.083,first.t,1,0)
  for(let i=0;i<profile.length;i++){
    const p=profile[i],a=profile[i-1],c=profile[i+1],y=p.y+.89
    if(a&&c){
      ring(y,p.t,c.y-a.y,c.t-a.t)
      continue
    }
    const left=a?Math.hypot(p.y-a.y,p.t-a.t):1
    const right=c?Math.hypot(c.y-p.y,c.t-p.t):1
    const dy=a?(p.y-a.y)/left:1,dz=a?(p.t-a.t)/left:0
    const hy=c?(c.y-p.y)/right:-1,hz=c?(c.t-p.t)/right:0
    for(let k=0;k<=5;k++){
      const s=k/5,r=1-s
      ring(y+.083*(hy*s*s-dy*r*r),p.t+.083*(hz*s*s-dz*r*r),dy*r+hy*s,dz*r+hz*s)
    }
  }
  ring(last.y+.083,last.t,-1,0)
}

function stairs(b,path,flight,key){
  const {runs,rise,up}=flight
  const {X,Z,tx,tz,start,end}=path
  const tone=shade(concrete[key%concrete.length],1.289+noise(key,92)*.178)
  const trim=rail[(key>>>6)%rail.length]
  const steps=[]
  for(const {from,to,top,bottom} of runs){
    const length=to-from,y=top-bottom,mid=(from+to)*.5
    const end=up?from:to
    const shadeKey=noise(key,mid,193)
    b.box(0,top-y*.5-.01,mid,1.119,y-.02,length+.003,shade(tone,.746),'aggregate',.633)
    b.box(0,top-.027,mid+(up?-.007:.007),1.143,.054,length+.022,
      shade(tone,.897+.111*shadeKey),'aggregate',.779)
    b.box(0,top-.012,end+(up?-.019:.019),1.146,.023,.007,shade(tone,1.106),'aggregate')
    steps.push(to-start,top)
  }
  const highRail=rise>.721
  for(const side of [-1,1]){
    const x=.623*side
    const profile=[]
    let prev
    for(let i=0;i<=runs.length;i++){
      const t=i===runs.length?end:runs[i].from
      const a=up?runs[i-1]?.top:runs[i]?.top
      const c=up?runs[i]?.top:runs[i-1]?.top
      const y=c??a
      if(i){
        const {from,to,top,bottom}=runs[i-1]
        b.box(x,(bottom+top)*.5,(from+to)*.5,.124,top-bottom+.016,to-from+.008,
          shade(tone,.851),'aggregate',.551)
        b.line(x,prev.y+.044,prev.t,x,y+.044,t,.141,.129,tone,'aggregate')
      }
      if(highRail){
        profile.push({y,t})
        if(!prev||i===runs.length||i%4===0&&i<runs.length-1){
          if(prev&&i<runs.length)b.pipe([x,y+.061,t],[x,y+.89,t],.021,trim,'metal',.021,8)
          b.pipe([x,y+.101,t],[x,y+.133,t],.039,shade(trim,.75),'metal',.039,8)
        }
      }
      prev={y,t}
    }
    if(highRail){
      handrail(b,x,profile,trim)
      b.hit(x,(start+end)*.5,.056,end-start)
    }
  }
  ;(b.gardenSteps??=[]).push({x:X(start),z:Z(start),tx,tz,half:.573,steps})
}

// A fired-clay soldier border or low cast nib. Keep a recessed bed
// visible through the joints. Sample both sides instead of projecting
// the top of a long straight run horizontally through a sloping garden.
function border(b,q,path,side,brick,key){
  const {X,Z,h,span,start,half,clear}=path
  const width=brick?.108:.093
  const x=side*(half+width*.5-.013)
  for(let i=0,n=Math.ceil(span/.91);i<=n;i++){
    const t=start+span*i/n,u=X(t,x),v=Z(t,x)
    if(!clear(t,x,.158,true)||nearCut(b.region,u,v,.37)||
        b.region.blocked(u,v,.087,m=>m!==q.m))return
    if(q.lot){
      const s=(u-q.x)*q.tx+(v-q.z)*q.tz
      if(s<q.lot.left+.143||s>q.lot.right-.143)return
    }
  }
  const tone=shade(brick?wallTone(key,'brick'):concrete[key%concrete.length],brick?1.364:1.196)
  const l=x-width*.5,r=x+width*.5
  const n=Math.max(1,Math.round(span/(brick?.239:.969)))
  const gap=brick?.008:.004
  const step=span/n,up=brick?.037:.053
  let y=h(start,x)
  for(let i=0;i<n;i++){
    const u=start+i*step,w=u+step
    const next=h(w,x)
    const low=y+up,high=next+up
    const eye=brick?noise(i,side,key):.5
    const col=shade(tone,.773+eye*.421)
    const lift=(eye-.5)*.008
    const a=u+gap*.5,c=w-gap*.5
    const m=low+lift,v=high+lift
    const t=1/1.172
    b.face('aggregate',col,[l,m,a],[l,v,c],[r,v,c],[r,m,a],
      [a*t,0,c*t,0,c*t,.107,a*t,.107],[.971,.963,1,1])
    b.face('aggregate',col,[l,y-.062,a],[l,next-.062,c],[l,v,c],[l,m,a],
      [a*t,0,c*t,0,c*t,.102,a*t,.102],[.469,.469,.861,.843])
    b.face('aggregate',col,[r,next-.062,c],[r,y-.062,a],[r,m,a],[r,v,c],
      [c*t,0,a*t,0,a*t,.102,c*t,.102],[.469,.469,.861,.843])
    if(i>0)b.face('aggregate',brick?0x938473:0x7b7870,
      [l,low-.009,u-gap],[l,low-.009,u+gap],[r,low-.009,u+gap],[r,low-.009,u-gap])
    if(i===0)b.face('aggregate',col,[l,m,a],[r,m,a],[r,y-.06,a],[l,y-.06,a])
    if(i===n-1)b.face('aggregate',col,[r,v,c],[l,v,c],[l,next-.06,c],[r,next-.06,c])
    y=next
  }
}

function sides(b,q,p,path,brick,key){
  for(const s of [-1,1]){
    if(p.drive&&p.side&&q.lot&&s===1&&key%5<2)continue
    border(b,q,path,s,brick,key)
  }
}
export function gardenPath(b,q){
  if(b.level||q.unit?.steps?.court||!q.foot||q.foot.joined&&!q.foot.courtLink||q.observed)return
  const key=hash(q.m.x,q.m.z,q.m.id)
  const old=q.f.period==='villa'||q.f.period==='bungalow'
  const roll=noise(q.x,q.z,183)
  const path=approach(b,q,q.foot)
  if(path){
    const flight=layout(b,path)
    const brick=roll<(old?.56:q.f.period==='brick'?.437:.173)
    b.at(q.foot.bx,0,q.foot.bz,Math.atan2(path.tx,path.tz),()=>{
      if(flight)stairs(b,path,flight,key)
      else if(q.foot.entranceWalk==null&&q.foot.lawnStart==null&&(brick||roll<.396))sides(b,q,q.foot,path,brick,key)
    })
  }
  if(q.drive&&roll<.234&&q.drive.side&&old){
    const road=approach(b,q,q.drive)
    if(road&&road.span<16.29)b.at(q.drive.bx,0,q.drive.bz,Math.atan2(road.tx,road.tz),
      ()=>sides(b,q,q.drive,road,true,key))
  }
}
