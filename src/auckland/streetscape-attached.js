// Each attached dwelling has its own street or service-lane threshold.
// Match the finished opening to an actual surveyed walk, drive or road.
// The plan is read by paving, kerbs, foliage, fencing and the stair pass.
import {clamp,nearSegment,noise,within} from './world.js'
import {usableRoad,vehicleAccess,sidePath,vergeLanes} from './streetscape-verge.js'
import {trunkInPath} from './vegetation-measured.js'
import {groundAt} from './streetscape-height.js'
import {crossesCourt} from './streetscape-courts.js'

function candidates(world,ax,az,nx,nz,drive){
  const result=[]
  function project(p,id,street,walk){
    const a=(p.ax-ax)*nz-(p.az-az)*nx,b=(p.bx-ax)*nz-(p.bz-az)*nx
    const c=(p.ax-ax)*nx+(p.az-az)*nz,d=(p.bx-ax)*nx+(p.bz-az)*nz
    if(Math.max(c,d)<.17||Math.min(c,d)>27||Math.min(a,b)>3||Math.max(a,b)<-3)return
    // Intersect the opening normal and the line segment. A short turn
    // before a mapped endpoint can still reach the edge of the path.
    const align=Math.abs(a-b)/Math.max(.001,Math.hypot(a-b,d-c))
    if(align<(drive?.641:.238)&&Math.min(c,d)<.37)return
    const t=align<.238?(c<d?0:1):clamp(a/(a-b),0,1)
    const lateral=a+(b-a)*t,depth=c+(d-c)*t
    if(depth<.17||Math.abs(lateral)>Math.min(drive?.78:2.39,.39+depth*(drive?.126:.584)))return
    const gap=Math.max(.1,depth-p.half/Math.max(.737,align))
    const end=walk?depth:gap+(street&&drive?.66:.219)
    if(end>21.71)return
    const u=clamp(lateral,-end*.482,end*.482)
    const score=end+Math.abs(lateral)*1.553+2.37*(1-align)+(street&&!drive?1.252:0)
    result.push({u,end,score,id,gap,walk,joined:!street})
  }
  for(const r of world.segments(ax,az,23)){
    if(r.flags&6||nearSegment(ax,az,r.ax,r.az,r.bx,r.bz)>(23+r.half)**2)continue
    if(vehicleAccess(r))project(r,r.id,false,false)
    else if(!drive&&(sidePath(r)||r.k===10||r.k===14))project(r,r.id,false,true)
    else if(usableRoad(r)&&r.speed<=80&&!(r.flags&80)&&!world.motorways?.ids.has(r.id)){
      if(!drive)for(const p of vergeLanes(r))project(p,r.id,false,true)
      project(r,r.id,true,false)
    }
  }
  return result.sort((p,q)=>p.score-q.score||p.id-q.id)
}

function unblocked(world,m,p){
  const {ax,az,bx,bz,drive,half}=p
  const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)
  const y=world.terrain(ax,az),h=world.terrain(bx,bz)
  if(Math.abs(h-y)>(drive?.148+.268*len:.356+.525*len))return false
  if(trunkInPath(ax,az,bx,bz,half,world)||crossesCourt(world,p))return false
  const n=Math.ceil(len/.816)
  const skip=h=>h.id!==m.id
  // A different wing of an L-shaped terrace can be part of the same
  // outline. Check the whole drive width even when the doorstep has
  // to ignore its own wall during the usual clearance test.
  const inside=(x,z)=>within(m.r[1],x-m.s.x,z-m.s.z,.1)
  const u=(half-.07)/len
  for(let i=1;i<=n;i++){
    const t=i/n,x=ax+dx*t,z=az+dz*t
    if(Math.abs(world.terrain(x,z)-y-(h-y)*t)>(drive?.372:.524))return false
    if(inside(x,z)||inside(x+dz*u,z-dx*u)||inside(x-dz*u,z+dx*u))return false
    if(!drive){
      if(world.blocked(x,z,half*.857,skip))return false
    }else{
      const r=Math.min(.94,half*.591),u=half-r-.046
      if(world.blocked(x+dz*u/len,z-dx*u/len,r,skip)||
         world.blocked(x-dz*u/len,z+dx*u/len,r,skip))return false
    }
  }
  return true
}

function connect(world,m,q,opening,drive){
  const {cx,cz,nx,nz}=q.e
  const {x,w}=opening
  const ax=cx+x*nz,az=cz-x*nx
  const half=Math.min(q.w*.5-Math.abs(x)-.042,drive?
    clamp(w*.5+.125,1.27,2.51):clamp(w*.5+.135,.567,.712))
  if(half<.334)return
  const targets=candidates(world,ax,az,nx,nz,drive)
  const path={ax,az,half,drive,unit:q,row:m.id}
  for(const {u,end,gap,joined,id,walk} of targets){
    const bx=ax+nx*end+nz*u,bz=az+nz*end-nx*u
    Object.assign(path,{bx,bz,joined,way:id,gap,walk})
    if(unblocked(world,m,path))return path
  }
  // An unmapped internal court still needs the immediate threshold.
  // Never cut a public kerb or create a drive through another house.
  let v=drive?3.42:1.52
  for(;v>.175;v-=.197){
    Object.assign(path,{bx:ax+nx*v,bz:az+nz*v,joined:true,way:null,gap:v,walk:false})
    if(unblocked(world,m,path))return path
  }
}

const saved=new WeakMap()
export function attachedLinks(world,m,plans,landing){
  if(saved.has(plans))return saved.get(plans)
  const paths=[]
  for(const q of plans){
    if(!q.front)continue
    const foot=q.door&&connect(world,m,q,q.door,false)
    const drive=q.garage&&connect(world,m,q,q.garage,true)
    if(drive&&foot)landing(world,drive,foot)
    if(foot)paths.push(foot)
    if(drive)paths.push(drive)
  }
  saved.set(plans,paths)
  return paths
}

// Store the exact finished heights on the same spatial index used by
// the sloped front gardens. A driveway or public walk never gains a step.
function stoop(b,p){
  const {unit:q,ax:x,az:z}=p
  const {nx:tx,nz:tz,yaw}=q.e
  const half=Math.min(p.half-.013,q.w*.5-Math.abs(q.door.x)-.112)
  if(half<.336)return
  const room=Math.min(1.44,q.limit-.038,p.gap-.043)
  if(room<.142)return
  const h=(v,u=0)=>groundAt(b,x+tx*v+tz*u,z+tz*v-tx*u)+.132
  const top=q.y-.017,landing=Math.min(.525,room)
  if(top-h(landing)<.04)return
  let count=1,end=landing
  for(;count<4&&top-h(end)>.179*count&&room-end>.23;count++)end=Math.min(room,end+.283)
  const rise=(top-h(end))/count
  if(rise<.025||rise>.238)return
  const tone=noise(p.row,320)>.5?0xc4c2b4:0xbcb7a9
  const steps=[]
  b.at(x,0,z,yaw,()=>{
    for(let j=0;j<count;j++){
      const a=j?landing+(end-landing)*(j-1)/(count-1):-.049
      const d=j?landing+(end-landing)*j/(count-1):landing
      const y=top-j*rise
      const base=Math.min(h(a,half),h(a,-half),h(d,half),h(d,-half),h(d))-.069
      b.box(0,(base+y-.031)*.5,(a+d)*.5,2*half-.023,y-base-.031,d-a+.01,tone,'aggregate',.613)
      b.box(0,y-.021,(a+d)*.5,2*half,.042,d-a+.019,tone,'aggregate',.857)
      steps.push(d,y)
    }
  })
  ;(b.gardenSteps??=[]).push({x,z,tx,tz,half,steps})
}

export function attachedSteps(b,paths){
  if(b.level)return
  for(const p of paths)if(p.unit&&!p.drive&&b.covers(p.ax,p.az))stoop(b,p)
}
