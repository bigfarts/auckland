// Apartment replacements with separate ground and terrace extents.
// Match the complete record, including nested roof, colour and services,
// before removing any part of the old collection.
import {inventory} from './architecture-renewed.js'
import {laneStamp,structureStamp} from './architecture-plan-stamp.js'

export function apartmentStamp(row){
  const code=JSON.stringify(row)
  let h=2166136261
  for(let k=0;k<code.length;k++)h=Math.imul(h^code.charCodeAt(k),16777619)
  return h>>>0
}

export function apartmentSite(site){
  const {i,j,axis,stamp,routes,former,counts,units,name}=site
  const [x,z,a]=axis,c=Math.cos(a),s=Math.sin(a)
  const point=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
  const ring=path=>path.flatMap(q=>{
    const [u,v]=point(...q)
    return [Math.round((u-i*1200)*10),Math.round((v-j*1200)*10)]
  })
  // A resurvey can retain the single original ID. It still has to
  // match the entire prior record and there must be no other copy.
  const same=site.retain&&units.length===1&&former.length===1&&units[0].id===former[0][0]
  const collision=rows=>same?rows.filter(r=>r[0]===units[0].id).length!==1:
    rows.some(r=>lookup.has(r[0]))
  const lookup=new Map(units.map(u=>[u.id,u]))
  const aprons=[]
  for(const u of units){
    const {id,base,eave,peak,trace,tiers,walks,tone,levels}=u
    const h=Math.round(base*10),height=y=>Math.round(y*10)-h
    u.record=JSON.stringify([id,ring(trace),h,height(eave),height(peak),tone,u.kind??3,levels,0,
      u.parent?'':u.name??name,tiers.map(([y,r])=>[height(y),ring(r)]),[]])
    const pads=walks.map(path=>{
      aprons.push([id,-1,ring([...path,path[0]]),[]])
      const us=path.map(p=>p[0]),vs=path.map(p=>p[1])
      const left=Math.min(...us),back=Math.min(...vs)
      return {points:path.map(p=>point(...p)),entrance:id,cx:x,cz:z,nx:-s,nz:c,left,back,
        width:Math.max(...us)-left,depth:Math.max(...vs)-back}
    })
    u.approach={pads,stalls:[]}
  }
  // A tall block already has a direct skyline row. In that case only
  // the displaced low buildings have packed triangles to retire.
  site.spans=[...counts,...former.filter(row=>row.at(-1)).map(row=>[...row.at(-1),null])]
  if(site.sky){
    site.replaceSky=rows=>{
      const [hash,id,signature]=site.sky
      if(inventory(rows)!==hash||collision(rows))return
      const k=rows.findIndex(r=>r[0]===id)
      if(k<0||apartmentStamp(rows[k])!==signature)return
      rows.splice(k,1,...units.map(u=>JSON.parse(u.record)))
    }
  }else for(const [index,u] of units.entries())site.spans[2+index][3]=JSON.parse(u.record)
  site.point=point
  site.unit=r=>{
    const u=r&&lookup.get(r[0])
    return u&&JSON.stringify(r)===u.record?u:undefined
  }
  site.aprons=(sheet,sites)=>sheet.i===i&&sheet.j===j&&
    units.every(u=>sheet.b?.some(r=>site.unit(r)===u))?sites.concat(aprons):sites
  site.replace=({b,r,a})=>{
    if(!r||inventory(b)!==stamp||collision(b))return
    if(routes.some(([id,h])=>!r.some(q=>q[0]===id&&laneStamp(q)===h)))return
    if(site.surfaces?.some(([kind,h])=>!a?.some(q=>q[0]===kind&&apartmentStamp(q)===h)))return
    const slots=[]
    for(const [id,d,...digests] of former){
      const k=b.findIndex(row=>row[0]===id),row=b[k]
      if(!row||structureStamp(row)!==d||!digests.slice(0,-1).includes(apartmentStamp(row)))return
      slots.push(k)
    }
    for(const k of slots.sort((a,b)=>b-a))b.splice(k,1)
    b.splice(slots.at(-1),0,...units.map(u=>JSON.parse(u.record)))
  }
  return site
}
