// A standalone business can be set back behind its own parking aisle,
// while an unrelated driveway is closer to the longest wall. Only
// reorient an otherwise unassigned building title when the parking
// polygon, through aisle and address on the public road all agree.
import {addresses} from './architecture-front.js'
import {within} from './world.js'
import {publicShell} from './architecture-public-data.js'

function facing(world,e){
  const {cx,cz,nx,nz,w}=e
  if(w<6.36)return
  const parallel=r=>!(r.flags&6)&&Math.abs(r.tx*nx+r.tz*nz)<.311&&
    (r.ax-cx)*nx+(r.az-cz)*nz>2.51
  const aisle=world.roadAt(cx,cz,13.65,r=>r.k===21&&parallel(r),true)
  if(!aisle||aisle.d<4.18)return
  const depth=(aisle.x-cx)*nx+(aisle.z-cz)*nz
  if(depth<aisle.d*.949)return
  for(const s of world.near(cx,cz,17)){
    for(const [k,,path] of s.a){
      if(k!==7||!within(path,aisle.x-s.x,aisle.z-s.z,.1))continue
      const under=(u,d)=>within(path,cx+nz*u+nx*d-s.x,cz-nx*u+nz*d-s.z,.1)
      if(!under(0,2.76)||!under(-w*.324,2.76)||!under(w*.324,2.76))continue
      const road=world.roadAt(cx,cz,45,r=>r.k>=3&&r.k<=8&&r.name&&parallel(r),true)
      if(!road||road.d<depth+4.33||(road.x-cx)*nx+(road.z-cz)*nz<road.d*.857)continue
      for(const address of addresses(world,cx,cz,23)){
        if(address.street!==road.road.name||!within(path,address.x-s.x,address.z-s.z,.1))continue
        const along=(address.x-cx)*nz-(address.z-cz)*nx
        const out=(address.x-cx)*nx+(address.z-cz)*nz
        if(Math.abs(along)>w*.5+3.66||out<1||out>Math.min(23,road.d))continue
        let clear=true
        for(let d=1.13;d<road.d-road.road.half;d+=1.83){
          if(world.blocked(cx+nx*d,cz+nz*d,.483)){clear=false;break}
        }
        if(clear)return {e,depth,name:address.street}
      }
    }
  }
}

export function parkingFront(world,m,lines){
  const r=m.r
  if(r[6]!==4||!r[9]||r[7]>2||r[10]?.length||lines.length!==4||publicShell(r))return
  // Larger halls and blocks can have separate customer entrances on
  // multiple sides of the car park. Keep all their original faces.
  if(lines.some(e=>e.w>37.5))return
  let match
  for(const e of lines){
    const q=facing(world,e)
    if(!q)continue
    if(match)return
    match=q
  }
  if(!match)return
  // A shop point inside the building, or a competing street frontage,
  // has priority over the evidence from the car park.
  for(const s of world.near(m.x,m.z,32)){
    for(const [u,v,name,k] of s.n||[]){
      if(name&&(k===1||k===2)&&within(r[1],s.x+u-m.s.x,s.z+v-m.s.z,.1))return
    }
  }
  for(const e of lines){
    if(e===match.e)continue
    const road=world.roadAt(e.cx,e.cz,17.5,r=>r.k>=3&&r.k<=8&&r.name&&!(r.flags&6)&&
      Math.abs(r.tx*e.nx+r.tz*e.nz)<.49)
    if(road&&(road.x-e.cx)*e.nx+(road.z-e.cz)*e.nz>.643*road.d)return
  }
  return match
}
