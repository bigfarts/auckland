// Keep the original plan, cell, owner and vertical datum. A neighbouring
// tower's levels, title or upper contours do not belong to this plan.
import {identityPages as signedPages} from './architecture-identity-data.js'
import {pedestrianPages} from './architecture-pedestrian-covers.js'
import {openFramePages} from './architecture-open-frame-data.js'
import {registerPodium} from './architecture-podium-additions.js'
import {structureStamp} from './architecture-plan-stamp.js'
import {inventory} from './architecture-renewed.js'
import {canopyCRC} from './canopy-changes.js'
import {within} from './world-math.js'
import {coveredWalk} from './architecture-covered-walk.js'
import {coverSteps} from './architecture-retail-dimensions.js'
import {corners} from './architecture-rings.js'

function steppedDeck(id,path,stamp,i,j,split){
  const q=split||coverSteps[id]
  if(!q||!split&&q.stamp!==stamp)return
  const ring=corners(path,{x:i*1200,z:j*1200})
  const [x,z]=ring[q.edge],[u,v]=ring[(q.edge+1)%ring.length]
  const w=Math.hypot(u-x,v-z),nx=(z-v)/w,nz=(u-x)/w
  if(!(q.along>0&&q.along<w))return
  return {...q,nx,nz,distance:(a,c)=>(a-x)*nz-(c-z)*nx-q.along}
}

// Open frames carry the same complete survey, stamp and signed AKV2
// ownership as the enclosed buildings. Defer to a future page revision.
const identityPages={...openFramePages,...signedPages}
// Several footway roofs share a packed page with earlier corrections.
// Keep every existing registration if a newer page supersedes this one.
for(const [key,added] of Object.entries(pedestrianPages)){
  const prior=identityPages[key]
  if(!prior){identityPages[key]=added;continue}
  if(prior.size&&added.size&&prior.size.some((n,k)=>n!==added.size[k]))continue
  const sites=added.sites.filter(s=>!prior.sites.some(q=>q.source[0]===s.source[0]))
  identityPages[key]={size:prior.size||added.size,sites:prior.sites.concat(sites)}
}
const buildings=new Map(),fronts=new Map(),hosts=new Map()
for(const [key,page] of Object.entries(identityPages)){
  const [i,j]=key.split('_').map(Number)
  for(const site of page.sites){
    const [id,path,low,,,tone]=site.source,h=site.level-low
    const row=[id,path,low,h,site.crest?site.crest-low:h,tone,site.kind,site.levels||1,0,site.title||'']
    if(site.source[13]?.length)row.push([],[],null,site.source[13])
    let x=0,z=0
    if(site.slope){
      const X=path.filter((_,k)=>!(k&1)),Z=path.filter((_,k)=>k&1)
      x=i*1200+(Math.min(...X)+Math.max(...X))*.05
      z=j*1200+(Math.min(...Z)+Math.max(...Z))*.05
    }
    const vault=site.vault&&coveredWalk(path,i*1200,j*1200,site.vault)
    buildings.set(id,{...site,row,x,z,vault,step:steppedDeck(id,path,site.stamp,i,j,site.split)})
    // A single surveyed canopy can span several attached shop plans.
    for(const [host,stamp] of site.fronts??(site.adjacent?[site.adjacent]:[]))
      fronts.set(host,{stamp,source:site.source})
    if(site.addition)hosts.set(site.addition[0],site)
  }
}

export function identitySite(r){
  const s=buildings.get(r[0])
  if(s&&r[6]===s.kind&&r[3]===s.row[3]&&r[4]===s.row[4]&&r[7]===s.row[7]&&
     !r[8]&&!r[10]?.length&&!r[12]?.length&&!r[14]?.length&&structureStamp(r)===s.stamp&&
     (!r[13]?.length||JSON.stringify(r[13])===JSON.stringify(s.row[13])))return s
}

export function identityTop(s,x,z){
  if(s.step)return s.step.distance(x,z)<0?s.step.lower:s.step.upper
  if(s.vault)return s.vault.height(x,z)??s.level*.1
  return s.level*.1+(s.slope?(x-s.x)*s.slope[0]+(z-s.z)*s.slope[1]:0)
}

export function coveredAddition(r){
  const site=hosts.get(r[0])
  return !!site&&JSON.stringify(r)===JSON.stringify(site.addition)
}

// A canopy is already a separate measured polygon in front of these
// units. Keep the tenant text against the wall without another roof.
export function coveredBays(m,e,units){
  const site=fronts.get(m.id)
  if(!site||structureStamp(m.r)!==site.stamp)return
  const r=m.s.b.find(q=>q[0]===site.source[0])
  if(!r||!identitySite(r))return
  for(const u of units){
    const x=u.x-m.s.x,z=u.z-m.s.z
    const hit=t=>within(r[1],x+e.nx*1.18+e.nz*t,z+e.nz*1.18-e.nx*t,.1)
    if(hit(0)||hit(-u.w*.31)||hit(u.w*.31))u.covered=true
  }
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
    const site=buildings.get(r[0])
    if(site.addition){
      if(sky||inventory(rows)!==site.inventory||rows.some(v=>v[0]===site.addition[0]))continue
      rows.push(site.addition.slice())
    }
    const q=site.row.slice()
    q[1]=r[1]
    q[5]=r[5]
    rows[k]=q
    if(q[0]===-450283392)registerPodium(rows)
  }
}

// The companion has no old vertices. Append it only with the corrected
// canopy on the original page. Never claim a neighbouring vertex span.
export function coveredOutlook(i,j,p,n,rows){
  const page=identityPages[i+'_'+j]
  if(!page||!rows)return rows
  for(const site of page.sites){
    if(!site.addition)continue
    const entry=rows.find(q=>q.first===site.span[0]&&q.r&&identitySite(q.r)?.source===site.source)
    if(!entry||entry.parts||canopyCRC(p.subarray(0,n*6))!==site.positions)continue
    rows=rows.map(q=>q===entry?{...q,parts:[site.addition.slice()]}:q)
  }
  return rows
}

export function identityRanges(i,j){
  const page=identityPages[i+'_'+j]
  if(page?.size)return [...page.size,...page.sites.filter(s=>s.span).map(s=>[...s.span,buildings.get(s.source[0]).row])]
}
