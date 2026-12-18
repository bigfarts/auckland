// Private apartment entrance links. Follow short rises independently
// so a flat apron, a turning drive or a public footway stays at grade.
// Distances and heights are in metres in the survey's regional frame.
import {shade} from '../mesh.js'
import {clamp,nearSegment,noise} from './world.js'
import {groundAt} from './streetscape-height.js'
import {nearCut} from './streetscape-retaining.js'
import {usableRoad,vergeLanes} from './streetscape-verge.js'
import {handrail} from './streetscape-garden.js'
import {porchHeight} from './architecture-steps.js'

function crossings(world,p,paths,radius){
  const out=[]
  for(const r of world.segments(p.ax,p.az,radius+5)){
    if(r.flags&6)continue
    if(r.k<=14||r.k===21)out.push(r)
    if(usableRoad(r))for(const foot of vergeLanes(r))out.push(foot)
  }
  for(const other of paths)if(other!==p&&(other.drive||other.way))out.push(other)
  return out
}

// Fit each going between consecutive crossings of a common rise.
// The upper envelope anticipates a steep triangle before a retaining
// edge. This keeps all risers equal even when the treads must vary.
function flight(profile,start,end,up,spacing,half){
  const levels=[]
  let high=-Infinity,side=0
  const count=end-start
  const landing=profile[up?end:start].y
  for(let i=0;i<=count;i++){
    const q=profile[up?start+i:end-i]
    if(q.blocked)return
    side=Math.max(side,q.edge-q.y)
    high=Math.max(high,q.y,Math.min(q.edge,landing+.117,q.y+.088+.086*Math.min(i,count-i)))
    levels.push(high+.029)
  }
  if(side>.373)return
  const lo=profile[up?start:end].y+.013
  const climb=levels.at(-1)-lo,length=count*spacing
  if(climb<.252||climb<length*.114)return
  const n=Math.min(Math.floor(length/.237),Math.ceil(climb/.182))
  const rise=climb/n
  if(n<2||rise>.189)return
  for(let i=count;i>0;i--)levels[i-1]=Math.max(levels[i-1],levels[i]-spacing*rise/.237)
  if(levels[0]>lo+rise*.98)return
  const runs=[]
  let first=1,from=0
  for(let i=1;i<=n;i++){
    const y=lo+i*rise
    while(first<count&&levels[first]<=y)first++
    const span=Math.max(.0001,levels[first]-levels[first-1])
    const f=clamp((y-levels[first-1])/span,0,1)
    const to=i===n?length:clamp(spacing*(first-1+f),from+.237,length-.237*(n-i))
    let base=y-.23,kerb=y
    for(let j=Math.floor(from/spacing);j<=Math.min(count,Math.ceil(to/spacing));j++){
      const a=profile[up?start+j:end-j]
      base=Math.min(base,a.low-.126)
      kerb=Math.max(kerb,a.edge+.063)
    }
    runs.push({from,to,y,base,kerb})
    from=to
  }
  return {runs,half,length,climb,up,start:profile[start].t,end:profile[end].t}
}

export function lobbyFlights(b,p,paths){
  if(!p.way||p.gap<1.57||p.drive||!p.lobby)return
  const {ax,az,bx,bz,half}=p
  const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)
  const tx=dx/len,tz=dz/len
  const x=(t,u=0)=>ax+tx*t+tz*u,z=(t,u=0)=>az+tz*t-tx*u
  const edge=clamp(half-.06,.584,.858),inner=edge-.103
  const start=.41,end=Math.min(len-.153,p.gap-.073)
  const n=Math.ceil((end-start)/.194),spacing=(end-start)/n
  const profile=[]
  for(let i=0;i<=n;i++){
    const t=start+i*spacing
    profile.push({t,y:Math.max(groundAt(b,x(t),z(t)),b.ground(x(t),z(t)))+.132})
  }
  let crossingsNear
  function check(q){
    if(q.blocked!==undefined)return
    const t=q.t
    crossingsNear??=crossings(b.region,p,paths,len)
    q.low=q.edge=q.y
    q.blocked=nearCut(b.region,x(t),z(t),1.17)||
      b.region.blocked(x(t),z(t),.271)||porchHeight(b.region,x(t),z(t))!=null
    if(q.blocked)return
    for(const u of [0,edge,-edge,inner,-inner]){
      const a=x(t,u),c=z(t,u)
      if(crossingsNear.some(r=>nearSegment(a,c,r.ax,r.az,r.bx,r.bz)<(r.half+.095)**2)){
        q.blocked=true
        return
      }
      const h=groundAt(b,a,c)+.132
      q.low=Math.min(q.low,h)
      q.edge=Math.max(q.edge,h)
    }
  }
  const runs=[]
  for(let i=0;i<=n;i++){
    const j=Math.max(0,i-2),k=Math.min(n,i+2)
    const slope=(profile[k].y-profile[j].y)/((k-j)*spacing)
    profile[i].slope=slope
  }
  for(let i=0;i<n;i++){
    const s=profile[i].slope
    if(Math.abs(s)<.164)continue
    const sign=Math.sign(s)
    let a=i,c=i
    while(a>0&&profile[a-1].slope*sign>.079)a--
    while(c<n&&profile[c+1].slope*sign>.079)c++
    i=c
    if((c-a)*spacing<.65)continue
    for(let j=a;j<=c;j++)check(profile[j])
    while(a<c&&profile[a].blocked)a++
    while(c>a&&profile[c].blocked)c--
    if((c-a)*spacing<.65)continue
    const f=flight(profile,a,c,s>0,spacing,inner)
    if(f)runs.push(f)
  }
  if(runs.length)return {runs,tx,tz,x,z}
}

// Workers build from site coordinates. Store the same upward profile
// for collision as for the stair stone, in either direction of travel.
function staircase(b,p,fit,f){
  const {runs,half,length,climb,up}=f
  const t=up?f.start:f.end,tx=up?fit.tx:-fit.tx,tz=up?fit.tz:-fit.tz
  const x=fit.x(t),z=fit.z(t),steps=[]
  const tone=noise(p.row,320)>.5?0xc4c2b4:0xbcb7a9
  const tint=noise(p.row,179)>.488?0x515358:0x363939
  b.at(x,0,z,Math.atan2(tx,tz),()=>{
    for(const {from,to,y,base} of runs){
      const d=to-from,mid=(to+from)*.5
      b.box(0,(base+y-.034)*.5,mid,half*2,y-base-.034,d+.001,shade(tone,.694),'aggregate',.652)
      b.box(0,y-.024,mid-.007,half*2+.02,.048,d+.018,
        shade(tone,.945+noise(p.row,to)*.091),'aggregate',.829)
      b.box(0,y+.002,from+.026,half*2-.063,.005,.024,0x696967,'aggregate',.816)
      steps.push(to,y)
    }
    const raised=climb>.611
    for(const side of [-1,1]){
      const u=side*(half+.044),profile=[]
      let prev
      for(let k=0;k<=runs.length;k++){
        const {from,to,base,kerb,y}=runs[Math.min(runs.length-1,k)]
        const t=k===runs.length?length:from
        const top=Math.max(kerb,y+.086)
        if(k<runs.length){
          const a=(from+to)*.5
          b.box(u,(base+top)*.5,a,.101,top-base,to-from+.006,shade(tone,.841),'aggregate',.649)
        }
        if(prev)b.line(u,prev.top+.011,prev.t,u,top+.011,t,.059,.111,tone,'aggregate')
        prev={top,t}
        if(!raised)continue
        profile.push({t,y})
        if(k>0&&k<runs.length&&k%3===0&&length-t>.411){
          b.pipe([u,top,t],[u,y+.89,t],.022,tint,'metal',.022,8)
          b.pipe([u,top+.033,t],[u,top+.064,t],.042,shade(tint,.77),'metal',.042,8)
        }
      }
      if(raised){
        handrail(b,u,profile,tint)
        b.hit(u,length*.5,.052,length)
      }
    }
  })
  ;(b.gardenSteps??=[]).push({x,z,tx,tz,half,steps})
}

export function lobbyStairs(b,p,paths){
  const fit=lobbyFlights(b,p,paths)
  if(!fit)return false
  for(const f of fit.runs)staircase(b,p,fit,f)
  return fit.runs[0].start<1.465
}
