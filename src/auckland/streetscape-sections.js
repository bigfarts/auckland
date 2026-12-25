// The survey often maps only the middle of a much longer sidewalk.
// Preserve the road and the original sidewalk. Shorten the inferred
// verge there, and use the same joining segments for the ground atlas,
// clearances, walking starts, and distant pages.
import {registerHighWalks,highWalk} from './terrain-service-ridges.js'
import widthJoins from './streetscape-width-joins.js'
import source from './streetscape-section-data.js'
import {surveyedOffsets} from './streetscape-widths.js'
import {sectionKey} from './streetscape-section-key.js'
import {shoulderWalks} from './streetscape-shoulder-sections.js'

// Only the joins on the remeasured streets are rebuilt. Their compact
// stream uses the same format, restarting the delta-coded IDs at zero.
const first=atob(source),data=first+atob(widthJoins)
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
  if(at===first.length)id=0
  id+=read()
  const n=read(),key=(id&1?-1:1)*Math.floor(id/2)
  plans.set(key,{lo:at,hi:at+n})
  at+=n
}
registerHighWalks(plans)
for(const [way,edge] of Object.entries(shoulderWalks)){
  const plan=plans.get(+way)||{rows:new Map()}
  plan.shoulder=edge
  plans.set(+way,plan)
}
for(const [side,,width,stations] of surveyedOffsets)if(stations){
  const points=new Map(stations.map(([x,z,u,v])=>[sectionKey(x,z),[u,v]]))
  plans.set(side,{points,half:width*.005,rows:new Map()})
}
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

// The paved service lane runs below the grass bank. Between the two
// entrances no concrete path continues along the upper road.
// LINZ Auckland urban orthophotos, 2024, 7.5 cm.
// Each row starts at the previous road node. Keep the given metres
// at either end to meet the service lane and the mapped crossings.
function registerBank(key,lane,start,legs){
  const plan=plans.get(key)||{rows:new Map()}
  const rows=decode(plan)
  let prior=sectionKey(...start)
  for(const [x,z,from,to] of legs){
    const node=sectionKey(x,z)
    const parts=rows.get(node)||[]
    parts.unshift({a:from?{t:from}:null,b:to?{t:to}:null,bank:prior,lane})
    rows.set(node,parts)
    prior=node
  }
  plans.set(key,plan)
}
registerBank(-7634191,115609872,[3436.95,-4249.1],[ // Ngātaringa Road, BA32 1000 3108
  [3448.2,-4253.2,2],[3461.2,-4257.9],[3476.8,-4263.55],
  [3496.4,-4270.6],[3499.5,-4271.75],[3509.9,-4275.5],
  [3517.3,-4278.2],[3527.85,-4282],[3530.55,-4282.95],
  [3533.9,-4284.2],[3567.45,-4296.3,0,7.16]
])
registerBank(31029889,1195987103,[26231.55,3369.7],[ // Carlton Crescent, BA33 1000 4205
  [26302.2,3405.2,1.8,6.4]
])

registerBank(-834188893,574904080,[-7334.5,-6943.95],[ // Bomb Point Drive, BA31 1000 2835
  [-7257.75,-6917.6,20.31],[-7249.1,-6914.4],[-7231.8,-6904.1,0,2.89]
])

// Each offset is valid only on its verified clip of the way. Store
// these joins against the decoded coordinate array, never a global ID.
// A long street may have another surveyed return at the far end.
const corners=new WeakMap()
export function registerCornerWalks(id,p,walks){
  const sides={}
  for(const row of walks){
    const side=Math.sign(row[0])
    if(!sides[side]){
      const base=plans.get(side*id)||{rows:new Map()}
      sides[side]={...base,half:row[2]*.005,returns:[]}
    }
    sides[side].returns.push(row)
  }
  corners.set(p,sides)
}

// Store each corrected sidewalk against this decoded sheet only.
// An empty station range leaves an unpaved berm or a mapped path.
// Untouched segments still use their existing tagged walk and joins.
export function registerWalkProfile(id,p,walks){
  const sides=corners.get(p)||{}
  for(const [side,width,gap,first,paths] of walks){
    const base=sides[side]||plans.get(side*id)||{rows:new Map()}
    const profile=base.profile||new Map()
    paths.forEach((path,i)=>profile.set((first+i)*2,path))
    sides[side]={...base,profile,half:width*.005,gap:gap*.01}
  }
  corners.set(p,sides)
}
export function walkProfile(r,side){
  return corners.get(r.p??r.r?.[7]??r[7])?.[side]
}

// Scope gaps to this exact signed clip of the road. Both pavement
// rasters and the walking and planting tests use the section index.
export function registerWalkGaps(id,p,[side,...ends]){
  const sides=corners.get(p)||{}
  const plan=sides[side]||plans.get(side*id)||{rows:new Map()}
  sides[side]={...plan,gaps:new Set(ends)}
  corners.set(p,sides)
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
    // Match the same source node even across sheet cuts. A revised
    // road can still fall back to its normal offset at any new nodes.
    const fix=plan.points?.get(sectionKey(u,v))
    return {x:u,z:v,sx:fix?.[0]??u+tz*f,sz:fix?.[1]??v-tx*f}
  }
  // A recorded corner can extend past the beginning of a two-way
  // centreline to a crossing on a splitter. Keep it on the same
  // segment as the tagged walk. Rejoin mapped paths at the far end.
  let a=node(0)
  const edge=plan.shoulder
  const measured=edge&&Math.abs(edge.x-a.x)+Math.abs(edge.z-a.z)<.001&&
    Math.abs(Math.abs(d)*100-edge.width*.5-edge.gap)<.001
  for(let i=2;i<p.length;i+=2){
    const c=node(i)
    const parts=rows.get(sectionKey(c.x,c.z))
    const lines=[],cuts=[]
    const add=(ax,az,bx,bz,join=false)=>{
      if(Math.abs(ax-bx)+Math.abs(az-bz)>.006)lines.push({ax,az,bx,bz,half:plan.half??.845,join})
    }
    const profile=plan.profile?.get(i)
    if(profile){
      for(let k=2;k<profile.length;k+=2)add(x+profile[k-2]*.05,z+profile[k-1]*.05,
        x+profile[k]*.05,z+profile[k+1]*.05)
      if(!profile.length)cuts.push({lo:0,hi:Math.hypot(c.x-a.x,c.z-a.z)})
    }else if(plan.gaps?.has(i/2)){
      cuts.push({lo:0,hi:Math.hypot(c.x-a.x,c.z-a.z)})
    }else if(measured){
      const path=edge.parts[i/2-1]
      if(path){
        for(let n=2;n<path.length;n+=2)add(path[n-2],path[n-1],path[n],path[n+1])
      }else cuts.push({lo:0,hi:Math.hypot(c.x-a.x,c.z-a.z)})
    }else if(!parts||c.x===a.x&&c.z===a.z){
      add(a.sx,a.sz,c.sx,c.sz)
    }else{
      const length=Math.hypot(c.x-a.x,c.z-a.z)
      const tx=(c.x-a.x)/length,tz=(c.z-a.z)/length
      const px=t=>a.sx+(c.sx-a.sx)*t/length,pz=t=>a.sz+(c.sz-a.sz)*t/length
      const join=(t,e)=>add(px(t),pz(t),a.x+t*tx+d*tz+e.dx,a.z+t*tz-d*tx+e.dz,true)
      let last=0
      for(const {a:left,b:right,bank,lane} of parts){
        if(bank!=null&&bank!==sectionKey(a.x,a.z))continue
        const lo=left?Math.min(length,left.t):0
        const hi=right?Math.max(lo,length-right.t):length
        if(lo>last)add(px(last),pz(last),px(lo),pz(lo))
        if(left&&bank==null)join(lo,left)
        if(right&&bank==null)join(hi,right)
        cuts.push(bank==null?{lo,hi}:{lo,hi,lane})
        last=hi
      }
      if(last<length)add(px(last),pz(last),c.sx,c.sz)
    }
    const part={lines,cuts}
    if(plan.points||measured||profile)part.adjusted=true
    // Trim the straight walk to the tangent. The arc is stored on one
    // arm only and ends at the identical point on the other arm.
    if(plan.returns&&lines.length&&!cuts.length){
      for(const [vertex,start,,path] of plan.returns){
        if(Math.abs(vertex)!==i)continue
        const u=x+path[0]*.05,v=z+path[1]*.05
        if(start){lines[0].ax=u;lines[0].az=v}
        else{lines[0].bx=u;lines[0].bz=v}
        for(let k=2;k<path.length;k+=2)
          add(x+path[k-2]*.05,z+path[k-1]*.05,x+path[k]*.05,z+path[k+1]*.05)
        part.adjusted=true
      }
    }
    result.set(i,plan.ridge?highWalk(plan.ridge,part,a,c):part)
    a=c
  }
  cache.set(p,result)
  return result
}
export function walkLines(id,p,x,z,d){
  const side=d<0?-1:1
  const plan=corners.get(p)?.[side]||plans.get(side*id)
  return plan&&match(plan,p,x,z,d)
}
export function walkSection(road,side,gap){
  const plan=corners.get(road.r?.[7])?.[side]||plans.get(side*road.id)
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
