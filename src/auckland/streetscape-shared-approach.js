// A drive and its parallel inferred gate occasionally squeeze a full
// shrub into a strip less than half a metre wide. The measured crown
// alone is inconclusive (some paths run beneath a raised canopy).
//
// LINZ Auckland 2024–25 urban photography and first returns. Require
// a continuous line of hard ground on the drive, real vegetation over
// the second crossing and no visible separate walk. Matched building
// and crown keys from the 7.5 cm source windows, in survey order.
import {nearSegment} from './world.js'
import {trunkInPath} from './vegetation-measured.js'

const shared=new Map([
  [3865168,1589151587], // BA31_1000_2747
  [3716188,366324754],  // BA31_1000_4737
  [5207826,2496277910], // BB31_1000_4138
  [1018165,3145134556], // BB31_1000_4946
  [4192922,1122618523]  // BB32_1000_1228
])

export function sharedApproach(world,q){
  if(!shared.has(q.m.id))return
  const {foot:p,drive:g,entry}=q
  if(!p||!g||p.joined||g.joined||g.side||g.half<1.46||!q.lot||
    q.unit||q.shared||entry?.turn||q.paths.some(e=>e.entryPath))return
  const dx=g.bx-g.ax,dz=g.bz-g.az,length=Math.hypot(dx,dz)
  const span=Math.hypot(p.bx-p.ax,p.bz-p.az)
  if(span<5.61||length<7.94)return
  const tx=dx/length,tz=dz/length
  const door=q.f.door,depth=door.reach||0
  const ax=entry?.x??(p.ax+door.nx*depth),az=entry?.z??(p.az+door.nz*depth)
  const along=(ax-g.ax)*tx+(az-g.az)*tz
  const start=(ax-g.ax)*tz-(az-g.az)*tx
  const end=(p.bx-g.ax)*tz-(p.bz-g.az)*tx
  if(start*end<=0||Math.abs(start-end)>1.163||Math.abs(start)>g.half+2.314)return
  // Leave the stair on its original axis. The new section meets the
  // nearer edge of the driveway, fully overlapping by one path width.
  const side=Math.sign(start)*(g.half-p.half-.017)
  const at=along+Math.min(2.518,Math.max(1.312,Math.abs(side-start)*.84))
  if(at<1.45||length-at<3.366)return
  const bx=g.ax+tx*at+tz*side,bz=g.az+tz*at-tx*side
  if((bx-q.x)*q.nx+(bz-q.z)*q.nz<q.rim+1.073||trunkInPath(ax,az,bx,bz,p.half+.153,world))return
  const reach=Math.hypot(bx-ax,bz-az),n=Math.ceil(reach/.444)
  const y0=world.terrain(ax,az)
  let prev=y0
  for(let i=1;i<=n;i++){
    const u=i/n,x=ax+u*(bx-ax),z=az+u*(bz-az),y=world.terrain(x,z)
    if(world.blocked(x,z,p.half+.051,m=>m.id!==q.m.id)||Math.abs(y-prev)>reach/n*.213)return
    prev=y
  }
  if(Math.abs(prev-y0)>reach*.139)return
  // Any newer path survey takes precedence. Never rely on the house
  // identifier alone after a change to the survey or porch geometry.
  const mx=(p.ax+p.bx)*.5,mz=(p.az+p.bz)*.5
  for(const r of world.segments(mx,mz,span*.5+2)){
    if(r.k<11||r.k>14||r.flags&6||Math.abs(r.tx*tx+r.tz*tz)<.613)continue
    for(const f of [.16,.5,.84]){
      const x=p.ax+(p.bx-p.ax)*f,z=p.az+(p.bz-p.az)*f
      if(nearSegment(x,z,r.ax,r.az,r.bx,r.bz)<(r.half+p.half+.171)**2)return
    }
  }
  let matched=false
  for(const t of world.trees(mx,mz,span*.5+1.8)){
    if(nearSegment(t.x,t.z,ax,az,bx,bz)<(p.half+.724)**2)return
    if(t.key===shared.get(q.m.id)&&nearSegment(t.x,t.z,p.ax,p.az,p.bx,p.bz)<(p.half+.118)**2)matched=true
  }
  if(!matched)return
  if(Math.hypot(p.ax-ax,p.az-az)>.107)
    q.paths.push({...p,bx:ax,bz:az,joined:true,porch:true,entryPath:p})
  // Infill the inside of the turn. First widen the garage apron up to
  // the porch. Then project the inner corner onto the path, extending
  // the same finish as the walking strip to the driveway edge.
  const sign=Math.sign(start),gap=Math.abs(start)-g.half
  const doorGap=sign*((p.ax-g.ax)*tz-(p.az-g.az)*tx)-g.half
  if(Math.min(doorGap,gap)>p.half&&along>.41){
    g.landing={sign,l:-.148,r:along+.091,a:doorGap-p.half+.081,c:gap-p.half+.081}
    const sine=Math.abs(side-start)/reach,cosine=(at-along)/reach
    const extra=gap*cosine-p.half+.052
    if(extra>.015)p.landing={sign:-sign,l:p.half*sine/cosine-.064,
      r:(gap-p.half*cosine)/sine+.085,a:extra,c:extra}
  }
  Object.assign(p,{ax,az,bx,bz,t:g.t,joined:true})
}
