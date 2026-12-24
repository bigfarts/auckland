// Door numbers in a row are often ambiguous geometrically. Only lift
// that ambiguity where the named ground-floor business carries a street
// and house number and NZ Addresses puts the same civic point inside.
import {addresses} from './architecture-front.js'
import {within} from './world.js'
import {markedStreet} from './architecture-shop-street.js'
import {publicShell} from './architecture-public-data.js'

function aligned(e,u,p){
  const dx=p.x-e.cx,dz=p.z-e.cz
  const across=dx*e.nz-dz*e.nx-u.t
  const depth=-dx*e.nx-dz*e.nz
  return Math.abs(across)<=u.w*.5+.74&&depth>=-3&&depth<=22
}

// Name points may be rounded onto the neighbouring slot. Preserve the
// lettering, door and path. Do not transfer a number between occupants.
export function pairShopNumbers(region,m,p,fronts,labels){
  if(!labels.length||p.kind!==4&&p.kind!==5||p.suite||p.special||p.hall||p.distributed||
     Math.max(m.c-m.a,m.d-m.b)>95.6||publicShell(m.r))return
  const plans=[]
  for(const [e,a] of fronts){
    if(!a.street||!a.streetName||a.court||a.rear||!a.retail)continue
    for(const u of a.units){
      if(!u.access||!u.label?.k||u.above||!aligned(e,u,u.label))continue
      const info=markedStreet(u.label)
      if(!info?.number||info.level||info.street!==a.streetName||
         u.number&&u.number!==String(info.number))continue
      const shared=labels.some(q=>{
        if(q===u.label)return false
        const r=markedStreet(q)
        return r?.number===info.number&&r.street===info.street
      })
      if(!shared)plans.push({e,u,street:info.street,number:String(info.number)})
    }
  }
  if(!plans.length)return
  const r=Math.hypot(m.c-m.a,m.d-m.b)*.5+.6
  for(const q of addresses(region,m.x,m.z,r)){
    for(const item of plans){
      if(q.number!==item.number||q.street!==item.street)continue
      if(!within(m.r[1],q.x-m.s.x,q.z-m.s.z,.1))continue
      if(item.point)item.repeated=true
      else item.point=q
    }
  }
  for(const {e,u,point,number,repeated} of plans){
    if(!point||repeated||!aligned(e,u,point))continue
    let old,conflict=false
    for(const [wall,a] of fronts)for(const slot of a.units)if(slot!==u&&slot.number===number){
      if(old||wall!==e||slot.label||slot.above)conflict=true
      old=slot
    }
    if(conflict)continue
    if(old)delete old.number
    u.plate=u.number?'confirmed':old?'moved':'added'
    u.number=number
  }
}
