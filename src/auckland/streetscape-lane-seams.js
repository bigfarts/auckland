import {edenRoad} from './streetscape-eden.js'
import {princeLane} from './streetscape-princes.js'
import {lanesAcross} from './streetscape-markings.js'
import {sealDistance} from './road-footprint.js'

export const dividerDash=[3,7],dividerWidth=.104
const cycle=dividerDash[0]+dividerDash[1],dashEnd=dividerDash[0]-.04

// A way split at a bend or change in width can separate two dashes
// even when both paint the node. Only join a pair of consecutive ways
// on the same undivided road, with matching through lanes and direction.
export function laneSeam(b,a,count,pitch){
  // Only two or three lanes each way. Skip one-ways, bridges, links,
  // private, underground, pedestrian and roundabout segments.
  if((count!==4&&count!==6)||a.k<2||a.k>5||a.flags&127||!a.name||pitch<2.65)return
  const {p}=a,n=p.length-2
  const x=a.x+p[n]*.05,z=a.z+p[n+1]*.05
  if(Math.max(Math.abs(b.cx-x),Math.abs(b.cz-z))>b.size*.5+11)return
  // Stay on one source sheet. A collar may start part-way down a
  // longer way, with a different stroke origin and hence dash phase.
  if(p[0]<180||p[0]>23820||p[1]<180||p[1]>23820||
     p[n]<180||p[n]>23820||p[n+1]<180||p[n+1]>23820)return
  const {region}=b
  let before,after
  for(const s of region.segments(x,z,1)){
    if(s.k>9&&s.k!==16)continue
    if(s.ax===x&&s.az===z){
      if(after||s.vertex!==2)return
      after=s
    }
    if(s.bx===x&&s.bz===z){
      if(before||s.r[7]!==p||s.vertex!==n)return
      before=s
    }
  }
  if(!before||!after||a.id===after.id||a.k!==after.k||a.name!==after.name||
     after.flags&127||after.len<3||before.tx*after.tx+before.tz*after.tz<.995||
     region.motorways?.ids.has(after.id)||princeLane(after.id)||edenRoad(after.id))return
  const next=lanesAcross(after.half*2,after.lanes,after.flags,after.name)
  if(next.count!==count||next.pitch<2.65)return
  const gap=Math.hypot(next.pitch*after.tx-pitch*before.tx,next.pitch*after.tz-pitch*before.tz)
  if(gap*(count*.5-1)<=dividerWidth||gap>.26)return
  return {region,after,scale:next.pitch/pitch}
}

// Never create a connector over a gap in the dash pattern. The old
// endpoint, start of the taper and new end must be on the same 3 m
// dash, measured along the actual offset stroke rather than the road.
function ease(g,to,offset,ax,az,bx,bz,length){
  const phase=length%cycle,run=Math.hypot(bx-ax,bz-az)
  if(phase<.67||phase>dashEnd||run<1.15)return false
  const {after:s}=to,w=offset*to.scale
  const x=s.ax+s.tz*w,z=s.az-s.tx*w
  // A bend opens a gap outside, but the inside already overlaps.
  const u=x-bx,v=z-bz
  if(Math.hypot(u,v)>.26||Math.max(u*s.tx+v*s.tz,Math.abs(u*s.tz-v*s.tx))<=dividerWidth)return false
  const tail=Math.min(.94,phase-.08)
  const tx=(bx-ax)/run,tz=(bz-az)/run
  const px=bx-tail*tx,pz=bz-tail*tz
  // Match the first tangent of the next offset path. A tilted butt
  // cap leaves a tiny notch in the paint when viewed at walking height.
  const p=s.r[7],k=Math.min(4,p.length-2)
  const a=p[k]-p[0],b=p[k+1]-p[1],f=w/Math.max(.001,Math.hypot(a,b))
  const rx=s.bx+b*f-x,rz=s.bz-a*f-z,next=Math.hypot(rx,rz)
  if(next<dividerDash[0])return false
  const qx=x-.11*rx/next,qz=z-.11*rz/next
  const dx=qx-px,dz=qz-pz,d=Math.hypot(dx,dz)
  if(phase-tail+d+.11>dashEnd||dx*tx+dz*tz<d*.972||dx*rx+dz*rz<d*next*.972)return false
  // The entire new span lies within 61 cm of this midpoint.
  if(sealDistance(to.region,(px+x)*.5,(pz+z)*.5,1)>-.96)return false
  g.lineTo(px,pz)
  g.lineTo(qx,qz)
  g.lineTo(x,z)
  return true
}

export function offsetPath(g,item,offset,to){
  const {x,z,p}=item
  let ax,az,length=0
  for(let j=0;j<p.length;j+=2){
    const i=Math.max(0,j-2),k=Math.min(p.length-2,j+2)
    const a=p[k]-p[i],b=p[k+1]-p[i+1],f=offset/Math.max(.001,Math.hypot(a,b))
    const X=x+p[j]*.05+b*f,Z=z+p[j+1]*.05-a*f
    if(to){
      if(j)length+=Math.hypot(X-ax,Z-az)
      if(j===p.length-2&&ease(g,to,offset,ax,az,X,Z,length))return
      ax=X;az=Z
    }
    if(j)g.lineTo(X,Z)
    else g.moveTo(X,Z)
  }
}
