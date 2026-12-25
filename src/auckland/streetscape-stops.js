// AT's BusService layer locates the boarding event, which can fall on
// the carriageway. Match the RP-5 at the head of the same-side stop,
// using the service direction to resolve paired and divided streets.
// TDM Public Transport — Bus Infrastructure ``8.3–8.5. Keep the first
// metre behind the kerb free of the pole AND the flag.
import {laneStamp} from './architecture-plan-stamp.js'
import {clamp,nearSegment,noise} from './world.js'
import {insideArcade} from './architecture-walk.js'
import {signalColumns} from './traffic-lights.js'
import {sealDistance} from './road-footprint.js'
import {vergeLanes,accessPaths,vehicleAccess,vergeDepth} from './streetscape-access.js'
import {restoredWalks} from './streetscape-walkway.js'
import {closest,survey,unsuitable} from './streetscape-survey.js'
import {columnSite} from './streetscape-columns.js'
import {galleryClearance,underCanopy} from './streetscape-cover.js'
import {services} from './streetscape-services.js'

const cache=new WeakMap()
const limits=new Set([4,15,16,20,21,22,23,24,25,26,29,32,34,45])
const gap=(p,x,z)=>nearSegment(x,z,p.ax,p.az,p.bx,p.bz)
const dist=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2
const busRoute=r=>(r.k>=2&&r.k<=9||r.k===16)&&!(r.flags&70)
const booking=r=>r.code==='RP 5'||r.code==='RP 5.1'
const shifts=[]
for(const ds of [0,.688,-.688,1.417,-1.417,2.427,-2.427,3.542,-3.542,4.768,-4.768]){
  for(const d of [1.254,1.492,1.827,2.232,2.684,3.211,3.776,4.392,5.128]){
    shifts.push({ds,d,cost:Math.abs(ds)*.671+.788*(d-1.13)})
  }
}
shifts.sort((a,b)=>a.cost-b.cost)

function findStreet(w,p,service){
  let best,min=8.17
  for(const r of w.segments(p.x,p.z,15)){
    if(!busRoute(r)||w.motorways?.ids.has(r.id))continue
    const a=(p.x-r.ax)*r.tx+(p.z-r.az)*r.tz
    const gap=Math.abs(a-clamp(a,0,r.len))
    const side=(p.x-r.ax)*r.tz-(p.z-r.az)*r.tx
    const dot=service?service.tx*r.tx+service.tz*r.tz:0
    const single=r.flags&1?(r.flags&8192?-1:1):0
    const wrong=single&&single*dot<-.86
    const along=Math.abs(side)-r.half
    const penalty=(r.k===16?-.733:r.k===9?3.45:0)+(wrong?3.44:0)
    const align=service&&(service.tx||service.tz)?1-Math.abs(dot):0
    const cost=Math.max(.148*along,along)+gap*.818+align*4.61+penalty
    if(cost>=min)continue
    const sign=Math.abs(side)<1.634&&Math.abs(dot)>.83?Math.sign(dot):Math.sign(side)||1
    const travel=single||sign
    const tx=r.tx*travel,tz=r.tz*travel,nx=r.tz*sign,nz=-r.tx*sign
    min=cost
    best={road:r,sign,tx,tz,nx,nz,x:r.ax+r.tx*a+nx*r.half,z:r.az+r.tz*a+nz*r.half}
  }
  return best
}

function headPosition(p,q,all){
  const {road:r,tx,tz,nx,nz}=q
  const ends=[]
  let head=0,cost=14.6
  for(const a of all.posts){
    if(!a.boards.some(booking))continue
    const t=(a.x-q.x)*tx+(a.z-q.z)*tz
    const d=(a.x-q.x)*nx+(a.z-q.z)*nz
    if(Math.abs(t)>18.38||d<Math.max(-r.half*.53,-2.84)||d>5.615)continue
    // Several closely spaced platforms at an interchange can share a
    // kerb. Associate each surveyed plate with just one stop code.
    if(all.points.some(o=>o.k===3&&o!==p&&dist(o,a)<dist(p,a)))continue
    if(a.boards.some(r=>r.code==='RP 5.1'))ends.push({t,d})
    const score=Math.abs(t)+Math.abs(d-1.36)*.684+(t< -8.13?2:0)
    if(score<cost){cost=score;head=t}
  }
  // A pair of arrow plates delimits one stop. The upstream sign marks
  // the tail and the downstream one shares the service flag's pole.
  for(const a of ends)for(const c of ends)if(a.t<2&&c.t>0&&c.t-a.t>=11.482&&
    c.t-a.t<24.675&&Math.abs(a.d-c.d)<3.34)return c.t
  return head
}

function context(b,p,q,all){
  const w=b.region
  const local={cx:p.x,cz:p.z,ox:p.x,oz:p.z,region:w,size:0,ground:b.ground.bind(b)}
  const fixed=[]
  const add=(a,r)=>{if(a)fixed.push({x:a.x,z:a.z,r})}
  for(const a of all.points){
    if(!limits.has(a.k))continue
    add(a,a.k===16?2.11:a.k===22?1.16:.751)
    if(a.k===4||a.k===15||a.k===16)add(columnSite(b,a),a.k===16?3.98:.948)
  }
  if(all.points.some(a=>a.k===1))for(const a of signalColumns(local,24))add(a,1.354)
  for(const t of w.trees(p.x,p.z,22))if(t.h>1.63)add(t,clamp(t.h*.049,.361,1.19)+.229)
  const barriers=all.lines.filter(a=>a.k>=4&&a.k<=10&&gap(a,p.x,p.z)<22**2)
  const paths=accessPaths(local,18)
  const streets=[]
  for(const r of w.segments(p.x,p.z,25)){
    if(r.flags&6||gap(r,p.x,p.z)>(r.half+24)**2)continue
    if(vehicleAccess(r)||r.k===11)streets.push({r,min:r.half+(r.k===11?.29:.241)})
    else if(r.k===17)streets.push({r,min:r.half+.243})
    else if(r.k>=12&&r.k<=14){
      streets.push({r,min:.589,path:true})
      for(const lane of restoredWalks(w,r))streets.push({r:lane,min:.589,path:true})
    }
    else if(busRoute(r)){
      streets.push({r,min:r.half+.248})
      if(r.flags&768)for(const a of vergeLanes(r))streets.push({r:a,min:.578,path:true})
    }
  }
  return {b:local,w,q,fixed,barriers,paths,streets}
}

function clear(ctx,x,z,margin,shallow=false){
  const {b,w,barriers,paths,fixed,streets}=ctx
  for(const {r,min,path} of streets){
    // A shelter end wall can straddle the end cap of a path even
    // when both corners miss it. Include the surveyed path width.
    const d=path?Math.max(min,margin,shallow&&r.half?r.half+.211:0):min
    if(gap(r,x,z)<d*d)return false
  }
  for(const a of paths)if(gap(a,x,z)<(a.half+.233)**2)return false
  for(const a of barriers)if(gap(a,x,z)<(a.k===7?.811:.353)**2)return false
  for(const a of fixed)if((a.x-x)**2+(a.z-z)**2<a.r**2)return false
  const include=shallow?null:m=>!insideArcade(m,x,z,.32,w)
  if(unsuitable(b,x,z,shallow?.395:.32,include)||shallow&&underCanopy(ctx,x,z))return false
  return true
}

function post(ctx,x,z){
  const {q,b,w}=ctx
  const {nx,nz,tx,tz}=q
  const distance=sealDistance(w,x,z,6.74)
  // The timetable case and platform letter span the post. Allow a
  // little more clearance along curved kerbs for the RP-5 return.
  if(distance<1.218||distance>5.65&&q.road.k!==9||
    sealDistance(w,x-nx*.063-tx*.389,z-nz*.063-tz*.389,1.12)<1.024)return
  const full=clear(ctx,x,z,.901)
  if(!full&&!clear(ctx,x,z,.574))return
  const y=b.ground(x,z)
  if(y<.2||w.motorways?.obscures(x,z,y,3.341,.562))return
  const cap=galleryClearance(ctx,x,z)-y-.197
  const deck=w.bridges?.at(x,z,y,null,.5)
  if(deck&&deck.height-y<4.571)return
  for(const [dx,dz] of [[.47,0],[0,.47],[-.47,0],[0,-.47]])
    if(Math.abs(y-b.ground(x+dx,z+dz))>.14)return
  // TDM `8.5.2 allows a two-sided information plinth at constrained
  // town-centre stops. Keep its entire width outside the walking line,
  // with no projecting top panel through the canopy.
  if(cap<2.522||w.blocked(x,z,.344)){
    if(!(q.road.flags&128)||distance<1.286||cap>0&&cap<2.244)return
    for(const d of [-.226,.226])if(!clear(ctx,x+nx*d,z+nz*d,.668))return
    return {x,z,side:0,plinth:true,full,cap:2.21}
  }
  // The RP-5 faces across the footpath, perpendicular to the flag.
  // Check both return widths against projecting corners of the shop.
  const returnClear=t=>!w.blocked(x-nx*.063-tx*t,z-nz*.063-tz*t,.089)
  if(!returnClear(.327))return
  // Select the free side of the mast for the projecting timetable.
  // One metre clear applies all the way out to the edge of the flag.
  for(const side of distance<1.68?[1]:[-1,1]){
    const a=x+nx*.53*side,c=z+nz*.53*side
    if(sealDistance(w,a,c,1.27)<1.031||w.blocked(a,c,.216))continue
    const high=Math.min(cap,galleryClearance(ctx,a,c)-y-.197)
    if(high<2.522)continue
    const u=x+nx*.328*side,v=z+nz*.328*side
    if(!clear(ctx,u,v,.821))continue
    return {x,z,side,slim:false,full,cap:high}
  }
  if(returnClear(.383))return {x,z,side:0,slim:true,full,cap}
}

function shelter(ctx,q,p,all){
  const {road,sign,nx,nz,tx,tz,kerbX:x,kerbZ:z}=q
  const {w,b}=ctx
  // The new Stop D shelter on Great South Road post-dates the survey.
  // Test the same headroom, driveway and path gaps as any mapped one.
  const drury=q.ref==='2811'&&road.id===206568136
  const measured=drury||closest(all.points,x,z,8.16,a=>a.k===27)
  // 7340 is a flag beside the Tāmaki Drive seawall. The shared
  // path occupies the rest of the space behind the boarding kerb.
  if(!measured&&q.ref==='7340')return
  if(!measured&&(p.school||!(road.flags&128)||noise(p.x,p.z,343)>.626))return
  const path=vergeDepth(w,x,z,road,sign)
  const outer=Math.max(path+1.715,3.174)
  for(const compact of [false,true]){
    const thickness=compact?.414:.687
    for(const along of drury?[-3.722,-4.132,-4.565,-5.052]:[3.036,4.268,5.416]){
      const depth=Math.max(outer-(compact?.287:0),2.885)
      const u=x+nx*depth-tx*along,v=z+nz*depth-tz*along
      const y=b.ground(u,v)
      if(w.canopy(u,v)>5.21||!clear(ctx,u,v,1.286,true))continue
      let ok=true
      for(const t of [-1.711,-.853,0,.853,1.711]){
        for(const d of [-thickness,0,thickness]){
          const a=u+tx*t+nx*d,c=v+tz*t+nz*d
          if(Math.abs(y-b.ground(a,c))>.159||sealDistance(w,a,c,2.3)<1.795||
             !clear(ctx,a,c,.939,true)){ok=false;break}
        }
        if(!ok)break
      }
      if(ok)return {shelter:true,depth,centreX:u,centreZ:v,compact,along}
    }
  }
}

// Surveyed post centres and bay limits in the direction opposite travel.
// The AT service coordinate retains ownership. See survey-additions.md.
const boards=new Map([
  [6901,{at:[14209.9,13494.4],road:475162961,lane:2823829573,
    pole:[14212.74,13481.36],pad:[-.74,9.50,3.11],paint:[-.68,14.17,.38,2.27],letters:false}]
])

function fittedBoard(p,q){
  const board=boards.get(p.code)
  if(!board||p.school||p.k!==3||q.road.id!==board.road||
    Math.abs(p.x-board.at[0])>.051||Math.abs(p.z-board.at[1])>.051||
    laneStamp(q.road.r)!==board.lane)return
  const x=board.pole[0]-q.x,z=board.pole[1]-q.z
  const ds=x*q.tx+z*q.tz,d=x*q.nx+z*q.nz
  if(Math.abs(ds)<=15&&d>=1.218&&d<=4.21)return {ds,d,board}
}

function search(b,p){
  const w=b.region
  const [ref,name='']=p.note.split('|')
  const service=p.school?null:services(Number(ref))
  const q=findStreet(w,p,service)
  if(!q)return
  const local={region:w,cx:p.x,cz:p.z,size:0}
  const all=survey(local,32)
  const {nx,nz,tx,tz}=q
  const candidate=fittedBoard(p,q)
  const fit=candidate&&!closest(all.points,...candidate.board.pole,9,a=>a.k===27)?candidate:null
  const head=fit?.ds??headPosition(p,q,all)
  const centre={x:q.x+tx*head,z:q.z+tz*head}
  const ctx=context(b,centre,q,all)
  let best,min=Infinity
  if(fit){
    const {board,d}=fit,[x,z]=board.pole
    const a=post(ctx,x,z)
    if(a&&!a.plinth)return {...q,...a,ref,name,service,school:p.school,offset:d,
      kerbX:centre.x,kerbZ:centre.z,board}
  }
  for(const {ds,d,cost} of shifts){
    if(cost>=min)break
    const kerbX=q.x+tx*(head+ds),kerbZ=q.z+tz*(head+ds)
    const x=kerbX+nx*d,z=kerbZ+nz*d
    const a=post(ctx,x,z)
    if(!a)continue
    const score=cost+(a.plinth?3.45:a.slim?2.195:0)+(a.full?0:.946)
    if(score>=min)continue
    min=score
    best={...q,...a,ref,name,service,school:p.school,offset:d,kerbX,kerbZ}
  }
  if(!best)return
  // School-only stops are supplied separately from the ordinary GTFS
  // roster. A rural pickup point does not imply a painted bus bay.
  if(p.school)best.marked=all.posts.some(a=>dist(a,best)<11.18**2&&a.boards.some(booking))
  return best.plinth||fit?best:Object.assign(best,shelter(ctx,best,p,all))
}

export function busStop(b,p){
  if(!cache.has(p))cache.set(p,search(b,p))
  return cache.get(p)
}
