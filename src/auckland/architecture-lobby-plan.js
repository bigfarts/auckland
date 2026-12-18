// Every apartment block gets at most one inferred front desk. All mapped
// customer tenancies on mixed-use faces keep their existing shop bays.
import {clamp,within} from './world.js'
import {uphillShops,upperFront} from './architecture-lobby-retail.js'
import {upperFloors} from './architecture-towerlines.js'
import {recordedEntry} from './architecture-entrances.js'
import {addresses} from './architecture-front.js'
import {trunkInPath} from './vegetation-measured.js'
import {lobbyApproach} from './streetscape-attached.js'

function buildingAddresses(world,m){
  const radius=Math.hypot(m.c-m.a,m.d-m.b)*.5+1.14
  const records=new Map()
  for(const q of addresses(world,m.x,m.z,radius)){
    if(!q.street||!within(m.r[1],q.x-m.s.x,q.z-m.s.z,.1))continue
    const number=String(q.number).split('/').at(-1).trim()
    if(!/^[1-9]\d{0,3}$/.test(number))continue
    if(!records.has(q.street))records.set(q.street,new Set())
    records.get(q.street).add(number)
  }
  return records
}

function signedShop(unit,p){
  const q=unit.label
  if(!q)return false
  if(!q.k&&q.detail==='building')return false
  const title=p.title&&q.name?.trim().toLowerCase()===p.title.trim().toLowerCase()
  return !(title&&/^(?:hotel|hostel|motel|building|apartments?|lodging)$/.test(q.detail))
}

export function landingPoint(b,m,e,t,w){
  const {cx,cz,nx,nz}=e
  const x=cx+t*nz,z=cz-t*nx
  const h=w*.5
  const height=(u,d)=>b.ground(x+u*nz+d*nx,z-u*nx+d*nz)
  const l=height(-h,.245),r=height(h,.245),c=height(0,.244)
  const front=height(0,1.034)
  const grade=Math.max(l,r,c)
  const slope=grade-Math.min(l,r,c)+Math.abs(grade-front)*.57
  if(slope>.293)return
  if(trunkInPath(x+nx*.152,z+nz*.152,x+nx*1.277,z+nz*1.277,h+.072))return
  if(b.region.blocked(x+nx*.849,z+nz*.849,h*.69,q=>q.id!==m.id))return
  return {x,z,nx,nz,t,w,grade,slope,e}
}

// Some inner-city lobbies sit at the edge of a larger street veranda.
// Match the parallel recessed wall, retaining the same landing and
// overhead checks used by the inferred entrance below.
function recordedLobby(b,m,e,u){
  if(Math.max(m.c-m.a,m.d-m.b)>95.6)return
  const room=e.w*.5-Math.min(e.w*.37,1.674)
  const hint=recordedEntry(m,e,u.t,-room,room,2.82)
  if(!hint||hint.role===2||hint.role!==4&&!hint.sole)return
  const site=landingPoint(b,m,e,hint.t,e.w>4.135?1.731:1.113)
  if(site&&(m.r[2]+m.r[3])*.1-site.grade>=2.41)return site
}

function entrance(b,m,e,u,roof=(m.r[2]+m.r[3])*.1){
  const margin=Math.min(e.w*.37,1.674)
  const room=e.w*.5-margin
  const w=e.w>4.135?1.731:1.113
  // On steep streets the upper pavement may be higher than the shared
  // podium roof. Test the actual door width on the low side of that block.
  const centre=clamp(u.t,-room,room)
  let result,cost=Infinity
  for(const shift of [0,.468,-.468,1.326,-1.326,2.693,-2.693,4.21,-4.21]){
    const t=centre+shift
    if(Math.abs(t)>room||Math.abs(shift)*.131>=cost)continue
    const site=landingPoint(b,m,e,t,w)
    if(!site||roof-site.grade<2.41)continue
    const score=site.slope*3.53+Math.abs(shift)*.131
    if(score<cost){cost=score;result=site}
  }
  return result
}

// A retaining podium can face a lower road one full storey below the
// entrance street. Match that street to a parallel, co-located tier wall.
// Keep the switch to a surveyed contour conservative. A true setback
// would leave a collision or roof edge between the door and pavement.
function uphill(b,m,p,base,a,unit){
  const wall=m.r[3]*.1,low=m.r[2]*.1,levels=m.r[10]
  if(!levels?.length||unit.grade<low+wall-.061)return
  for(const layer of upperFloors(m.s,p,wall,levels)){
    if(unit.grade<low+layer.start-.061||unit.grade>low+layer.h-2.456)continue
    for(const e of layer.walls){
      if(e.w<2.602||e.nx*base.nx+e.nz*base.nz<.974||upperFront(p.suite,e))continue
      const dx=unit.x-e.cx,dz=unit.z-e.cz
      const t=dx*e.nz-dz*e.nx,v=dx*e.nx+dz*e.nz
      if(v<-.22||v>.266||Math.abs(t)>e.w*.5-.261)continue
      const door=entrance(b,m,e,{t},low+layer.h)
      if(!door||door.grade<low+layer.start-.061)continue
      const depth=(door.x-base.cx)*base.nx+(door.z-base.cz)*base.nz
      const outward=depth+.5*door.w*Math.abs(e.nz*base.nx-e.nx*base.nz)
      if(depth<-.26||outward>.382)continue
      const span=(door.x-base.cx)*base.nz-(door.z-base.cz)*base.nx
      if(Math.abs(span)+door.w*.5>base.w*.5-.051)continue
      return {e,a:{...a,clear:a.clear-outward},door,path:layer.path}
    }
  }
}

// Elliott Stables, the Fish Market and the Porters Avenue apartments
// each use a surveyed entrance. A generic door or its access-path mask
// would be disconnected from that geometry.
const surveyedEntrances=new Set([3972682,3954700,4012328,3919586,3919904,3919900,3919973,3919976,
  3973312,3973294,3973310,3972992,3973334,-165254630257,3972890])

// A long street wall on an embankment may be the back of the flats.
// Check for a level approach to a surveyed access lane before sending
// a path through a steep bank. Keep the public street address.
function laneLobby(b,m,door,clear,fronts,lines){
  if(clear<4.4||!lines)return
  const {x,z,nx,nz,grade}=door
  const reach=Math.min(clear,10.1)
  if(Math.abs(b.ground(x+nx*reach,z+nz*reach)-grade)<1.397)return
  const old=lobbyApproach(b.region,m,door)
  if(old?.way&&Math.abs(b.ground(old.bx,old.bz)-grade)<1.147)return
  let best,score=Infinity
  for(const e of lines){
    if(e.w<4.2||nx*e.nx+nz*e.nz>.381)continue
    const a=fronts.get(e)
    if(a&&!a.lobby)continue
    const {cx,cz}=e
    const route=b.region.roadAt(cx+e.nx*2,cz+e.nz*2,8,
      r=>(r.k===21||r.k===9&&!r.name)&&!(r.flags&6)&&Math.abs(r.tx*e.nz-r.tz*e.nx)>.796)
    if(!route)continue
    const d=(route.x-cx)*e.nx+(route.z-cz)*e.nz-route.road.half
    if(d<.479||d>9.336||d>score)continue
    const q=entrance(b,m,e,{t:0})
    if(!q)continue
    const path=lobbyApproach(b.region,m,q)
    if(path?.way!==route.road.id)continue
    const fall=Math.abs(b.ground(path.bx,path.bz)-q.grade)
    if(fall>Math.min(.611,.243+d*.083))continue
    const cost=d+3*fall+1.4*q.slope
    if(cost>=score)continue
    best={door:q,a:a||{street:true,clear:d,units:[],retail:false}}
    score=cost
  }
  return best
}

export function lobbyPlan(b,m,p,fronts,lines){
  if(!p.suite||p.distributed||!fronts.size||surveyedEntrances.has(m.id))return
  p.suite.upper=null
  p.suite.tenants=uphillShops(b,m,p,fronts)
  const records=buildingAddresses(b.region,m)
  const candidates=[]
  for(const [e,a]of fronts){
    if(e.w<2.602||a.units.some(u=>signedShop(u,p)))continue
    const numbers=records.get(a.streetName)
    const title=a.units.find(u=>u.label||u.primary)
    const priority=(a.streetName?8:a.street?3:0)+(title?3:0)+
      (numbers?14:0)+Math.min(24,e.w)*.297
    a.lobby={door:null,m}
    const unit=title||a.units[Math.floor(a.units.length*.5)]
    const observed=recordedLobby(b,m,e,unit)
    candidates.push({a,e,priority:priority+(observed?40:0),numbers,unit,observed})
  }
  candidates.sort((a,c)=>c.priority-a.priority)
  for(const {a,e,unit,numbers,observed} of candidates){
    const upper=!observed&&uphill(b,m,p,e,a,unit)
    const door=observed||upper?.door||entrance(b,m,e,unit)
    if(!door)continue
    const nearest=observed?a.units.find(q=>Math.abs(q.t-door.t)<q.w*.5):unit
    const number=nearest?.number||(numbers?.size===1?[...numbers][0]:'')
    // A sign acquired by the fallback title pass belongs on this one
    // entrance, even when the strongest street address is on a side road.
    const plan={m,door,number,title:p.title||''}
    if(upper){
      upper.a.lobby={...plan,path:upper.path}
      p.suite.upper={a:upper.a,e:upper.e}
    }else{
      const lane=!observed&&p.kind===3&&!p.title&&laneLobby(b,m,door,a.clear,fronts,lines)
      if(lane){
        lane.a.lobby={...plan,door:lane.door}
        fronts.set(lane.door.e,lane.a)
      }else a.lobby=plan
    }
    break
  }
}
