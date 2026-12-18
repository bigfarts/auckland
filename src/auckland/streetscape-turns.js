// An OSM way often goes up one side of a turning head and returns to
// the same node. In a narrow bulb the two inside offsets are in traffic
// space. Continue the outer footpath between the incoming walks, with
// circular bends around the returns rather than a chord across the end.
const layouts=new WeakMap()
const width=.845
function direction(a,c){
  const tx=c.x-a.x,tz=c.z-a.z,len=Math.hypot(tx,tz)
  return len>.001?{tx:tx/len,tz:tz/len}:null
}
function normal(t,side){
  return {x:t.tz*side,z:-t.tx*side}
}
function place(p,n,r){
  return {x:p.x+n.x*r,z:p.z+n.z*r}
}
function join(p,u,v,r){
  const scale=r/Math.max(1+u.x*v.x+u.z*v.z,.68)
  return {x:p.x+(u.x+v.x)*scale,z:p.z+(u.z+v.z)*scale}
}
function loop(p,half){
  const end=p.length-2
  let start=end-6
  // A short loop at the beginning is handled in reverse order.
  for(;start>=Math.max(0,end-116);start-=2)
    if(p[start]===p[end]&&p[start+1]===p[end+1])return [start,end,2]
  for(let i=6;i<=Math.min(end,116);i+=2)
    if(p[i]===p[0]&&p[i+1]===p[1])return [i,0,-2]
}

// Store one set of metric points for both the ground mask and the fence
// clearance test, indexed by the original end vertex for each chord.
function shape(p,half){
  const result=loop(p,half)
  if(!result)return
  const [start,end,step]=result,first=step>0?0:p.length-2
  const scale=step/2
  const at=i=>({x:p[i]*.05,z:p[i+1]*.05})
  const centre=at(start)
  const path=[]
  let area=0,length=0
  for(let i=start;i!==end;i+=step){
    const a=at(i),c=at(i+step),t=direction(a,c)
    if(!t)return
    length+=Math.hypot(c.x-a.x,c.z-a.z)
    area+=(a.x-centre.x)*(c.z-centre.z)-(a.z-centre.z)*(c.x-centre.x)
    path.push({a,t,i:Math.max(i,i+step)})
  }
  if(Math.abs(area)<12||length>102)return
  const side=Math.sign(area),r=half+2.23
  // Retain both walks round real interior islands and wide park loops.
  let across=Infinity
  for(const {t} of path){
    let lo=Infinity,hi=-Infinity
    for(const {a} of path){
      const d=a.x*t.tz-a.z*t.tx
      lo=Math.min(lo,d);hi=Math.max(hi,d)
    }
    across=Math.min(across,hi-lo)
  }
  // Both edges of an inner path need to fit on the central island.
  // A centreline-only clearance folds the walk back through the bulb.
  if(across>2*(r+width))return
  const a=path[0].t,c=path.at(-1).t
  const lead=first!==start?direction(at(start-step),centre):
    direction({x:c.tx,z:c.tz},{x:a.tx,z:a.tz})
  if(!lead||a.tx*lead.tx+a.tz*lead.tz<.016||c.tx*lead.tx+c.tz*lead.tz>-.016)return
  const positive=[],negative=[],sections=new Map()
  const append=(points,v,j)=>{
    const prev=points.at(-1)
    if(prev){
      const len=Math.hypot(v.x-prev.x,v.z-prev.z)
      if(len<.002)return
      const list=sections.get(j)||[]
      list.push({ax:prev.x,az:prev.z,bx:v.x,bz:v.z,half:width,len})
      sections.set(j,list)
    }
    points.push(v)
  }
  function entry(sign,t){
    const points=sign*scale>0?positive:negative
    for(let i=first;i!==start;i+=step){
      const u=at(i===first?i:i-step),v=at(i+step),tangent=direction(u,v)
      if(!tangent)return
      append(points,place(at(i),normal(tangent,sign),r),Math.max(i,i-step))
    }
    const incoming=normal(lead,sign),bend=normal(t,side)
    const turn=join(centre,incoming,bend,r)
    append(points,turn,Math.max(start,start-step))
    return {turn,points}
  }
  const left=entry(side,a),right=entry(-side,c)
  if(!left||!right)return
  for(let j=1;j<path.length;j++){
    const {a:corner,t}=path[j],prev=path[j-1]
    const u=normal(prev.t,side),v=normal(t,side)
    const angle=Math.atan2(u.x*v.z-u.z*v.x,u.x*v.x+u.z*v.z)
    if(Math.abs(angle)>2.701)return
    if(angle*side<.18){
      append(left.points,join(corner,u,v,r),prev.i)
    }else{
      const phi=Math.atan2(u.z,u.x),n=Math.ceil(Math.abs(angle)/.195)
      for(let k=0;k<=n;k++){
        const theta=phi+angle*k/n
        append(left.points,place(corner,{x:Math.cos(theta),z:Math.sin(theta)},r),prev.i)
      }
    }
  }
  append(left.points,right.turn,path.at(-1).i)
  return {positive,negative,sections}
}

export function returnPaths(k,flags,half,p){
  if(k<6||k>8||(flags&768)!==768||flags&94||p.length<8||half>6.3)return
  if(!layouts.has(p))layouts.set(p,shape(p,half))
  return layouts.get(p)
}
export function curvedFootway(g,item,offset){
  const {x,z,p,k,flags,w}=item
  const path=returnPaths(k,flags,w*.5,p)
  if(!path)return false
  const points=offset>0?path.positive:path.negative
  for(let i=0;i<points.length;i++){
    const a=x+points[i].x,c=z+points[i].z
    if(i)g.lineTo(a,c)
    else g.moveTo(a,c)
  }
  return true
}

// A frontage outside a tight bend may be past both ends of the short
// road chord nearest the house. Drop the entrance onto the actual
// curved footpath and continue in the same direction to the kerb.
export function turningFront(road,front){
  const p=road.r[7],i=road.vertex
  const loop=returnPaths(road.k,road.flags,road.half,p)
  if(!loop)return
  const ox=road.bx-p[i]*.05,oz=road.bz-p[i+1]*.05
  const x=front.cx-ox,z=front.cz-oz
  let distance=23.77,frame
  for(const points of [loop.positive,loop.negative]){
    for(let j=1;j<points.length;j++){
      const a=points[j-1],c=points[j],u=c.x-a.x,v=c.z-a.z
      const t=Math.min(1,Math.max(0,((x-a.x)*u+(z-a.z)*v)/(u*u+v*v)))
      const ax=a.x+u*t,az=a.z+v*t
      const d=Math.hypot(x-ax,z-az)
      if(d>=distance||d<.268)continue
      const nx=(x-ax)/d,nz=(z-az)/d
      const sign=Math.sign(road.tz*nx-road.tx*nz)
      if(!sign||nx*front.nx+nz*front.nz>-.491)continue
      const path=2.23
      frame={x:ox+ax-nx*path,z:oz+az-nz*path,tx:-sign*nz,tz:sign*nx,nx,nz,depth:path+d,path}
      distance=d
    }
  }
  return frame
}
