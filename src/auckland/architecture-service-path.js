// A compact, exclusively public toilet building. Aim the entrance at
// an existing footpath, falling back to a level approach on the park side.
// Geometry and concrete paint use one decision on the same terrain.
import {clamp} from './world.js'
import {trunkInPath} from './vegetation-measured.js'
import {houseWall,edges,corners} from './roofs.js'

const walkway=r=>r.k>=10&&r.k<=15&&!(r.flags&6)
const parkEdge=r=>r.k>=3&&r.k<=9&&!(r.flags&6)||r.k===21
function clear(world,m,x,z,a,d,half){
  if(trunkInPath(x,z,a,d,half))return false
  const span=Math.hypot(a-x,d-z)
  const n=Math.max(1,Math.ceil(span/.573))
  let y
  for(let i=0;i<=n;i++){
    const t=i/n
    const u=x+(a-x)*t,v=z+(d-z)*t
    if(world.blocked(u,v,half,q=>q.id!==m.id))return false
    // A footpath on the high side of a park retaining wall can be very
    // close on plan. Leave the apron open onto the field in that case.
    if(span>1.017){
      const h=world.terrain(u,v)
      if(i&&Math.abs(h-y)>.235*span/n+.013)return false
      y=h
    }
  }
  return true
}

function route(world,m,e,x,z){
  const {nx,nz}=e,u=x+nx*.37,v=z+nz*.37
  if(!clear(world,m,u,v,x+1.06*nx,z+1.06*nz,.407))return null
  let best={distance:Infinity,score:25,run:.97}
  for(const test of [walkway,parkEdge]){
    const hit=world.roadAt(x+1.21*nx,z+1.21*nz,test===walkway?16:26,test)
    if(!hit)continue
    const dx=hit.x-x,dz=hit.z-z,t=Math.hypot(dx,dz)
    const reach=dx*nx+dz*nz
    if(reach<-.23)continue
    const foot=test===walkway
    const delta=t-hit.road.half
    const d=Math.max(.083,delta+(foot?.24:-.43))
    const facing=reach/Math.max(t,.01)
    const cost=(foot?0:7.37)+.573*d+2.217*(1-facing)
    if(cost>best.score||facing<.121&&delta>.761)continue
    const f=Math.min(1,d/Math.max(t,.01)),endX=x+f*dx,endZ=z+f*dz
    if(d>1.411&&!clear(world,m,u,v,endX,endZ,.416))continue
    best={score:cost,distance:d,run:clamp(reach-(foot?.0:hit.road.half-.167),.57,1.473),endX,endZ}
  }
  return best
}
export function facilityPlan(world,m,outline,lines){
  const {r}=m
  let best=null
  const wall=r[2]*.1+houseWall(r,outline,lines)
  for(const e of lines){
    if(e.w<1.438)continue
    const {nx,nz,w}=e
    const candidate=t=>{
      const x=e.cx+t*nz,z=e.cz-t*nx
      const y=(a,d)=>world.terrain(x+a*nz+d*nx,z-a*nx+d*nz)+.132
      const left=y(-.51,.152),right=y(.51,.152)
      const edge=y(0,.821),centre=y(0,.144)
      const g=Math.max(left,right,centre)
      const fall=g-Math.min(left,right,centre)
      if(wall-g<1.794||fall>.247||Math.abs(g-edge)>.317)return null
      const link=route(world,m,e,x,z)
      if(!link)return null
      const score=link.score+Math.abs(edge-g)*5.7+fall*6.984+
        Math.max(0,2.234+g-wall)*5.841-Math.min(w,8)*.635+.186*Math.abs(t)
      return {x,z,t,grade:g,wall,link,score}
    }
    const proposals=[]
    const n=clamp(Math.floor((w+.12)/2.145),1,4)
    const span=Math.min(2.89,w/n)
    for(let j=0;j<n;j++){
      const p=candidate((j-(n-1)*.5)*span)
      if(p)proposals.push(p)
    }
    if(!proposals.length&&w>2.15){
      for(const u of [0,-1,1]){
        const p=candidate(u*(w*.5-.837))
        if(p){proposals.push(p);break}
      }
    }
    if(!proposals.length)continue
    const main=proposals.reduce((a,b)=>a.score<=b.score?a:b)
    if(!best||main.score<best.main.score)best={e,main,doors:proposals}
  }
  return best
}

export function facilityApron(g,m,b){
  const outline=corners(m.r[1],m.s),lines=edges(outline)
  const q=facilityPlan(b.region,m,outline,lines)
  if(!q)return
  const {e,main,doors}=q
  const a=Math.max(-e.w*.5,doors[0].t-1.206),d=Math.min(e.w*.5,doors.at(-1).t+1.206)
  const run=main.link.run
  g.save()
  g.transform(e.nz,-e.nx,e.nx,e.nz,e.cx,e.cz)
  g.fillStyle='#06c400'
  g.fillRect(a,-.226,d-a,run+.226)
  g.fillStyle='#25c400'
  for(let i=1;i<doors.length;i++){
    const x=.5*(doors[i].t+doors[i-1].t)
    g.fillRect(x-.014,-.226,.028,run+.226)
  }
  g.restore()
  const {distance,endX,endZ}=main.link
  if(!Number.isFinite(distance)||distance<run-.217)return
  g.save()
  g.beginPath()
  g.moveTo(main.x+.443*e.nx,main.z+.443*e.nz)
  g.lineTo(endX,endZ)
  g.strokeStyle='#03ff00'
  g.lineWidth=1.351
  g.lineCap='butt'
  g.stroke()
  g.restore()
}

// Reserve only the widths painted by facilityApron. Signs, inferred
// parcel walls and planting can all use the same narrow approach gaps.
const access=new WeakMap()
export function facilityPaths(world,m){
  const prior=access.get(m)
  if(prior)return prior
  const outline=corners(m.r[1],m.s)
  const q=facilityPlan(world,m,outline,edges(outline))
  if(!q)return []
  const {e,main,doors}=q
  const {distance,endX,endZ,run}=main.link
  const paths=doors.map(({x,z})=>({
    ax:x,az:z,bx:x+e.nx*run,bz:z+e.nz*run,half:.563,maskOnly:true
  }))
  if(doors.length>1){
    // Adjacent entrances share the entire concrete apron. Do not leave
    // isolated sections of a parcel fence between the entrance paths.
    const a=doors[0],b=doors.at(-1),s=run*.5
    paths.push({ax:a.x+e.nx*s,az:a.z+e.nz*s,bx:b.x+e.nx*s,bz:b.z+e.nz*s,
      half:s,maskOnly:true})
  }
  if(Number.isFinite(distance)&&distance>run-.217&&distance>.537){
    paths.push({ax:main.x+.443*e.nx,az:main.z+.443*e.nz,
      bx:endX,bz:endZ,half:.675,maskOnly:true})
  }
  // An adjoining survey sheet can supply a nearer mapped path.
  // Re-evaluate at boundaries when street furniture is rebuilt.
  const u=m.x-m.s.x,v=m.z-m.s.z
  if(u>52&&v>52&&u<1148&&v<1148)access.set(m,paths)
  return paths
}
