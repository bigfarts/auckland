// A corner or a pair of units can have two independent apron mouths.
// The ordinary lot solver only gets one target on the address street.
// Retain its door, walk and title. Check all the vehicle runs first.
import {driveSurvey} from './streetscape-multiple-drive-data.js'
import {laneStamp} from './architecture-plan-stamp.js'
import {walkReading,walkSignature} from './streetscape-entrance-walks.js'
import {meetStreet} from './streetscape-yard-survey.js'
import {trunkInPath} from './vegetation-measured.js'
import {crossesCourt} from './streetscape-courts.js'
import {usableRoad,vehicleAccess} from './streetscape-verge.js'

function clear(w,p,way,blocked){
  const {ax,az,bx,bz,half,kerbHalf=half,slab}=p
  const r=Math.max(half,kerbHalf)
  if(trunkInPath(ax,az,bx,bz,r+.091,w)||crossesCourt(w,p)||blocked(w,{...p,half:r}))return false
  const len=Math.hypot(bx-ax,bz-az),n=Math.ceil(len/.45)
  const tx=(bz-az)/len,tz=(ax-bx)/len
  let prev=w.terrain(ax,az)
  // An apron can terminate against a house. Check a rectangular strip
  // including both edges so a circular endpoint buffer cannot straddle it.
  for(let i=0;i<=n;i++){
    const t=i/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t,h=w.terrain(x,z)
    if(Math.abs(h-prev)>.157||w.roadAt(x,z,r+.19,a=>vehicleAccess(a)||a.id!==way&&usableRoad(a),true))return false
    prev=h
    if(slab){
      const [a,b,c,d]=slab
      const [x,z]=mix(a,b,t),[u,v]=mix(d,c,t)
      for(let k=0;k<=8;k++)if(w.blocked(x+(u-x)*k/8,z+(v-z)*k/8,.084))return false
      continue
    }
    const span=half+(kerbHalf-half)*Math.min(1,t*len/p.kerbRun)
    for(let k=-4;k<=4;k++){
      const side=k*(span-.082)*.25
      if(w.blocked(x+tx*side,z+tz*side,.084))return false
    }
  }
  return true
}

function mix([x,z],[u,v],t=.5){
  return [x+(u-x)*t,z+(v-z)*t]
}

// Fit the paving to the observed private apron. The strip contains
// the whole quad, but only the clipped surface is actually drawn.
// This internal join does not lower a kerb or remove a boundary.
function apronStrip(xy,points){
  const slab=points.map(p=>xy(...p))
  const [a,b,c,d]=slab,[ax,az]=mix(a,d),[bx,bz]=mix(b,c)
  const dx=bx-ax,dz=bz-az
  const half=Math.max(...slab.map(([x,z])=>Math.abs((x-ax)*dz-(z-az)*dx)))/Math.hypot(dx,dz)
  return {ax,az,bx,bz,slab,half,drive:true,fullPaving:true,driveTone:2,
    deck:true,joined:true,enclosed:true,observed:true}
}

export function measuredDrives(w,q,blocked,station){
  const plan=driveSurvey(q.m)
  if(!plan)return
  const {foot:p,drive:g,f,tx,tz,nx,nz}=q
  if(!p||!q.lot||p.joined||p.observed||q.yard||q.observed||q.shared||q.unit||q.lane||
    f.garage||f.wing||f.units||f.court||f.slab||g&&(!g.side||g.observed||g.pad||g.fullPaving||g.driveTone)||
    plan.before!==walkSignature(q))return
  const xy=(u,v)=>[p.bx+tx*u+nx*v,p.bz+tz*u+nz*v]
  const U=(x,z)=>(x-q.x)*tx+(z-q.z)*tz
  const V=(x,z)=>(x-q.x)*nx+(z-q.z)*nz
  const paths=[]
  for(const [way,stamp,u,v,a,c,half,kerbHalf] of plan.lanes){
    const [ax,az]=xy(u,v),[bx,bz]=xy(a,c)
    const path={ax,az,bx,bz,half,kerbHalf,drive:true,joined:false,fullPaving:true,driveTone:2}
    if(!meetStreet(w,path)||Math.hypot(path.bx-bx,path.bz-bz)>.71)return
    const road=w.roadAt(path.bx,path.bz,.63,usableRoad)?.road
    path.kerbRun=Math.hypot(path.bx-ax,path.bz-az)-.54
    if(!road||road.id!==way||laneStamp(road.r)!==stamp||!(road.flags&128)||
      !clear(w,path,way,blocked))return
    if(!paths.length)path.t=station(q.lot,U(ax,az),V(ax,az),U(path.bx,path.bz),V(path.bx,path.bz),q.rim)
    else path.observed=true
    paths.push(path)
  }
  for(const points of plan.aprons||[]){
    const apron=apronStrip(xy,points)
    if(!clear(w,apron,null,blocked))return
    paths.push(apron)
  }
  const [drive,...side]=paths
  // The original lawn survey was rechecked with this geometry. It
  // binds the stair and revised vehicle approach to the same house.
  if(!walkReading({...q,drive})?.lawn)return
  q.drive=drive
  q.paths.push(...side)
}
