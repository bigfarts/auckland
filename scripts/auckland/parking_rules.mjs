// Offline geometry checks for measured surface spaces. Every dimension
// below is in metres in the local NZTM frame used by the district worker.
import chassis from '../../src/auckland/chassis.json' with {type:'json'}
import {within,nearSegment,hash,noise} from '../../src/auckland/world.js'
import {groundAt} from '../../src/auckland/streetscape-height.js'
import {halfLength,lengthOf} from '../../src/auckland/fleet.js'
import {bayCar,bayFrame,bayPose} from '../../src/auckland/parking-bay.js'
import {parkingBeds,parkingDistance} from '../../src/auckland/vegetation-parking-beds.js'
import {PlantingSite,resolvedTrees} from '../../src/auckland/vegetation-sites.js'
import {trunkSize} from '../../src/auckland/vegetation-species.js'
import {trunkInPath} from '../../src/auckland/vegetation-measured.js'
import {accessPaths,forecourts,forecourtBays,vergeLanes} from '../../src/auckland/streetscape-access.js'
import {restoredWalks} from '../../src/auckland/streetscape-walkway.js'
import {underCanopy} from '../../src/auckland/streetscape-cover.js'
import {nearPrinces} from '../../src/auckland/streetscape-princes.js'
import {withinAirport} from '../../src/auckland/airport-plan.js'
import {pavedApron} from '../../src/auckland/quay-profile.js'

export function body(car){
  const [id,kind,x,y,z,yaw,pitch,bank]=car
  const tx=Math.sin(yaw),tz=Math.cos(yaw),scale=lengthOf(id,kind)/chassis[kind].length
  return {id,kind,x,y,z,tx,tz,d:halfLength(kind),w:1.046,bank,slope:Math.tan(pitch),
    height:chassis[kind].height*scale+.083}
}

export function overlaps(a,b,margin=.04){
  const x=b.x-a.x,z=b.z-a.z
  const u=Math.abs(a.tx*b.tx+a.tz*b.tz),v=Math.abs(a.tx*b.tz-a.tz*b.tx)
  if(Math.abs(z*a.tx-x*a.tz)>=a.w+u*b.w+b.d*v+margin||
     Math.abs(z*b.tx-x*b.tz)>=b.w+u*a.w+a.d*v+margin)return false
  return Math.abs(x*a.tx+z*a.tz)<a.d+b.d*u+b.w*v+margin&&
    Math.abs(x*b.tx+z*b.tz)<b.d+a.d*u+a.w*v+margin
}

export function touches(a,r,margin=.016){
  const x=(r.ax-a.x)*a.tz-(r.az-a.z)*a.tx,y=(r.ax-a.x)*a.tx+(r.az-a.z)*a.tz
  const u=(r.bx-a.x)*a.tz-(r.bz-a.z)*a.tx,v=(r.bx-a.x)*a.tx+(r.bz-a.z)*a.tz
  const {d,w}=a,m=r.half+margin
  if(Math.max(y,v)<=-d-m||Math.min(y,v)>=d+m||Math.max(x,u)<=-w-m||Math.min(x,u)>=w+m)return false
  const dx=u-x,dz=v-y
  if(Math.abs(x*dz-y*dx)>Math.abs(dx)*d+Math.abs(dz)*w+m*Math.hypot(dx,dz))return false
  for(const [s,t] of [[x,y],[u,v]]){
    if(Math.max(Math.abs(s)-w,Math.abs(t)-d)<=0)return true
    if(Math.max(0,Math.abs(s)-w)**2+Math.max(0,Math.abs(t)-d)**2<m*m)return true
  }
  if(((x>=-w&&x<=w)||(u>=-w&&u<=w)||x*u<0)&&
    ((y>=-d&&y<=d)||(v>=-d&&v<=d)||y*v<0)&&
    Math.abs(x*dz-y*dx)<=Math.abs(dx)*d+Math.abs(dz)*w)return true
  for(const c of [-w,w])for(const t of [-d,d])if(nearSegment(c,t,x,y,u,v)<m*m)return true
  return false
}

export function inSpace(s,p,pose){
  const {tx,tz,kind,id,x,z,scale}=pose
  const model=chassis[kind]
  const u=x-s.x,v=z-s.z
  // OSM supplies four edges but the markings are the two long edges.
  // Keep tyres inside that polygon and the complete body between the
  // extended divider lines. At the open ends allow a bumper to project
  // up to .238 m on its axis. This handles skewed bays, where a strict
  // four-corner test wrongly removes almost every angled space.
  for(const side of [-1,1])for(const axle of model.axles){
    const c=model.track*scale*side,t=axle*scale
    if(!within(p,u+c*tz+t*tx,v-c*tx+t*tz,.1))return false
  }
  const w=1.005,d=lengthOf(id,kind)*.5
  const edge=(p[2]-p[0])**2+(p[3]-p[1])**2>(p[4]-p[2])**2+(p[5]-p[3])**2?0:2
  for(let j=0;j<8;j+=2){
    const a=u-p[j]*.1,b=v-p[j+1]*.1
    const dx=(p[j+2]-p[j])*.1,dz=(p[j+3]-p[j+1])*.1
    const parallel=Math.abs(dx*tx+dz*tz),across=Math.abs(dx*tz-dz*tx)
    const dist=Math.abs(a*dz-b*dx)
    if((j&2)===edge){
      if(dist<parallel*w+across*d)return false
    }else if(dist<across*(d-.238))return false
  }
  return true
}

// Align most cars towards the closed end, using the nearest aisle at
// each end to distinguish opposing rows. Some drivers back in.
function direction(world,{x,z,tx,tz}){
  const gap=t=>{
    const r=world.roadAt(x+t*tx,z+t*tz,11,a=>!(a.flags&6)&&(a.k===21||a.k>=3&&a.k<=9))
    return r?r.d-r.road.half:11
  }
  const delta=gap(4.4)-gap(-4.4)
  const negative=Math.abs(delta)>.46?delta<0:tz<0
  return negative!==(noise(x,z,9938)<.238)?8:0
}
const low=[0,2,4,4,2,0,4,2,0,4,0,2,3]
const high=[3,1,5,3,6,1,3,5,3,1,6,3,1]
const fleet=[0,1,2,3,4,5,0,6,4,2,3,4,1,3,5,2,0,3]
export function* fits(s,p,b,colour,roof){
  const frame=bayFrame(s,p)
  if(frame.length<3.646||frame.width<2)return
  const {x,z}=frame
  const flags=(colour<<4)|direction(b.region,frame)
  const kinds=roof>=17?high:roof>0&&roof<15?low:fleet
  const h=hash(x,z,8271)
  const first=kinds[h%kinds.length]
  const order=new Set([first,...(h&2?[3,0,4]:[4,0,3]),...((roof>=17||h&4)?[5,2]:[2,5])])
  for(const kind of order){
    for(const small of [0,128]){
      const code=flags|(kind+1)|small
      const pose=bayPose(s,p,code)
      if(inSpace(s,p,pose)){yield {code,pose};break}
    }
  }
  // A curved island may shorten a space at one corner. Use a shorter
  // car and set it back slightly, only within its own surveyed bay.
  for(const delta of [12,-12,21,-21]){
    const kind=(roof>=17||h&4)?5:2
    const code=flags|(kind+1)|128|(delta<<8)
    const pose=bayPose(s,p,code)
    if(inSpace(s,p,pose))yield {code,pose}
  }
}

export function contacts(b,q,strict=true){
  const model=chassis[q.kind],scale=lengthOf(q.id,q.kind)/model.length
  const error=(u,t)=>{
    const x=q.x+q.tx*t+q.tz*u,z=q.z+q.tz*t-q.tx*u
    return groundAt(b,x,z)+.132-q.y-q.slope*t-q.bank*u
  }
  let residual=0
  for(const u of [-1,1])for(const t of model.axles)
    residual=Math.max(residual,Math.abs(error(u*model.track*scale,t*scale)))
  if(!strict)return residual
  let peak=0
  for(const u of [-.932,0,.932])for(const t of [-q.d,0,q.d])peak=Math.max(peak,Math.abs(error(u,t)))
  return {residual,peak}
}

function crosses(q,m){
  const path=m.r[1],u=q.x-m.s.x,v=q.z-m.s.z
  if(within(path,u,v,.1))return true
  for(let i=0,j=path.length-2;i<path.length;j=i,i+=2){
    if(touches(q,{ax:m.s.x+path[i]*.1,az:m.s.z+path[i+1]*.1,
      bx:m.s.x+path[j]*.1,bz:m.s.z+path[j+1]*.1,half:.278}))return true
  }
  return false
}

export function common(b){
  const {region:w,cx,cz}=b,r=b.size*.5+7
  const buildings=[...w.houses(cx,cz,r,true)]
  const paths=accessPaths(b,7)
  const beds=Array.from(parkingBeds(b,6),p=>({...p,d:p.length*.5,w:p.width*.5}))
  const trees=[]
  const site=new PlantingSite(b)
  for(const t of resolvedTrees(site,7)){
    const radius=trunkSize(t)*Math.max(t.rx,t.rz)
    trees.push({x:t.x,z:t.z,r:Math.max(.331,radius||0)})
  }
  const roads=[],walks=[]
  for(const a of w.segments(cx,cz,r+14)){
    if(a.flags&6||a.k>14&&a.k!==17&&a.k!==21)continue
    if(a.k===12)walks.push(...restoredWalks(w,a))
    if(a.k>=10&&a.k<=14)walks.push(a)
    else{
      roads.push(a)
      walks.push(...vergeLanes(a))
    }
  }
  const stalls=Array.from(forecourtBays(w,cx,cz,r),p=>({...p,d:p.depth*.5,w:p.width*.5}))
  const loads=[]
  for(const p of forecourts(w,cx,cz,r+45)){
    if(!p.loading)continue
    loads.push({x:p.cx+p.nx*p.depth*.5,z:p.cz+p.nz*p.depth*.5,
      tx:p.nx,tz:p.nz,d:p.depth*.5,w:p.w*.5})
  }
  return {b,w,buildings,roads,walks,loads,stalls,beds,trees,paths}
}

function island(q,b){
  if(!overlaps(q,b,.179))return false
  if(!b.strip)return true
  // A narrow swale bends around trunks. Its loose bounding rectangle
  // can overlap entire rows. Check the actual profile every 12 cm.
  const {x,z,tx,tz,d,w}=q
  const near=(u,v)=>parkingDistance(b,x+u*tz+v*tx,z-u*tx+v*tz)<.184
  for(const sign of [-1,1]){
    for(let i=0;i<=18;i++)if(near((i/9-1)*w,sign*d))return true
    for(let i=1;i<48;i++)if(near(sign*w,(i/24-1)*d))return true
  }
  return near(0,0)
}

export function conflict(ctx,q){
  const {w}=ctx
  const {x,z,y,d,tx,tz}=q
  if(withinAirport(x,z,9)||nearPrinces(x,z,3)||pavedApron(x,z))return 'special'
  if(w.motorways?.obscures(x,z,y,2.4,3.15))return 'motorway'
  if(ctx.beds.some(b=>island(q,b)))return 'island'
  if(ctx.trees.some(t=>{
    const u=(x-t.x)*tz-(z-t.z)*tx,v=(x-t.x)*tx+(z-t.z)*tz
    return Math.max(0,Math.abs(u)-q.w)**2+Math.max(0,Math.abs(v)-q.d)**2<(t.r+.19)**2
  }))return 'tree'
  if(trunkInPath(x-d*tx,z-d*tz,x+d*tx,z+d*tz,q.w+.14,w))return 'trunk'
  if(ctx.buildings.some(m=>x>=m.a-3.7&&x<=m.c+3.7&&z>=m.b-3.7&&z<=m.d+3.7&&crosses(q,m)))return 'building'
  if(ctx.paths.some(p=>touches(q,p,.132)))return 'access'
  if(ctx.walks.some(p=>touches(q,p,.057)))return 'walk'
  if(ctx.roads.some(p=>touches(q,p,.131)))return 'road'
  if(ctx.loads.some(p=>overlaps(q,p,.241)))return 'loading'
  if(ctx.stalls.some(p=>overlaps(q,p,.241)))return 'forecourt'
  for(const u of [-q.w,0,q.w])for(const t of [-d,-d*.5,0,d*.5,d])
    if(underCanopy(ctx,x+t*tx+u*tz,z+t*tz-u*tx))return 'canopy'
}

export function support(b,pose){
  const car=bayCar(b,pose)
  if(!car)return
  const q=body(car)
  const {residual,peak}=contacts(b,q)
  if(residual>.0365||peak>.0925)return
  return q
}
