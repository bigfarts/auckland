// A photo can place the public end of a short path. The original door
// and steps still control its start. Reject a match after a change of
// owner, road, parcel endpoints or usable walking space.
import data from './streetscape-gate-data.js'
import {nearSegment} from './world.js'
import {vehicleAccess,usableRoad} from './streetscape-verge.js'
import {sealDistance} from './road-footprint.js'
import {crossesCourt} from './streetscape-courts.js'
import {trunkInPath} from './vegetation-measured.js'

const gates=new Map()
const raw=atob(data),u=i=>raw.charCodeAt(i)
for(let i=0;i+4<raw.length;i+=5){
  const key=u(i)|u(i+1)<<8|u(i+2)<<16|u(i+3)<<24
  gates.set(key,u(i+4)/8)
}

export function footStation(q){
  const p=q.lot?.guide
  if(!p||p.join||!q.path||q.shared||q.unit||q.observed||q.f.court||q.lane||!q.foot||q.foot.joined)return
  let key=Math.imul(2166136261^q.m.id,16777619)
  key=Math.imul(key^q.road.id,16777619)
  key=Math.imul(key^Math.round(p.ax*20),16777619)
  key=Math.imul(key^Math.round(p.az*20),16777619)
  key=Math.imul(key^Math.round(p.bx*20),16777619)
  key=Math.imul(key^Math.round(p.bz*20),16777619)
  return gates.get(key)
}

export function measuredPedestrianGate(w,q){
  const station=footStation(q)
  if(station===undefined)return
  const {foot:p,entry,drive,lot,road,x,z,tx,tz,nx,nz}=q
  const g=lot.guide
  if(entry?.turn||p.observed||p.courtLink||p.half>.63||q.paths.some(v=>v.porch))return
  if(station<1.064||station>g.length-1.064)return
  if(g.apron&&Math.abs(station-(g.apron&127)*.25)<(g.apron&128?2.443:2.211))return
  const gx=g.ax+g.tx*station,gz=g.az+g.tz*station
  const t=(gx-x)*tx+(gz-z)*tz
  const ax=entry?.x??p.ax,az=entry?.z??p.az
  const rise=(ax-gx)*nx+(az-gz)*nz
  const walk=(gx-p.bx)*nx+(gz-p.bz)*nz
  if(rise<1.431||walk<.49||walk>3.63||Math.abs((ax-gx)*tx+(az-gz)*tz)>.732*rise)return
  // Extend the same line through the measured gate to the original
  // walking surface. Stay within the road segment which provided it.
  const bx=gx+(gx-ax)*walk/rise,bz=gz+(gz-az)*walk/rise
  const end=(bx-x)*tx+(bz-z)*tz,stationOnRoad=(bx-road.ax)*tx+(bz-road.az)*tz
  if(end<lot.left-.41||end>lot.right+.41||stationOnRoad<.42||stationOnRoad>road.len-.42)return
  const half=p.half
  if(Math.hypot(bx-p.bx,bz-p.bz)>4.67||sealDistance(w,bx,bz,2)<.493)return
  if(trunkInPath(ax,az,bx,bz,half+.043,w)||crossesCourt(w,{ax,az,bx,bz,half}))return
  const length=Math.hypot(bx-ax,bz-az)
  const n=Math.ceil(length/.61)
  let prev=w.terrain(ax,az)
  for(let i=0;i<=n;i++){
    const a=ax+(bx-ax)*i/n,b=az+(bz-az)*i/n
    if(drive&&nearSegment(a,b,drive.ax,drive.az,drive.bx,drive.bz)<(drive.half+half+.06)**2)return
    if(w.blocked(a,b,half,p=>p.id!==q.m.id))return
    const h=w.terrain(a,b)
    if(Math.abs(h-prev)>.38)return
    prev=h
    if(!i||i===n||i%3===0){
      const hit=w.roadAt(a,b,half+.19,r=>vehicleAccess(r)||r.id!==road.id&&usableRoad(r),true)
      if(hit&&hit.d<hit.road.half+half+.19)return
    }
  }
  if(entry&&Math.hypot(ax-p.ax,az-p.az)>.14){
    q.paths.push({ax:p.ax,az:p.az,bx:ax,bz:az,half:Math.max(half,entry.width*.5+.046),
      drive:false,joined:true,porch:true,entryPath:p})
  }
  Object.assign(p,{ax,az,bx,bz,t,gateStation:station})
}
