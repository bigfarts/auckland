// Fixed public furniture. Keep the sightline and walking strip in front
// of each piece, not just the centre point of a cabinet or cycle stand.
// Auckland Transport TDM, Footpaths and the public realm ``5.2–5.4.
import {clamp,nearSegment} from './world.js'
import {sealDistance} from './road-footprint.js'
import {insideArcade} from './architecture-walk.js'
import {parkingSurface} from './parking-surface.js'
import {bayFrame} from './parking-bay.js'
import {nearPrinces,princesStalls} from './streetscape-princes.js'
import {accessPaths,forecourtBays,usableRoad,vehicleAccess,vergeLanes} from './streetscape-access.js'
import {restoredWalks} from './streetscape-walkway.js'
import {groundAt} from './streetscape-height.js'
import {galleryClearance} from './streetscape-cover.js'
import {closest,survey} from './streetscape-survey.js'
import {nearLynn,lynnLocal} from './streetscape-lynn.js'
import {trackNear} from './streetscape-track-grade.js'
import {beachFixture} from './coastal-boardwalk-level.js'
import {inLibraryCourt} from './streetscape-campus-paving.js'
import {libraryTerrace} from './streetscape-lorne.js'
import {campbellKeepClear} from './architecture-campbell-plan.js'

// Width, depth, greatest height, available movement, ground tolerance.
// Bike racks can fall back to one hoop, or one hoop without an extended
// parking envelope. The measured stand has priority over a parked bike.
const sizes={
  20:[.176,.176,1.28,.536,.138],
  22:[1.747,.574,.98,2.685,.195],
  23:[.589,.558,1.08,2.141,.133],
  24:[.666,.642,1.42,2.43,.137],
  25:[1.038,.916,2.33,2.453,.146],
  26:[.46,.46,1.12,1.94,.126],
  27:[3.643,1.778,2.69,2.26,.154],
  29:[1.885,1.644,1.237,2.82,.17],
  32:[.589,.558,1.08,2.139,.133],
  34:[.725,.574,1.79,2.278,.157],
  40:[.165,.165,6.43,.654,.13],
  45:[.932,.456,1.347,1.714,.136],
  55:[.442,.368,.05,.627,.083],
  56:[.526,.408,1.769,2.187,.123]
}
const compact=[[1.885,.811,1.237,2.595,.17],[.998,.211,.81,1.92,.172]]
const d2=(e,p)=>(e.x-p.x)**2+(e.z-p.z)**2
const gap=(e,p)=>nearSegment(p.x,p.z,e.ax,e.az,e.bx,e.bz)
const amenity=k=>k===20||k===55
const inside=(b,p,r)=>Math.abs(b.cx-p.x)<b.size*.5+r&&Math.abs(b.cz-p.z)<b.size*.5+r

function locked(p){
  const {x,z,k}=p
  if(k!==22)return
  // Radial seating faces the Albert Park fountain. The two courtyard
  // rows in the Wintergardens are parallel to the central pool.
  if(Math.hypot(x-1617.15,z+642.8)<23.6)return Math.atan2(1617.15-x,-642.8-z)
  if(Math.hypot(x-2146.9,z-437.6)<16)return .464+((x-2146.9)*.447+(z-437.6)*.894<0?0:Math.PI)
}

// Rectangle/capsule separation. An endpoint-only test lets a short
// crossing route slice between the legs of a seat on a corner.
function touches(q,e,d){
  const ax=e.ax-q.x,az=e.az-q.z,bx=e.bx-q.x,bz=e.bz-q.z
  const x=ax+bx,z=az+bz,u=bx-ax,v=bz-az
  if(Math.abs(x*q.tx+z*q.tz)>2*(d+q.w)+Math.abs(u*q.tx+v*q.tz))return false
  if(Math.abs(x*q.nx+z*q.nz)>2*(d+q.d)+Math.abs(u*q.nx+v*q.nz))return false
  return Math.abs(ax*v-az*u)<=q.w*Math.abs(q.tx*v-q.tz*u)+q.d*Math.abs(q.nx*v-q.nz*u)+d*Math.hypot(u,v)
}
function obstacle(q,p,r){
  const x=p.x-q.x,z=p.z-q.z
  const a=Math.max(0,Math.abs(x*q.tx+z*q.tz)-q.w)
  const d=Math.max(0,Math.abs(x*q.nx+z*q.nz)-q.d)
  return a*a+d*d<r*r
}
function separate(a,b){
  const dx=a.x-b.x,dz=a.z-b.z
  const c=Math.abs(a.tx*b.tx+a.tz*b.tz),s=Math.abs(a.tx*b.nx+a.tz*b.nz)
  return Math.abs(dx*a.tx+dz*a.tz)>a.w+b.w*c+b.d*s+.121||
    Math.abs(dx*a.nx+dz*a.nz)>a.d+b.d*c+b.w*s+.121
}
export function furnitureConflict(a,b){
  return d2(a,b)<(a.radius+b.radius+.125)**2&&!separate(a,b)&&!separate(b,a)
}

function context(b,all){
  const w=b.region
  const paths=accessPaths(b,7)
  const posts=[]
  for(const v of all.signs||all.posts||[])posts.push({p:v,r:.251})
  for(const v of all.columns||[])posts.push({p:v,r:.289})
  for(const v of all.stops||[]){
    posts.push({p:v,r:.411})
    if(v.shelter)paths.push({ax:v.centreX-v.tx*1.741,az:v.centreZ-v.tz*1.741,
      bx:v.centreX+v.tx*1.741,bz:v.centreZ+v.tz*1.741,half:v.compact?.48:.76})
  }
  for(const a of all.points)if([1,3,4,15,16].includes(a.k))posts.push({p:a,r:a.k===16?1.587:.318})
  for(const t of w.trees(b.cx,b.cz,b.size*.5+12))if(t.h>1.823)
    posts.push({p:t,r:clamp(.041*t.h,.156,.692)+.114})
  return {w,b,all,paths,posts,fitted:[]}
}
function nearSite(ctx,p){
  const {w}=ctx
  const lanes=[]
  let path,road
  function lane(e,rad,walk){
    const d=gap(e,p)
    if(d<(rad+5)**2)lanes.push({e,rad})
    if(walk&&d<(path?.d??36))path={d,e}
  }
  for(const e of w.segments(p.x,p.z,13)){
    if(e.flags&6)continue
    const d=gap(e,p)
    if(d>(e.half+13)**2)continue
    if(usableRoad(e)||e.k===2||e.k===16){
      if(d<(road?.d??441))road={d,e}
      lane(e,e.half+.127,false)
      if(!amenity(p.k)&&e.flags&768)for(const a of vergeLanes(e))lane(a,.689,true)
    }else if(vehicleAccess(e))lane(e,e.half+.13,false)
    else if(!amenity(p.k)&&(e.k>=10&&e.k<=14||e.k===17)){
      const passage=e.k===11||e.k===17?e.half+.139:.694
      lane(e,passage,true)
      if(e.k===12)for(const a of restoredWalks(w,e))lane(a,passage,true)
    }
  }
  for(const a of ctx.paths)lane(a,a.half+.132,false)
  for(const a of ctx.all.lines||[])if(a.k>=4&&a.k<=8)lane(a,a.k===7?.603:.187,false)
  const posts=ctx.posts.filter(q=>d2(q.p,p)<(q.r+5)**2)
  const anchors=ctx.fitted.filter(q=>d2(q,p)<(q.radius+5)**2)
  if(p.k===56)meterBays(w,p,anchors)
  return {lanes,posts,anchors,path,road}
}

// Road access checks use the painted seal. A mapped car park may have
// surface bays on the other side of it. Keep these clear whether a car
// happens to be in the bay or not, even across 60 m streaming seams.
function meterBays(region,p,anchors){
  const {x,z}=p
  function add({x,z,tx,tz},length,width){
    const w=length*.5,d=width*.5,radius=Math.hypot(w,d)
    if(!Number.isFinite(tx+tz)||d2(p,{x,z})>(radius+4)**2)return
    anchors.push({x,z,tx,tz,nx:-tz,nz:tx,w,d,radius})
  }
  for(const s of region.near(x,z,14)){
    const {areas}=parkingSurface(s)
    for(let i=0;i<areas.length;i++){
      if(areas[i]!==2)continue
      const ring=s.a[i][2]
      if(ring.length!==10||Math.abs(s.x+.1*ring[0]-x)>15||Math.abs(s.z+.1*ring[1]-z)>15)continue
      const a=bayFrame(s,ring)
      add(a,a.length,a.width)
    }
  }
  for(const a of forecourtBays(region,x,z,8))add(a,a.depth,a.width)
  if(nearPrinces(x,z,10))for(const a of princesStalls())add({x:a.x,z:a.z,tx:a.dx,tz:a.dz},5.36,2.44)
}

function frame(p,e){
  const dx=e.bx-e.ax,dz=e.bz-e.az
  const len=Math.hypot(dx,dz)||1
  const tx=dx/len,tz=dz/len
  const side=(p.x-e.ax)*tz-(p.z-e.az)*tx
  const sign=Math.sign(side)||1
  return {yaw:Math.atan2(-tz*sign,tx*sign),dist:Math.abs(side)}
}
function fits(ctx,zone,q,limits){
  for(const {e,rad} of zone.lanes)if(touches(q,e,rad))return false
  for(const {p,r} of zone.posts)if(obstacle(q,p,r))return false
  for(const a of zone.anchors)if(furnitureConflict(a,q))return false
  const {w,b}=ctx,{x,z}=q
  if(libraryTerrace(x,z,q.radius)||campbellKeepClear(x,z,q.radius))return false
  if(x>2435&&x<2524&&z>365&&z<435)return false
  if(sealDistance(w,x,z,2.44)<Math.min(q.w,q.d)+.189)return false
  const y=groundAt(b,x,z)
  if(y<.14||w.motorways?.obscures(x,z,y,q.h,q.radius+.23))return false
  if(trackNear(w,x,z,q.radius+1.951,y))return false
  const deck=w.bridges?.at(x,z,y,null,.442)
  if(deck&&deck.height-y<q.h+.516)return false
  const probes=q.w>.4?[-1,0,1]:[-1,1]
  const grade=q.h>2.16
  let floor=y,high=y
  function free(u,v){
    if(sealDistance(w,u,v,.512)<.189)return false
    const include=m=>grade||![3,4,5,6,11].includes(m.r[6])||!insideArcade(m,u,v,.197,w)
    if(w.blocked(u,v,.197,include))return false
    const g=groundAt(b,u,v)
    if(!Number.isFinite(g)||Math.abs(g-y)>limits[4])return false
    floor=Math.min(g,floor)
    high=Math.max(g,high)
    return !grade||galleryClearance(ctx,u,v)>g+q.h+.273
  }
  if(!free(x,z))return false
  for(const t of probes)for(const d of [-1,1]){
    const u=x+q.tx*t*q.w+q.nx*d*q.d,v=z+q.tz*t*q.w+q.nz*d*q.d
    if(!free(u,v))return false
  }
  q.y=y+.132
  q.low=floor-y
  q.high=high-y
  return q.p.k!==56||meterSide(ctx,zone,q)
}
// A machine at the outer edge of the footpath faces the walking strip.
// Leave space to reach the controls without standing in a traffic lane.
function meterSide(ctx,zone,q){
  const w=ctx.w
  function clearance(sign){
    const p={x:q.x+.814*sign*q.nx,z:q.z+.814*sign*q.nz}
    const {x,z}=p
    const kerb=sealDistance(w,x,z,2.12)
    if(kerb<.38||w.blocked(x,z,.338,m=>!insideArcade(m,x,z,.338,w)))return -1
    if(zone.posts.some(e=>d2(e.p,p)<(e.r+.343)**2))return -1
    if(zone.anchors.some(a=>obstacle(a,p,.344)))return -1
    if(ctx.all.lines?.some(e=>e.k>=4&&e.k<=8&&gap(e,p)<.203))return -1
    if(Math.abs(groundAt(ctx.b,x,z)+.132-q.y)>.148)return -1
    return kerb+(zone.path?3/(.72+gap(zone.path.e,p)):0)
  }
  const front=clearance(1),back=clearance(-1)
  if(front<0&&back<0)return false
  if(back>front){
    q.yaw+=Math.PI
    q.tx=-q.tx;q.tz=-q.tz;q.nx=-q.nx;q.nz=-q.nz
  }
  return true
}
// Two surveyed seats set out side by side sometimes differ by nearly a
// metre along the normal to the walk. Centre them on one line when
// possible, leaving both original clearances and the walking strip intact.
function alignPair(ctx,q){
  const p=q.p
  if(p.k!==22||locked(p)!==undefined)return
  const a=ctx.fitted.find(a=>a.p.k===22&&!a.paired&&d2(a.p,p)<2.39**2&&d2(a.p,p)>1.46**2&&
    q.tx*a.tx+q.tz*a.tz>.997&&locked(a.p)===undefined)
  if(!a)return
  const {tx,tz,nx,nz}=q,dx=q.x-a.x,dz=q.z-a.z
  const side=dx*tx+dz*tz,depth=dx*nx+dz*nz
  if(Math.abs(side)<1.185||Math.abs(depth)>1.211||Math.abs(depth)<.069)return
  const gap=Math.max(.99,Math.abs(side)*.5)*Math.sign(side)
  const local={...ctx,fitted:ctx.fitted.filter(item=>item!==a)}
  const zone=nearSite(local,p),first=nearSite(local,a.p)
  for(const shift of [0,.179,-.179,.349,-.349]){
    const cx=(a.x+q.x)*.5+nx*shift,cz=(a.z+q.z)*.5+nz*shift
    const before={...a,tx,tz,nx,nz,yaw:q.yaw,x:cx-gap*tx,z:cz-gap*tz,paired:true}
    const after={...q,x:cx+gap*tx,z:cz+gap*tz,paired:true}
    if(d2(before,a.p)>1.42**2||d2(after,p)>1.42**2)continue
    if(!fits(ctx,first,before,sizes[22])||!fits(ctx,zone,after,sizes[22]))continue
    Object.assign(a,before);Object.assign(q,after)
    return
  }
}
function fit(ctx,p){
  // The source point for this Albert Park seat is on open grass.
  // The bench and hard surface returns lie at the public walk instead.
  const site=p.k===22&&Math.hypot(p.x-1608.6,p.z+725.6)<.08?
    {...p,x:1609.45,z:-727.39}:p
  const zone=nearSite(ctx,site)
  if(p.k===56&&!zone.path&&(!zone.road||zone.road.d>196)&&!(p.area&&ctx.w.zone(p.x,p.z)===7))return
  const fixed=locked(p)
  const route=zone.path?.d<16?zone.path:zone.road||zone.path
  let basis=route?frame(site,route.e):{yaw:0}
  if(fixed!==undefined)basis={yaw:fixed}
  const options=p.k===29?[sizes[29],...compact]:[sizes[p.k]]
  let best,min=Infinity
  for(let choice=0;choice<options.length;choice++){
    const limits=options[choice],w=limits[0]*.5,d=limits[1]*.5
    const radius=Math.hypot(w,d),h=p.k===40?p.h||limits[2]:limits[2]
    const max=fixed===undefined?limits[3]:0
    const extra=choice===2?1.853:choice*.756
    if(min<=extra)break
    const offsets=[[0,0]]
    if(max>0){
      if(route){
        const offset=(route===zone.path?Math.min(1.4,Math.max(route.e.half,.743)):route.e.half+.337)+d
        offsets.push([0,basis.dist-offset])
      }
      // Move to the same-side furnishing zone. Allow a correction
      // along the street for projecting walls and driveway transitions.
      for(const distance of [.286,.593,.994,1.428,1.987,2.446]){
        if(distance>max)break
        for(const sign of [-1,1]){
          offsets.push([0,distance*sign],[distance*sign,0])
          for(const a of [-1,1])offsets.push([distance*.641*a,distance*.729*sign])
        }
      }
    }
    if(p.k===56){
      // Short shifts keep a machine beside its original parking bay
      // while clearing a pole, a tree well or an uneven kerb.
      for(const side of [-1,1])for(const u of [-1.016,-.513,.513,1.016])
        for(const d of [.388,.838,1.453])offsets.push([side*d,u])
    }
    const angles=[basis.yaw]
    if(fixed===undefined&&p.k!==20&&p.k!==55){
      if(zone.road&&route!==zone.road){
        const a=frame(p,zone.road.e).yaw
        if(Math.abs(Math.cos(a-basis.yaw))<.991)angles.push(a)
      }
      if(p.k===22&&!route){
        const w=ctx.w,x=p.x,z=p.z
        const dx=w.terrain(x+.7,z)-w.terrain(x-.7,z),dz=w.terrain(x,z+.7)-w.terrain(x,z-.7)
        if(Math.hypot(dx,dz)>.081)angles.unshift(Math.atan2(-dx,-dz))
      }
    }
    for(const [index,yaw] of angles.entries()){
      const tx=Math.cos(yaw),tz=-Math.sin(yaw),nx=-tz,nz=tx
      for(const [t,u] of offsets){
        if(t*t+u*u>max*max)continue
        const cost=Math.hypot(t,u)+Math.abs(t)*.178+Math.max(0,u)*.023+index*.361+extra
        if(cost>=min)continue
        const x=site.x+tx*t+nx*u,z=site.z+tz*t+nz*u
        const q={p,x,z,w,d,h,radius,yaw,tx,tz,nx,nz,choice}
        if(fits(ctx,zone,q,limits)){best=q;min=cost}
      }
    }
  }
  if(best){alignPair(ctx,best);ctx.fitted.push(best)}
}

export function fittedFurniture(b,all){
  const picks=[]
  for(const p of all.points){
    if(!sizes[p.k]||b.level&&p.k!==27||!inside(b,p,7))continue
    if(beachFixture(p))continue
    // Same flagstaff as the surveyed Albert Park ensemble.
    if(p.k===40&&Math.hypot(p.x-1594.2,p.z+722.8)<.08)continue
    // The Paerātā western stands are fixed to the station's own plinth.
    // A second pair on the lower terrain would straddle the fare fence.
    if(p.k===29&&Math.abs(p.x-12507.2)<.08&&Math.abs(p.z-33478.2)<.08)continue
    if((p.k===22||p.k===23||p.k===32)&&inLibraryCourt(p.x,p.z))continue
    if(p.k===27&&closest(all.points,p.x,p.z,12,a=>a.k===3))continue
    if(p.k===22&&nearLynn(p.x,p.z)){
      // The seat and its planter share a single footing on the plaza.
      const [u,v]=lynnLocal(p.x,p.z)
      if(u> -178.7&&u< -159&&v> -24.1&&v< -21)continue
    }
    picks.push(p)
  }
  if(!picks.length)return []
  picks.sort((a,b)=>a.k-b.k||a.x-b.x||a.z-b.z)
  const ctx=context(b,all.lines?all:survey(b,13))
  for(const p of picks)fit(ctx,p)
  return ctx.fitted
}
