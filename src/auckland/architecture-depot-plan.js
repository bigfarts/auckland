// Whole redevelopments. Keep the mapped plan IDs and ground outlines
// separate from the roof and canopy extents. No old span may be claimed
// twice and every approach and neighbour must still match the survey.
import {inventory} from './architecture-renewed.js'
import {laneStamp} from './architecture-plan-stamp.js'
import {roofIdentity} from './roof-levels.js'

export function depotSite(site){
  const {i,j,axis,units,former,counts}=site
  const [x,z,a]=axis,c=Math.cos(a),s=Math.sin(a)
  const point=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
  const ring=path=>path.flatMap(args=>{
    const [u,v]=point(...args)
    return [Math.round((u-i*1200)*10),Math.round((v-j*1200)*10)]
  })
  for(const u of units){
    const {id,base,eave,peak,trace,yards}=u
    const h=Math.round(base*10)
    const row=[id,ring(trace),h,Math.round(eave*10)-h,Math.round(peak*10)-h,u.tone,6,u.levels??2,0]
    u.record=JSON.stringify(row)
    u.paving=yards.map(p=>[id,-1,ring([...p,p[0]]),[]])
    u.pads=yards.map(path=>{
      const us=path.map(p=>p[0]),vs=path.map(p=>p[1])
      const left=Math.min(...us),back=Math.min(...vs)
      return {points:path.map(p=>point(...p)),entrance:id,cx:x,cz:z,nx:-s,nz:c,left,back,
        width:Math.max(...us)-left,depth:Math.max(...vs)-back,lot:true}
    })
  }
  site.spans=[...counts,...former.map(([,,,span],k)=>
    [...span,k<units.length?JSON.parse(units[k].record):null])]
  site.point=point
  site.unit=r=>units.find(q=>r[0]===q.id&&JSON.stringify(r)===q.record)
  return site
}

export function replaceDepot(site,{b,r}){
  if(!r||inventory(b)!==site.stamp)return
  if(site.routes.some(([id,h])=>!r.some(q=>q[0]===id&&laneStamp(q)===h)))return
  if(site.units.some(u=>b.some(q=>q[0]===u.id)))return
  const indices=[]
  for(const [id,plain,detail] of site.former){
    const k=b.findIndex(q=>q[0]===id),row=b[k]
    if(!row||row[9]||row[10]?.length||row[11]?.length||row[12]?.length||row.length>14)return
    if(roofIdentity(row)!==(row[13]?.length?detail:plain))return
    indices.push(k)
  }
  indices.sort((a,b)=>b-a)
  for(const k of indices)b.splice(k,1)
  b.splice(indices.at(-1),0,...site.units.map(q=>JSON.parse(q.record)))
}

export function depotCourt(site,unit,world,clear){
  const stalls=[]
  for(const [index,[u,v,w,tu,tv]] of unit.bays.entries()){
    const [x,z]=site.point(u,v)
    const [a,b]=site.point(u+tu,v+tv)
    const len=Math.hypot(a-x,b-z),tx=(a-x)/len,tz=(b-z)/len
    if(!clear(world,x,z,-tx,-tz))continue
    const bay={x,z,tx,tz,width:w,depth:5,id:unit.id,index}
    if(unit.painted)bay.painted=true
    stalls.push(bay)
  }
  return {pads:unit.pads,stalls}
}

export function depotAprons(site,s,prior){
  if(s.i!==site.i||s.j!==site.j)return prior
  for(const r of s.b){
    const unit=site.unit(r)
    if(unit)prior=prior.concat(unit.paving)
  }
  return prior
}

export function depotCuts(site,sheet,cx,cz,radius,paths){
  if(!sheet.b.some(site.unit))return
  for(const [u,v,l,d,w] of site.cuts){
    const [ax,az]=site.point(u,v),[bx,bz]=site.point(l,d)
    if(Math.abs(bx-cx)>radius+16||Math.abs(bz-cz)>radius+16)continue
    const n=Math.ceil(w/3),half=w/n
    const cuts=paths.garageCuts??=[]
    for(let k=0;k<n;k++){
      const t=((2*k+1)*half-w)/Math.hypot(bx-ax,bz-az)
      const dx=(bz-az)*t,dz=(ax-bx)*t
      cuts.push({ax:ax+dx,az:az+dz,bx:bx+dx,bz:bz+dz,half,drive:true})
    }
  }
}
