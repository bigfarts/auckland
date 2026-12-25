// Address points indicate separate homes beneath a continuous roof in
// Auckland's terraced streets. Use distinct measured parcels where they
// cut the wall into regular units. Otherwise the points themselves must
// lie inside that outline, face the same street and form a single row.
// Stacked apartments, units down a driveway and ambiguous clusters keep
// their existing shared entrance. Door and party-wall positions between
// the address points are estimates. A surveyed entrance can refine a
// door within its own unit without moving the boundaries.
import {noise,within} from './world.js'
import {entryPositions} from './architecture-threshold.js'
import {recordedRow} from './architecture-entrances.js'
import {unitStairs} from './architecture-steps.js'
import {parcelFront} from './architecture-parcel-front.js'

function positions(m,f,points){
  const e=f.front,w=e.w
  const homes=[],numbers=new Set()
  for(const a of points){
    if(a.street!==f.street||!a.number||!within(m.r[1],a.x-m.s.x,a.z-m.s.z,.1))continue
    const dx=a.x-e.cx,dz=a.z-e.cz
    const t=dx*e.nz-dz*e.nx,d=-dx*e.nx-dz*e.nz
    if(d<0||d>21||Math.abs(t)>w*.5-.82)return null
    numbers.add(a.number)
    homes.push({t,d,number:a.number})
  }
  const count=homes.length
  if(count<2||count>12||w/count>11.7)return null
  homes.sort((a,c)=>a.t-c.t)
  let min=Infinity,max=0,near=Infinity,far=-Infinity
  for(let i=0;i<count;i++){
    const {t,d}=homes[i]
    near=Math.min(near,d);far=Math.max(far,d)
    if(!i)continue
    const step=t-homes[i-1].t
    min=Math.min(min,step);max=Math.max(max,step)
  }
  if(min<3.04||max>12.87||max>2.23*min||far-near>Math.min(4.2,2.04+.355*min))return null
  if(homes[count-1].t-homes[0].t<w*(count>2?.442:.295))return null
  // The address sheet omits unit prefixes. A repeated civic number
  // is only usable on a regular row with strong multi-unit evidence.
  if(numbers.size!==count&&(numbers.size!==1||m.r[6]!==2||far-near>2.8||
      max>1.48*min||min<3.48||max>9.61))return null
  return homes
}

function segment(e,l,r){
  const middle=(l+r)*.5
  return {...e,x:e.cx+l*e.nz,z:e.cz-l*e.nx,u:e.cx+r*e.nz,v:e.cz-r*e.nx,
    cx:e.cx+middle*e.nz,cz:e.cz-middle*e.nx,w:r-l}
}

function localEntrance(world,m,f,lines,a,l,r,side){
  const e=f.front,w=r-l
  if(w<2.83||w>14.6)return null
  const mid=(l+r)*.5
  const edge=segment(e,l,r)
  const old=f.period==='villa'||f.period==='bungalow'
  const offset=Math.min(2.292,w*.5-(old?1.276:1.062))
  let t=mid+side*Math.max(.232,offset)
  // Keep a measured driveway if its full opening and the pedestrian
  // approach fit within one unit. Never copy it across all the homes.
  let garage=null
  const g=f.garage
  if(g&&g.t-g.w*.5>l+.151&&g.t+g.w*.5<r-.151){
    const test=g.t>mid?l+1.066:r-1.066
    if(Math.abs(test-g.t)>g.w*.5+.969){
      t=test
      garage=g
    }
  }
  const here={...f.door,t}
  const fit=entryPositions(world,m,lines,e,here,garage,f.period,f.neighbours,[l+.916,r-.916])
  const d=fit.door
  if(!d||fit.front!==e||d.t<l+.916||d.t>r-.916||d.head-d.y<1.968)return null
  if(world.blocked(d.x+e.nx*.771,d.z+e.nz*.771,.252,h=>h.id!==m.id))return null
  const local={...f,front:edge,number:a.number,door:{...d,t:d.t-mid},
    garage:garage?{...garage,t:garage.t-mid}:null}
  const steps=unitStairs(world,m,local)
  if(!steps||steps.room<1.911||steps.l< -w*.5||steps.r>w*.5)return null
  const full={...steps,e,x:d.t,l:steps.l+mid,r:steps.r+mid}
  if(steps.turn)full.originX=steps.originX+mid
  return {door:d,number:a.number,garage,steps:full,l,r,mid,local,localSteps:steps}
}

export function addressRow(world,m,f,lines,addresses){
  const e=f.front
  if(!f.door||f.period==='shed'||m.r[7]>3||m.r[3]>107)return
  const site=parcelFront(world,m,f,lines,addresses)
  if(site?.number)f.number=site.number
  if(!f.near||e.w<7.2||e.w>94)return
  const road=f.near.road
  const observed=!f.garage&&recordedRow(m,e)
  const parallel=f.street&&road.name===f.street&&Math.abs(road.tx*e.nz-road.tz*e.nx)>=.695
  // A civic point can be in its own front yard. Trust the parcel join
  // only if every door and any existing vehicle entrance fit as a group.
  if(site?.homes&&parallel&&!observed&&fitRow(world,m,f,lines,site.homes,'parcel'))return
  if(e.w<8.3)return
  // A reviewed shared approach may run into the site at right angles
  // to the address street. Require its complete regular row and leave
  // measured entrances and garages untouched.
  const court=f.courtCount&&!f.garage&&!observed&&f.street===road.name
  if(!observed&&!parallel&&!court)return
  const reach=.51*Math.hypot(m.c-m.a,m.d-m.b)
  const numbered=(parallel||court)&&positions(m,f,addresses(world,m.x,m.z,reach))
  if(court&&numbered?.length!==f.courtCount)return
  if(numbered||observed)fitRow(world,m,f,lines,numbered||observed,numbered?'address':'recorded')
}

function fitRow(world,m,f,lines,points,source){
  const e=f.front
  const pick=noise(m.x,m.z,m.id+172)
  const units=[]
  let l=-e.w*.5
  for(let j=0;j<points.length;j++){
    const a=points[j]
    const r=j===points.length-1?e.w*.5:a.r??(a.t+points[j+1].t)*.5
    const side=(pick<.5?-1:1)*(pick>.218&&pick<.858&&j%2?-1:1)
    const unit=localEntrance(world,m,f,lines,a,l,r,side)||
      localEntrance(world,m,f,lines,a,l,r,-side)
    if(!unit||source==='recorded'&&Math.abs(a.t-unit.door.t)>.01)return
    units.push(unit)
    l=r
  }
  if(source==='parcel'&&f.garage&&!units.some(q=>q.garage))return
  const shared=units[0].number===units[1].number
  const chosen=units.find(q=>q.garage)||!shared&&units.find(q=>q.number===f.number)||
    units.reduce((a,q)=>Math.abs(q.door.t-f.door.t)<Math.abs(a.door.t-f.door.t)?q:a)
  if(shared)for(const unit of units)if(unit!==chosen)unit.number=unit.local.number=''
  f.units=units
  f.door=chosen.door
  f.garage=chosen.garage
  f.number=chosen.number
  return true
}
