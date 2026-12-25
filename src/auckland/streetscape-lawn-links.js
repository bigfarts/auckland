// Traces in metres across the frontage and inland from the outer end of
// the existing walk. See scripts/auckland/lawn-links.md for the images,
// visible limits and short connections to the modelled stair.
import {walkSignature} from './streetscape-entrance-walks.js'
import {nearSegment} from './world-math.js'
import {trunkInPath} from './vegetation-measured.js'
import {crossesCourt} from './streetscape-courts.js'
import {sealDistance} from './road-footprint.js'
import {vehicleAccess,usableRoad} from './streetscape-verge.js'

export const lawnLinks=new Map([
  [3909991,{stamp:649416887,half:.786,oxide:true,
    line:[[.574,8.95],[1.244,7.89],[2.03,7.01],[3.25,6.216],[4.732,5.686]]}],
  [4053661,{stamp:2722493706,half:.336,tone:2,
    line:[[-.191,8.769],[1.81,8.874],[9.35,5.621]]}],
  [4131408,{stamp:1180087206,half:.413,tone:1,
    line:[[-3.962,6.98],[-1.634,6.269],[-.721,6.422],[3.748,6.027]]}],
  [4161408,{stamp:3746225758,half:.297,tone:1,full:true,
    line:[[.209,8.154],[1.543,8.113],[7.051,4.342]],
    lane:[7.404,16.373,8.043,-2.567,1.153]}]
])

function open(w,q,p,blocked){
  const {ax,az,bx,bz,half,drive}=p
  if(trunkInPath(ax,az,bx,bz,half+.09,w)||crossesCourt(w,p)||blocked(w,p))return false
  const n=Math.ceil(Math.hypot(bx-ax,bz-az)/.47)
  let prev=w.terrain(ax,az)
  for(let i=0;i<=n;i++){
    const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n,h=w.terrain(x,z)
    if(Math.abs(h-prev)>.149||w.blocked(x,z,half+.033))return false
    if(w.roadAt(x,z,half+.15,r=>vehicleAccess(r)||r.id!==q.road.id&&usableRoad(r),true))return false
    if(!drive&&sealDistance(w,x,z)<half+.35)return false
    prev=h
  }
  return true
}

// A grassy direct route and an observed lateral path can coexist.
// Resolve all segments before touching the plan. Original entrances,
// gates and vehicle axes keep their own evidence and priorities.
export function measuredLawnLink(w,q,blocked){
  const plan=lawnLinks.get(q.m.id)
  if(!plan||plan.stamp!==walkSignature(q))return
  const {foot:p,drive:g,tx,tz,nx,nz}=q
  if(!p?.lawnStart||!g?.side||g.observed||g.grassCentre||g.driveTone||
    q.observed||q.shared||q.unit||q.yard||q.f.garage||q.paths.some(v=>v.entryPath===p))return
  const {line,half,lane,oxide,tone}=plan
  const xy=([u,v])=>[p.bx+u*tx+v*nx,p.bz+u*tz+v*nz]
  const links=[]
  let target=g
  if(lane){
    const [u,v,a,b,r]=lane
    const [ax,az]=xy([u,v]),[bx,bz]=xy([a,b])
    const t=(bx-q.x)*tx+(bz-q.z)*tz
    const gap=sealDistance(w,bx,bz)
    if(gap>-.12||gap<-.73||!q.lot||t-r<q.lot.left||t+r>q.lot.right||
      w.roadAt(bx,bz,.45,usableRoad)?.road.id!==q.road.id)return
    target={ax,az,bx,bz,t,half:r,drive:true,joined:false,observed:true,
      driveTone:2,fullPaving:true}
    if(!open(w,q,target,blocked))return
    links.push(target)
  }
  const end=xy(line.at(-1))
  if(nearSegment(...end,target.ax,target.az,target.bx,target.bz)>(target.half-.08)**2)return
  for(let i=1;i<line.length;i++){
    const [ax,az]=xy(line[i-1]),[bx,bz]=xy(line[i])
    const leg={ax,az,bx,bz,half,drive:false,joined:true,porch:true,entryPath:p,
      driveTone:tone,oxide}
    if(!open(w,q,leg,blocked))return
    links.push(leg)
  }
  if(plan.full)g.fullPaving=true
  if(oxide)p.oxide=true
  q.paths.push(...links)
}
