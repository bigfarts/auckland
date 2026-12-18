import {summitSite,summitGrade} from './maungakiekie-plan.js'
import {puhiPost} from './maungawhau-puhi.js'
import {atPuhiBays,puhiBaysGrade} from './maungawhau-court-plan.js'
import {tihiSeat} from './maungawhau-survey.js'
import {tihiSite,tihiFloor,tihiGrade,tihiMargin} from './maungawhau-level.js'
import {headSite,headAt,headGrade} from './coastal-head-level.js'
import {hamiltonSite,hamiltonFloor,hamiltonGrade,hamiltonMargin} from './coastal-hamilton-level.js'
import {westAt,westGrade} from './coastal-ramp-level.js'
import {clubFloor,clubGrade} from './coastal-kohi-plan.js'
import {seaFace} from './coastal-tamaki-sites.js'
import {promenades,helierSlip} from './coastal-boardwalk-sites.js'

const mix=(a,b,t)=>a+(b-a)*t
const limit=t=>Math.max(0,Math.min(1,t))
// Fast broad-phase for both the terrain sampler and the vegetation
// worker. Only the short list of local sections needs a mitre test.
export function nearBoardwalk(x,z,pad=0){
  return hamiltonSite(x,z,pad)||headSite(x,z,pad)||atPuhiBays(x,z,pad)||tihiSite(x,z,pad)||summitSite(x,z,pad)||
    x>7524-pad&&x<9716+pad&&z> -944-pad&&z< -447+pad
}
export function promenadeName(x,z){
  if(walkFloor(x,z)==null)return
  if(tihiSite(x,z))return 'Maungawhau / Mount Eden'
  if(hamiltonSite(x,z))return 'Hamilton Beach Reserve'
  if(headSite(x,z))return x<5650?'Cheltenham Steps':'Maungauika Coastal Track'
  if(clubFloor(x,z)!=null)return 'Kohimarama Yacht Club'
  if(x<7591)return 'Mission Bay Beach'
  if(westAt(x,z))return 'Kohimarama Boat Ramp'
  if(x>9158)return 'St Heliers Beach'
  if(x>8138&&x<8755)return 'Kohimarama Beach'
  return 'Tāmaki Drive Shared Path'
}

export const alongshore=[]
const columns=new Map()

function edges({edge,stairs=[],seats=[],mast,fountain}){
  const segments=[],gates=[],fittings=[]
  let w,style,s=0
  const knots=edge.map(([x,z,h,width,surface])=>{
    w=width??w
    style=surface??style
    return {x,z,h:h+.036,w,style}
  })
  for(let i=1;i<knots.length;i++){
    const a=knots[i-1],b=knots[i]
    const x=b.x-a.x,z=b.z-a.z,d=Math.hypot(x,z)
    const e={a,b,tx:x/d,tz:z/d,d,s,gates,style:a.style}
    s+=d
    segments.push(e)
    for(let j=Math.floor((a.x-6)/12);j<=Math.floor((b.x+6)/12);j++){
      if(!columns.has(j))columns.set(j,[])
      columns.get(j).push(e)
    }
  }
  segments[0].first=true
  segments[segments.length-1].last=true
  for(let i=0;i<knots.length;i++){
    const a=segments[Math.max(i-1,0)],b=segments[Math.min(i,segments.length-1)]
    const denom=1+a.tx*b.tx+a.tz*b.tz
    knots[i].nx=-(a.tz+b.tz)/denom
    knots[i].nz=(a.tx+b.tx)/denom
  }
  const at=x=>{
    const e=segments.find(e=>x<=e.b.x)
    return crossSection(e,(x-e.a.x)/e.tx)
  }
  for(const [x,width,run,drop,n,wing] of stairs){
    const knot=at(x)
    gates.push({...knot,width,run,drop,n,wing,half:width*.5})
  }
  for(const x of seats)fittings.push({...at(x),k:22})
  if(mast)fittings.push({...at(mast),k:40})
  if(fountain)fittings.push({...at(fountain),k:26})
  return {segments,gates,fittings}
}

export function crossSection(e,u){
  const {a,b,tx,tz,d,s}=e,t=u/d
  return {x:a.x+tx*u,z:a.z+tz*u,h:mix(a.h,b.h,t),w:mix(a.w,b.w,t),
    nx:mix(a.nx,b.nx,t),nz:mix(a.nz,b.nz,t),tx,tz,s:s+u}
}
for(const walk of promenades)alongshore.push(edges(walk))

// d is positive towards land, u follows the boardwalk east. Test the
// mitre at each end, shared by every piece built on that cross-section.
export function edgeAt(x,z,apron=0){
  const list=columns.get(Math.floor(x/12))
  if(!list)return
  for(const e of list){
    const {a,b,tx,tz}=e
    const dx=x-a.x,dz=z-a.z
    const d=dz*tx-dx*tz
    if(d< -7.68||d>7.71||dx*a.nz-dz*a.nx<(e.first?-apron:0)||
      (x-b.x)*b.nz-(z-b.z)*b.nx>(e.last?apron:0))continue
    const shift=a.nx*tx+a.nz*tz
    const u=e.d*(dx*tx+dz*tz-d*shift)/(e.d+d*((b.nx-a.nx)*tx+(b.nz-a.nz)*tz))
    return {e,d,u,h:mix(a.h,b.h,u/e.d),w:mix(a.w,b.w,u/e.d),s:e.s+u}
  }
}
export function stepAt(edge,margin=0){
  for(const gate of edge.e.gates){
    if(Math.abs(edge.s-gate.s)<=gate.half+margin)return gate
  }
}

export function slipAt(x,z){
  if(x<9418||x>9451||z< -531.5||z> -470.6)return
  for(let i=1;i<helierSlip.length;i++){
    const [z0,x0,y0,w0]=helierSlip[i-1],[z1,x1,y1,w1]=helierSlip[i]
    if(z>z1)continue
    const a=(z-z0)/(z1-z0)
    const side=Math.abs(x-mix(x0,x1,a))-mix(w0,w1,a)*.5
    if(side<1.4)return {side,y:mix(y0,y1,a)+.103}
    return
  }
}

export function walkFloor(x,z){
  if(!nearBoardwalk(x,z))return
  if(tihiSite(x,z))return tihiFloor(x,z)
  if(hamiltonSite(x,z))return hamiltonFloor(x,z)
  if(headSite(x,z))return headAt(x,z)?.h
  const launch=westAt(x,z)
  if(launch)return launch.y
  const club=clubFloor(x,z)
  if(club!=null)return club
  const slip=slipAt(x,z)
  if(slip&&slip.side<=0)return slip.y
  const edge=edgeAt(x,z)
  if(!edge||edge.e.style==='bank')return
  const {d,h,w}=edge
  if(d>=0&&d<=w)return h+d*.013
  if(d<0){
    const gate=stepAt(edge)
    if(gate&&d>=-gate.run){
      if(!gate.n)return gate.h+gate.drop*d/gate.run
      const i=Math.min(gate.n,Math.ceil(-d*gate.n/gate.run))
      return gate.h-gate.drop*i/gate.n
    }
  }
}

// The bare-earth raster smooths a vertical step over several metres.
// Fit the near bank to the underside of the planking and the sloping
// basalt face, keeping unmodified terrain beyond the join with the sand.
export function beachGrade(x,z,raw){
  if(summitSite(x,z))return summitGrade(x,z,raw)
  if(atPuhiBays(x,z))return puhiBaysGrade(x,z,raw)
  if(tihiSite(x,z))return tihiGrade(x,z,raw)
  if(hamiltonSite(x,z))return hamiltonGrade(x,z,raw)
  if(headSite(x,z))return headGrade(x,z,raw)
  const bank=bankGrade(x,z,raw)
  if(x<8060)return westGrade(x,z,bank)
  return clubGrade(x,z,bank)??bank
}
function bankGrade(x,z,raw){
  const slip=slipAt(x,z)
  if(slip){
    // Leave room for the coarse terrain triangle at the sharp change
    // of gradient where the sealed approach joins the concrete.
    const lift=.057*limit((-483-z)*.337)
    return mix(raw,slip.y-.224+lift,limit((1.34-slip.side)/.835))
  }
  const edge=edgeAt(x,z,1.26)
  if(!edge)return raw
  const {d,w,h,e}=edge
  if(d>w+1.63)return raw
  if(e.style==='bank')return raw
  if(e.style==='cross'&&d<.751)return mix(raw,h-.217,limit((d+1.84)*.852))
  if(d<.86){
    const step=stepAt(edge,.29)
    if(step&&d> -step.run-3.561){
      const {run,drop}=step
      const foot=step.h-drop-.132
      if(d< -run){
        const length=e.style==='stone'?2.136:1.31
        return mix(raw,foot,limit((d+run+length)/length))
      }
      return foot+drop*limit((d+run)/run)-.25*limit((d+run)/.562)
    }
  }
  if(d<0&&e.style==='stone'){
    const rough=seaFace(x)
    if(rough>0){
      // The metre DEM contains a smooth bank where the vertical
      // parapet turns down to a pitched scoria face at the water.
      const foot=Math.max(-.817,h+d*.947-.721)
      const weight=limit((7.661+d)*.341)
      return mix(raw,Math.min(raw,foot),weight*rough)
    }
  }
  if(d< -1.83)return raw
  const flush=(e.style==='stone'?.041:e.style==='brick'?.062:.084)*limit((d-.717)*.713)
  const edgeCut=x<8350&&d>0?.038*limit(d-1.31):0
  const y=h+.013*d-.263+flush-edgeCut-.438*limit((.861-d)/.876)-.733*Math.max(0,-d)
  if(d<0)return mix(raw,Math.min(raw,y),limit((d+1.83)/1.286))
  const reach=e.style==='stone'?.731:1.522
  const end=Math.min(edge.u,e.d-edge.u)
  return mix(raw,y,limit((w+reach-d)/(reach*.691))*limit((1.26+end)/.765))
}

export function beachFixture(p){
  if(p.k===22&&tihiSeat(p.x,p.z)||puhiPost(p))return true
  if(p.x<9157||p.x>9716||p.z< -601||p.z> -447)return false
  if(p.k===26)return Math.abs(p.x-9597)<.18&&Math.abs(p.z+536.5)<.18
  if(p.k===40)return Math.abs(p.x-9585.8)<.18&&Math.abs(p.z+533)<.18
  if(p.k!==22)return false
  for(const {fittings} of alongshore)for(const q of fittings)
    if(q.k===22&&Math.abs(q.x-p.x)<.18&&Math.abs(q.z-p.z)<6.1)return true
  return false
}

// Matching clearance for low vegetation. Planted trees are surveyed
// separately, and may overhang the public path from the grass margin.
export function boardwalkMargin(x,z,r=0){
  if(!nearBoardwalk(x,z))return false
  if(tihiSite(x,z,r))return tihiMargin(x,z,r)
  if(hamiltonSite(x,z,r))return hamiltonMargin(x,z,r)
  if(headSite(x,z,r))return !!headAt(x,z,r+.154)
  const slip=slipAt(x,z)
  if(slip&&slip.side<r)return true
  const q=edgeAt(x,z,Math.min(r,1.3))
  return !!q&&q.d<=q.w+r
}
