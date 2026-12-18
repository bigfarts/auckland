import {heritageAccess} from './station-heritage-access.js'
import {druryAccess} from './station-drury-access.js'
import {mitAccess} from './station-manukau-access.js'
import {strandAccess} from './station-strand-access.js'
import {hubAccess} from './station-hubs.js'
import {easternAccess} from './station-eastern.js'
import {mainLineAccess} from './station-main-line.js'
import {accessibleCrossings} from './station-crossings.js'
import {westernAccess} from './station-western.js'
import {southernAccess} from './station-southern.js'
import {maungawhauAccess} from './station-maungawhau-access.js'
import {suburbanAccess} from './station-suburbs.js'
import {puhinuiAccess} from './station-transfer.js'
import {cityAccess} from './station-city-access.js'
import {stations,groundPoint,localPoint,section,surface} from './station-index.js'

const key=(i,j)=>i*65536+j
const cells=new Map()
const empty=[]
const linear=(a,b,t)=>a+t*(b-a)
export const connections=[]
export const crossLinks=[-64.33,-23.72,18.28,60.315]
export const newmarketHall=59.237

// Endpoints are [u,v,absolute NZVD floor] in a platform's survey frame.
// Distinguish the physical landing from a point directly underneath it.
// Both the treads and the walk solver consume this same vertical profile.
export function connect(s,from,to,width,options={}){
  const [x,z]=groundPoint(s,from[0],from[1]),[X,Z]=groundPoint(s,to[0],to[1])
  const dx=X-x,dz=Z-z,span=Math.hypot(dx,dz)
  const tx=dx/span,tz=dz/span
  const y=from[2],rise=to[2]-y
  const half=width*.5
  const count=options.stairs?Math.max(1,Math.ceil(Math.abs(rise)/(options.escalator?.18:.164))):0
  const route={s,from,to,x,z,tx,tz,y,rise,span,half,width,count,yaw:Math.atan2(-tz,tx),
    rails:3,...options}
  if(route.wood)route.glass=false
  connections.push(route)
  const d=half+3.21
  for(let i=Math.floor((Math.min(x,X)-d)/60);i<=Math.floor((Math.max(x,X)+d)/60);i++)
    for(let j=Math.floor((Math.min(z,Z)-d)/60);j<=Math.floor((Math.max(z,Z)+d)/60);j++){
      const k=key(i,j)
      if(!cells.has(k))cells.set(k,[])
      cells.get(k).push(route)
    }
  return route
}

export function nearConnections(x,z){
  return cells.get(key(Math.floor(x/60),Math.floor(z/60)))||empty
}
export function tread(q,d,side=0){
  const t=Math.max(0,Math.min(1,d/q.span))
  const k=!q.count?t:q.rise>0?Math.ceil(t*q.count)/q.count:Math.floor(t*q.count)/q.count
  return q.y+k*(q.rise+(q.fall?q.fall(side):0))+(q.crossGrade?side*q.crossGrade:0)
}

export function connectionAt(x,z,prior=null){
  let route,top,blocked=false,edgeHit=false,score=Infinity
  for(const q of nearConnections(x,z)){
    const dx=x-q.x,dz=z-q.z
    let d=dx*q.tx+dz*q.tz
    const side=dz*q.tx-dx*q.tz
    if(q.miter){
      const [a,b]=q.miter
      d=q.span*(d-a*side)/Math.max(.036,q.span+(b-a)*side)
    }
    if(d<-.261||d>q.span+.261||Math.abs(side)>q.half+.245)continue
    const y=tread(q,d,side),delta=prior==null?0:Math.abs(prior-y)
    const opening=q.turn&&d>q.turn.after&&side*q.turn.side>0
    const rail=q.shell&&!q.landing&&!opening||(side<0?q.rails&1:q.rails&2)
    let edge=rail&&Math.abs(side)>q.half-.19&&d>.039&&d<q.span-.039
    if(q.guards)for(const [l,a,r,b] of q.guards){
      const dx=Math.max(l-d,d-r,0),dz=Math.max(a-side,side-b,0)
      if(dx*dx+dz*dz<.0412)edge=true
    }
    const split=q.centreRail?Math.abs(side)<.218&&d>-.05&&d<q.span+.05:
      q.escalator===2&&Math.abs(side)<.165&&d>.169&&d<q.span-.169
    if(delta<1.228&&(edge||split))edgeHit=true
    if(delta>1.228){
      if((q.count||q.rails&&Math.abs(q.rise)>1.1)&&prior!=null&&prior<y&&y-prior<2.08&&Math.abs(side)<q.half+.158)edgeHit=true
      continue
    }
    if(d<-.093||d>q.span+.093||Math.abs(side)>q.half+.014)continue
    // A landing often overlaps the foot of its stairs by one tread.
    // Give the first rise priority even with the previous floor as the
    // prior, otherwise a level landing can capture the first few steps.
    const cost=(q.count?-.218:0)+delta+Math.abs(side)*.002
    if(cost>=score)continue
    score=cost;route=q;top=y;blocked=!!(edge||split)
  }
  if(route)return {route,y:top,blocked}
  if(edgeHit)return {blocked:true}
  return null
}

export function platformEnd(s,u,v){
  const p=section(s,u)
  return [u,v,surface(p,v)]
}

function crossPassages(){
  const [a,b]=stations.get('Karanga-a-Hape')
  for(const u of crossLinks){
    const p=section(a,u),q=section(b,u)
    const v=p.a+1.153,w=q.b-1.153
    const [x,z]=localPoint(a,...groundPoint(b,u,w))
    connect(a,platformEnd(a,u,v),[x,z,surface(q,w)],3.669,{rails:0,hidden:true})
  }
  const [s]=stations.get('Waitemata')
  connect(s,[-96.28,10.82,-6.752],[-86.116,10.82,-6.752],26.17,{rails:3,indoor:true})
  for(const v of [-1.37,1.174,4.411,11.864,20.247,22.493]){
    connect(s,[-87.871,v,-6.752],[-84.829,v,-6.752],2.227,{hidden:true,rails:0})
  }
}

function newmarket(){
  const [s]=stations.get('Newmarket')
  const h=newmarketHall
  for(const [v,w] of [[-.44,2.862],[-10.039,3.213]]){
    connect(s,platformEnd(s,52.34,v),[66.73,v,h],w,{stairs:true,escalator:2,glass:true})
  }
  connect(s,[66.73,-5.54,h],[89.4,-5.54,h],22.34,{rails:0,glass:true})
  // Covered link to the public pavement on the Remuera Road bridge.
  connect(s,[88.52,-9.91,h],[164.3,-13.23,58.85],4.399,{glass:true,covered:true})
  connect(s,[164.14,-13.23,58.85],[169.89,-13.09,58.633],4.416,{rails:0})
  connect(s,[73.04,5.537,h],[73.04,20.663,53.422],4.483,{stairs:true,glass:true})
}

crossPassages()
newmarket()
cityAccess(connect)
puhinuiAccess(connect)
suburbanAccess(connect)
maungawhauAccess(connect)
southernAccess(connect)
westernAccess(connect)
accessibleCrossings(connect)
mainLineAccess(connect)
easternAccess(connect)
hubAccess(connect)
strandAccess(connect)
mitAccess(connect)
druryAccess(connect)
heritageAccess(connect)
