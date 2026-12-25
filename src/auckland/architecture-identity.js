// Keep the original plan, cell, owner and vertical datum. A neighbouring
// tower's levels, title or upper contours do not belong to this plan.
import {identityPages} from './architecture-identity-data.js'
import {registerPodium} from './architecture-podium-additions.js'
import {structureStamp} from './architecture-plan-stamp.js'

const buildings=new Map()
for(const [key,page] of Object.entries(identityPages)){
  const [i,j]=key.split('_').map(Number)
  for(const site of page.sites){
    const [id,path,low,,,tone]=site.source,h=site.level-low
    const row=[id,path,low,h,h,tone,site.kind,site.levels||1,0,site.title||'']
    if(site.source[13]?.length)row.push([],[],null,site.source[13])
    let x=0,z=0
    if(site.slope){
      const X=path.filter((_,k)=>!(k&1)),Z=path.filter((_,k)=>k&1)
      x=i*1200+(Math.min(...X)+Math.max(...X))*.05
      z=j*1200+(Math.min(...Z)+Math.max(...Z))*.05
    }
    buildings.set(id,{...site,row,x,z})
  }
}

export function identitySite(r){
  const s=buildings.get(r[0])
  if(s&&r[6]===s.kind&&r[3]===s.row[3]&&r[4]===r[3]&&r[7]===s.row[7]&&
     !r[8]&&!r[10]?.length&&!r[12]?.length&&!r[14]?.length&&structureStamp(r)===s.stamp&&
     (!r[13]?.length||JSON.stringify(r[13])===JSON.stringify(s.row[13])))return s
}

export function identityTop(s,x,z){
  return s.level*.1+(s.slope?(x-s.x)*s.slope[0]+(z-s.z)*s.slope[1]:0)
}

export function applyIdentities(i,j,rows,sky=false){
  const page=identityPages[i+'_'+j]
  if(!page)return
  for(const {source,stamp,sky:tint} of page.sites){
    const k=rows.findIndex(r=>r[0]===source[0])
    if(k<0)continue
    const r=rows[k]
    if(structureStamp(r)!==stamp)continue
    // A direct skyline swatch is already shaded. An overview can be
    // requested without the optional roof layer and its empty slots.
    const coarse=source.length>12&&(r.length===12||r.length===9&&!source[9]&&!source[10].length&&!source[11].length)
    const match=coarse?source.slice(0,r.length):source.slice()
    if(sky&&tint!=null)match[5]=tint
    if(JSON.stringify(r)!==JSON.stringify(match))continue
    const q=buildings.get(r[0]).row.slice()
    q[1]=r[1]
    q[5]=r[5]
    rows[k]=q
    if(q[0]===-450283392)registerPodium(rows)
  }
}

export function identityRanges(i,j){
  const page=identityPages[i+'_'+j]
  if(page?.size)return [...page.size,...page.sites.filter(s=>s.span).map(s=>[...s.span,buildings.get(s.source[0]).row])]
}
