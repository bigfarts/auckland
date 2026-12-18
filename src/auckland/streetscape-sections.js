// The survey often maps only the middle of a much longer sidewalk.
// Preserve the road and the original sidewalk. Shorten the inferred
// verge there, and use the same joining segments for the ground atlas,
// clearances, walking starts, and distant pages.
import {registerHighWalks,highWalk} from './terrain-service-ridges.js'
import source from './streetscape-section-data.js'
import {sectionKey} from './streetscape-section-key.js'

const data=atob(source)
let at=0
function read(){
  let n=0,k=1,v
  do{
    v=data.charCodeAt(at++)
    n+=(v&127)*k
    k*=128
  }while(v>=128)
  return n
}
const plans=new Map(),made=[new WeakMap(),new WeakMap()]
let id=0
while(at<data.length){
  id+=read()
  const n=read(),key=(id&1?-1:1)*Math.floor(id/2)
  plans.set(key,{lo:at,hi:at+n})
  at+=n
}
registerHighWalks(plans)
function end(){
  const t=read()*.1
  const dx=(data.charCodeAt(at++)-128)*.1,dz=(data.charCodeAt(at++)-128)*.1
  return {t,dx,dz}
}
function decode(plan){
  if(plan.rows)return plan.rows
  at=plan.lo
  const rows=new Map()
  while(at<plan.hi){
    const count=read(),base=at
    at+=count*3
    const left=end(),right=end()
    for(let i=0;i<count;i++){
      const j=base+i*3
      const code=data.charCodeAt(j)+data.charCodeAt(j+1)*256+data.charCodeAt(j+2)*65536
      const row=rows.get(code)||[]
      row.push({a:i?null:left,b:i+1===count?right:null})
      rows.set(code,row)
    }
  }
  plan.rows=rows
  return rows
}

// Follow the same offset bisector as a continuous tagged sidewalk.
// Distances of the first and last joins use the endpoint nearest that
// end of the retained piece, measured along the original road section.
function match(plan,p,x,z,d){
  const cache=made[+(d>0)]
  if(cache.has(p))return cache.get(p)
  const rows=decode(plan),result=new Map()
  const node=i=>{
    const a=Math.max(i-2,0),b=Math.min(i+2,p.length-2)
    const tx=p[b]-p[a],tz=p[b+1]-p[a+1]
    const f=d/Math.max(.001,Math.hypot(tx,tz))
    const u=x+p[i]*.05,v=z+p[i+1]*.05
    return {x:u,z:v,sx:u+tz*f,sz:v-tx*f}
  }
  let a=node(0)
  for(let i=2;i<p.length;i+=2){
    const c=node(i)
    const parts=rows.get(sectionKey(c.x,c.z))
    const lines=[],cuts=[]
    const add=(ax,az,bx,bz,join=false)=>{
      if(Math.abs(ax-bx)+Math.abs(az-bz)>.006)lines.push({ax,az,bx,bz,half:.845,join})
    }
    if(!parts||c.x===a.x&&c.z===a.z){
      add(a.sx,a.sz,c.sx,c.sz)
    }else{
      const length=Math.hypot(c.x-a.x,c.z-a.z)
      const tx=(c.x-a.x)/length,tz=(c.z-a.z)/length
      const px=t=>a.sx+(c.sx-a.sx)*t/length,pz=t=>a.sz+(c.sz-a.sz)*t/length
      const join=(t,e)=>add(px(t),pz(t),a.x+t*tx+d*tz+e.dx,a.z+t*tz-d*tx+e.dz,true)
      let last=0
      for(const {a:left,b:right} of parts){
        const lo=left?Math.min(length,left.t):0
        const hi=right?Math.max(lo,length-right.t):length
        if(lo>last)add(px(last),pz(last),px(lo),pz(lo))
        if(left)join(lo,left)
        if(right)join(hi,right)
        cuts.push({lo,hi})
        last=hi
      }
      if(last<length)add(px(last),pz(last),c.sx,c.sz)
    }
    const part={lines,cuts}
    result.set(i,plan.ridge?highWalk(plan.ridge,part,a,c):part)
    a=c
  }
  cache.set(p,result)
  return result
}
export function walkLines(id,p,x,z,d){
  const plan=plans.get(d<0?-id:id)
  return plan&&match(plan,p,x,z,d)
}
export function walkSection(road,side,gap){
  const plan=plans.get(side*road.id)
  if(!plan||!road.r?.[7])return
  const p=road.r[7],j=road.vertex
  const x=road.bx-p[j]*.05,z=road.bz-p[j+1]*.05
  return match(plan,p,x,z,side*(road.half+gap)).get(j)
}
export function surveyedPortion(road,side,t,gap){
  const part=walkSection(road,side,gap)
  return part&&part.cuts.some(({lo,hi})=>t>=lo-.001&&t<=hi+.001)
}
export function strokeWalk(g,id,p,x,z,d,local=false){
  const result=walkLines(id,p,x,z,d)
  if(!result)return false
  const ox=local?x:0,oz=local?z:0
  for(const part of result.values())for(const a of part.lines){
    g.moveTo(a.ax-ox,a.az-oz)
    g.lineTo(a.bx-ox,a.bz-oz)
  }
  return true
}
