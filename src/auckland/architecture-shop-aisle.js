// A standalone business can be set back behind its own parking aisle,
// while an unrelated driveway is closer to the longest wall. Only
// reorient an otherwise unassigned building title when the parking
// polygon, through aisle and address on the public road all agree.
import {addresses} from './architecture-front.js'
import {within} from './world.js'
import {publicShell} from './architecture-public-data.js'
import {surveyedCourt} from './architecture-shop-rows.js'
import {markedStreet} from './architecture-shop-street.js'
import {entryBay} from './architecture-shop-entry.js'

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

// An address can refer to the end of a strip, while all its entrances
// open along the adjacent car park. Keep the original window returns.
// Reorient only a single street's intact row, with a distinct accessible
// opening for every tenant and a parallel customer aisle outside.
export function courtDoors(b,m,lines,p,labels,fronts,inventory){
  const row=surveyedCourt(m.r)
  if(!row||labels.length!==row.units)return
  const e=lines[row.edge],end=lines[row.end],a=fronts.get(e)
  if(!a||!end||!fronts.has(end))return
  const world=b.region,{cx,cz,nx,nz,w}=e
  const road=world.roadAt(end.cx,end.cz,18,r=>r.id===row.street&&!(r.flags&6))
  const aisle=world.roadAt(cx,cz,14,r=>r.id===row.aisle&&!(r.flags&6)&&
    Math.abs(nx*r.tx+nz*r.tz)<.18)
  if(!road?.road.name||!aisle||(aisle.x-cx)*nx+(aisle.z-cz)*nz<6.2)return
  const depth=row.inset[row.edge]+3.49
  if(!m.s.a.some(([k,,path])=>k===7&&[-.31,0,.31].every(f=>
    within(path,cx+nz*w*f+nx*depth-m.s.x,cz-nx*w*f+nz*depth-m.s.z,.1))))return
  const street=road.road.name
  const order=[]
  for(const label of labels){
    const mark=markedStreet(label)
    if(mark?.street!==street||mark.level)return
    const x=label.x-cx,z=label.z-cz
    const t=x*nz-z*nx,d=-x*nx-z*nz
    if(Math.abs(t)>w*.5-.98||d<1.25||d>6.82)return
    order.push({t,d,label:{...label,food:mark.food}})
  }
  order.sort((a,c)=>a.t-c.t)
  const depths=order.map(q=>q.d)
  if(Math.max(...depths)-Math.min(...depths)>2.5||order.at(-1).t-order[0].t<w*.55)return
  const units=[]
  let left=-w*.5
  for(let i=0;i<order.length;i++){
    const {t,label}=order[i],next=order[i+1]
    if(next&&next.t-t<3.1)return
    const right=next?.5*(t+next.t):w*.5
    if(right-left<3.24)return
    const mid=.5*(left+right),x=cx+mid*nz,z=cz-mid*nx
    const unit={x,z,t:mid,w:right-left,label,grade:b.ground(x+nx*.3,z+nz*.3)}
    const door=entryBay(b,m,e,unit,p,true,m.r[2]*.1+row.deck-.43)
    if(!door)return
    units.push({...unit,entry:door.index,access:true,threshold:door,grade:door.grade})
    left=right
  }
  for(const [edge,face] of fronts){
    if(edge===e)continue
    const turn=edge===lines[row.turn]
    if(!turn&&edge!==end&&!face.units.some(u=>u.label))continue
    const neighbour=order[turn||row.end<row.edge?0:order.length-1]
    const {cx:x,cz:z}=edge
    face.units=[{x,z,t:0,w:edge.w,grade:b.ground(x,z),access:false,
      stock:inventory(neighbour.label,true,p.seed)}]
    face.depth=turn?row.inset[row.turn]:0
    if(turn){face.head=row.returnDeck-.41;face.thickness=.41;face.sheltered=true}
  }
  Object.assign(a,{court:street,units,depth:row.inset[row.edge],head:row.deck-.41,thickness:.41,sheltered:true})
}
