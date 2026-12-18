// Each attached dwelling has its own street or service-lane threshold.
// Match the finished opening to an actual surveyed walk, drive or road.
// The plan is read by paving, kerbs, foliage, fencing and the stair pass.
import {clamp,nearSegment,noise,within} from './world.js'
import {usableRoad,vehicleAccess,sidePath,vergeLanes} from './streetscape-verge.js'
import {trunkInPath} from './vegetation-measured.js'
import {groundAt} from './streetscape-height.js'
import {crossesCourt} from './streetscape-courts.js'
import {insideArcade} from './architecture-walk.js'
import {lobbyEntries} from './architecture-lobby-entry.js'
import {lobbyStairs} from './architecture-approach.js'
import {patioPlan} from './streetscape-row-gardens.js'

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
    let end=walk?depth:gap+(street&&drive?.66:.219)
    if(end>21.71)return
    let u=clamp(lateral,-end*.482,end*.482)
    // At the end of a lane its rounded cap can pull away from this
    // linear estimate. Continue just far enough to meet the actual cap.
    const distance=Math.sqrt(nearSegment(u,end,a,c,b,d))
    if(distance>p.half-.077){
      const blend=1-(p.half-.077)/distance
      end+=(depth-end)*blend
      u+=(lateral-u)*blend
      if(end>22.24||Math.abs(u)>end*.565)return
    }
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
  const inside=(x,z)=>within(m.r[1],x-m.s.x,z-m.s.z,.1)&&
    !(p.unit?.lobby&&insideArcade(m,x,z,.013,world))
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

// A regular row of tagged homes may face a public walk, a lane at
// right angles to the house or the end of a shared driveway. These are
// short inferred private walks, never new kerb crossings or rights of way.
// Start on each actual bottom tread and require a continuous clear route.
export function terraceWalks(world,m,f,lines){
  const {cx,cz,nx,nz,w}=f.front
  const toes=f.units.map(({steps:s})=>[s.x,s.depth+s.count*s.run])
  const walls=lines.filter(l=>l.k>=4&&l.k<=10)
  const point=(u,v)=>[cx+nz*u+nx*v,cz-nx*u+nz*v]
  function leg(a,b,way,half=.552){
    const [ax,az]=point(...a),[bx,bz]=point(...b)
    const p={ax,az,bx,bz,half,row:m.id,drive:false,joined:true,driveTone:1,way}
    const length=Math.hypot(bx-ax,bz-az)
    if(length<.12||Math.abs(world.terrain(ax,az)-world.terrain(bx,bz))>.12+.19*length)return
    if(!unblocked(world,m,p))return
    const count=Math.ceil(length/.45)
    for(const wall of walls)for(let i=0;i<=count;i++){
      const x=ax+(bx-ax)*i/count,z=az+(bz-az)*i/count
      if(nearSegment(x,z,wall.ax,wall.az,wall.bx,wall.bz)<(half+.14)**2)return
    }
    return p
  }

  // Intersect each entry with its own surveyed footway chord. A path
  // shared by adjacent units can bend around a stop or a crossing.
  const direct=toes.map(([u,v])=>{
    const [x,z]=point(u,v)
    for(const q of candidates(world,x,z,nx,nz,false)){
      if(!q.walk||q.end>12||Math.abs(q.u)>.41)continue
      const p=leg([u,v],[u+q.u,v+q.end],q.id)
      if(p)return p
    }
  })
  if(direct.some(Boolean))return direct.filter(Boolean)

  // On an internal court, run along the public edge of the private
  // gardens. Allow one parking-bay depth for a perpendicular lane.
  // A driveway which stops near the end wall gets its own short return.
  const ends=[1,-1].map(sign=>{
    const [x,z]=point(sign*w*.5,3.5)
    const hit=world.roadAt(x,z,7,r=>(r.k===9||r.k===21)&&!(r.flags&86)&&r.speed<=50,true)
    if(!hit)return
    const {road:r}=hit
    const u=(hit.x-cx)*nz-(hit.z-cz)*nx,v=(hit.x-cx)*nx+(hit.z-cz)*nz
    const angle=r.tx*nx+r.tz*nz
    if(sign*u<w*.5-.18)return
    if(Math.abs(angle)>.92){
      const depth=5.35
      const t=hit.t+(depth-v)/angle
      if(t<0||t>r.len)return
      const station=u+(t-hit.t)*(r.tx*nz-r.tz*nx)-sign*(r.half-.19)/Math.abs(angle)
      return {r,sign,station,depth,d:hit.d}
    }
    if(Math.abs(angle)>.22||!vehicleAccess(r)||Math.min(hit.t,r.len-hit.t)>.05||v<.35)return
    const station=u+sign*.48
    const depth=clamp(v+r.half+1.08,2.55,4.4)
    return {r,sign,station,depth,d:hit.d,bend:[station,v]}
  }).filter(Boolean).sort((a,b)=>a.d-b.d)
  for(const {r,sign,station,depth,bend} of ends){
    if(toes.some(t=>t[1]>depth-.72))continue
    const start=sign>0?toes[0][0]:toes.at(-1)[0]
    const end=[station,depth]
    const paths=[leg([start-sign*.35,depth],end,r.id,.622)]
    if(bend)paths.push(leg(end,bend,r.id,.622))
    for(const t of toes)paths.push(leg(t,[t[0],depth],r.id))
    if(paths.every(Boolean))return paths
  }
  return []
}


function connect(world,m,q,opening,drive){
  const {cx,cz,nx,nz}=q.e
  const {x,w}=opening
  const ax=cx+x*nz,az=cz-x*nx
  const half=Math.min(q.w*.5-Math.abs(x)-.042,drive?
    clamp(w*.5+.125,1.27,2.51):q.lobby?w*.5+.18:clamp(w*.5+.135,.567,.712))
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


// The two strips from each doorway and its garage often leave no
// room for planting between them. Join their measured facing edges on
// a short, shared lane. Wider garden beds and tree positions stay open.
function linkPads(world,paths){
  for(const p of paths){
    if(!p.joined||p.walk||!p.way||p.gap>5.64)continue
    const {nx,nz}=p.unit.e
    const side=(x,z)=>(x-p.ax)*nz-(z-p.az)*nx
    const depth=(x,z)=>(x-p.ax)*nx+(z-p.az)*nz
    const a=side(p.bx,p.bz),b=depth(p.bx,p.bz)
    if(b<.125||Math.abs(a)>b*.22)continue
    for(const q of paths){
      if(q.way!==p.way||q.walk||!q.joined||q.gap>5.64)continue
      if(q===p||!p.unit.garage&&!q.unit.garage)continue
      if(q.unit.e.nx*nx+q.unit.e.nz*nz<.983)continue
      const x=side(q.ax,q.az),y=depth(q.ax,q.az)
      if(x<.327||x>5.334||Math.abs(y)>.341)continue
      const c=side(q.bx,q.bz),d=depth(q.bx,q.bz)
      if(d-y<.125||Math.abs(c-x)>(d-y)*.22)continue
      const start=x-p.half-q.half,end=c-a-p.half-q.half
      const run=Math.min(b,d)
      const max=run<1.59?2.74:run<2.63?1.29:1.032
      if(Math.max(start,end)>max||Math.max(start,end)<-.021||Math.min(start,end)<-.41)continue
      const l=p.half-.088,r=q.half-.088
      const ax=p.ax+nz*l,az=p.az-nx*l,cx=q.ax-nz*r,cz=q.az+nx*r
      const bx=p.bx+nz*l,bz=p.bz-nx*l,dx=q.bx-nz*r,dz=q.bz+nx*r
      const half=Math.max(.1,start*.5,end*.5)
      if(trunkInPath((ax+cx)*.5,(az+cz)*.5,(bx+dx)*.5,(bz+dz)*.5,half,world))continue
      const quad=[[ax-nx*.091,az-nz*.091],[cx-nx*.091,cz-nz*.091],
        [dx+nx*.194,dz+nz*.194],[bx+nx*.194,bz+nz*.194]]
      ;(p.links??=[]).push(quad)
    }
  }
}

export function* terraceLips(b,paths){
  for(const path of paths){
    if(!path.links)continue
    for(const points of path.links)yield points
  }
}


// The courtyard side is usually the public-facing side. Preserve each
// actual parcel taper, the width of its slider and the offset of the gate.
function gardenWalk(world,m,plan,paths){
  const {q,gate,depth,opening,slide,leftDepth,rightDepth,lo,hi}=plan
  const {nx,nz,cx,cz}=q.e
  const x=(u,v)=>cx+nz*u+nx*v,z=(u,v)=>cz-nx*u+nz*v
  const point=(u,v)=>({ax:x(u,v),az:z(u,v)})
  const end=(u,v)=>({bx:x(u,v),bz:z(u,v)})
  const width=(opening-.08)*.5
  const path={drive:false,joined:true,row:m.id,unit:q,patio:plan}
  const at=u=>leftDepth+(u-lo)*(rightDepth-leftDepth)/(hi-lo)
  const side=Math.min((slide.r-slide.l)*.5+.14,hi-slide.x-.073,slide.x-lo-.073)
  const span=Math.min(1.295,at(slide.x-side)-.127,at(slide.x+side)-.127)
  const slab={...path,...point(slide.x,0),...end(slide.x,span),half:side,slot:slide,gap:span}
  // A tree may stand just outside the narrower public walking line.
  // Keep the entrance usable and reduce only the extra patio width.
  while(slab.half>width&&trunkInPath(slab.ax,slab.az,slab.bx,slab.bz,slab.half,world))
    slab.half=Math.max(width,slab.half-.111)
  if(span>.297&&slab.half>.396&&unblocked(world,m,slab))paths.push(slab)
  const inside=paths.at(-1)===slab?span-.104:0
  const throat={...path,...point(gate,inside),...end(gate,depth+.117),half:width,gate:true}
  if(unblocked(world,m,throat))paths.push(throat)
  const {ax,az}=point(gate,depth)
  for(const target of candidates(world,ax,az,nx,nz,false)){
    const {u,end:run,gap,id,walk}=target
    if(!walk||run>7.25)continue
    const p={...path,ax,az,...end(gate+u,depth+run),half:width,gap,walk,way:id}
    if(!unblocked(world,m,p))continue
    paths.push(p)
    break
  }
}

// The main lobby uses the same fitted wall, address and crossfall as
// its door and glass. Never assume a commercial frontage for a block
// of flats, or add a second path to a measured terrace.
export function lobbyCandidate(r){
  // Whitaker Place has surveyed steps and a shared lower court.
  if(r[0]===3919586||r[0]===3919904||r[0]===3919900)return false
  // Eden View uses a measured shopfront, raised gallery and garage entries.
  if(r[0]===4022101||r[0]===4023999)return false
  const k=r[6]
  return r[15]!==false&&(k===3||(k===4||k===5)&&/apartments|residences|terraces|hotel/i.test(r[9]))&&
    (r[3]>=57||r[10]?.some(a=>a[0]>=57))
}
const lobbies=new WeakMap()
export function lobbyApproach(world,m,door){
  const {e,t,w,grade}=door
  const q={e,w:e.w,limit:1.441,y:grade+.149,lobby:door,door:{x:t,w}}
  return connect(world,m,q,q.door,false)
}

export function lobbyLinks(world,m){
  const prev=lobbies.get(m)
  if(prev?.world===world)return prev.paths
  const paths=[]
  for(const door of lobbyEntries(world,m)){
    const {w,x:ax,z:az,nx,nz}=door
    const path=lobbyApproach(world,m,door)
    const p=path||{ax,az,bx:ax+nx*.261,bz:az+nz*.261,half:w*.5+.12,
      joined:true,drive:false,row:m.id,maskOnly:true}
    p.lobby={door,m}
    paths.push(p)
  }
  lobbies.set(m,{world,paths})
  return paths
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
  linkPads(world,paths)
  for(const plan of patioPlan(world,m))gardenWalk(world,m,plan,paths)
  saved.set(plans,paths)
  return paths
}

// Store the exact finished heights on the same spatial index used by
// the sloped front gardens. A driveway or public walk never gains a step.
function stoop(b,p){
  const {unit:q,ax:x,az:z}=p
  const {nx:tx,nz:tz,yaw}=q.e
  const half=Math.min(p.half-.013,q.w*.5-Math.abs((p.slot||q.door).x)-.112)
  if(half<.336)return
  const room=Math.min(1.44,q.limit-.038,p.gap-.043)
  if(room<.142)return
  const h=(v,u=0)=>groundAt(b,x+tx*v+tz*u,z+tz*v-tx*u)+.132
  const top=q.y-.017
  let landing=Math.min(.525,room)
  if(top-h(landing)<.04)return
  let count=1,end=landing
  for(;count<4&&top-h(end)>.179*count&&room-end>.23;count++)end=Math.min(room,end+.283)
  let rise=(top-h(end))/count
  // On a steep fall-away a full 525 mm landing can use most of the
  // available drop. Check a shorter flight of equal treads instead.
  if(rise>.238&&room>.446){
    for(let n=3;n<=7;n++){
      const pitch=Math.min(.276,room/n)
      if(pitch<.17)break
      const depth=pitch*n,r=(top-h(depth))/n
      if(r>.235||r<.061)continue
      let clear=true
      for(let j=0;j<n;j++){
        if(top-r*j<h((j+.5)*pitch)+.012){clear=false;break}
      }
      if(!clear)continue
      landing=pitch
      count=n
      end=depth
      rise=r
      break
    }
  }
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
  for(const p of paths)if(p.unit&&!p.drive&&(!p.patio||p.slot)&&b.covers(p.ax,p.az)){
    if(p.lobby&&lobbyStairs(b,p,paths))continue
    stoop(b,p)
  }
}
