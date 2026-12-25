// These sheets store an original AKV2 span and its audited contour
// together. Cache pages separately for eroded infill and for alignments
// supported by measured eaves. The source archive stays immutable.
import {gunzipSync} from '../../vendor/three/fflate.module.js'
import {infillPages} from './architecture-infill-data.js'
import {rememberPlacement} from './architecture-placement.js'
import {offsetPages} from './architecture-offset-data.js'
import {alignmentPages} from './architecture-alignment-data.js'
import {structureStamp} from './architecture-plan-stamp.js'
import {sectionData} from './architecture-section-data.js'

// The photo survey refines a handful of translated rings. Apply it in
// the same place for the pedestrian surface, collisions and skyline.
const contours=new Map(sectionData.filter(q=>q.contour).map(q=>[q.id,q.contour]))

export function readRegistration(data){
  if(typeof data!=='string')return data
  const raw=atob(data),bytes=new Uint8Array(raw.length)
  for(let k=0;k<raw.length;k++)bytes[k]=raw.charCodeAt(k)
  return JSON.parse(new TextDecoder().decode(gunzipSync(bytes)))
}

const cache=new Map()
export function infillPage(i,j){
  return planPage(i+'_'+j,infillPages)
}
export function alignmentPage(i,j){
  return planPage(i+'_'+j,alignmentPages)
}
export function offsetPage(i,j){
  return planPage(i+'_'+j,offsetPages)
}
function planPage(key,source){
  const raw=source[key]
  if(!raw)return
  let page=cache.get(raw)
  if(!page){
    page=readRegistration(raw)
    page.byId=new Map(page.slice(2).map(q=>[q[3][0],q]))
    if(cache.size>=16)cache.delete(cache.keys().next().value)
    cache.set(raw,page)
  }
  return page
}

export function applyInfill(i,j,rows,rebase){
  const page=infillPage(i,j),aligned=alignmentPage(i,j)
  const offsets=offsetPage(i,j)
  if(!page&&!aligned&&!offsets)return
  for(const r of rows){
    const edit=page?.byId.get(r[0])||aligned?.byId.get(r[0])||offsets?.byId.get(r[0])
    if(!edit||structureStamp(r)!==edit[5])continue
    const [,,,source,path,,refit]=edit
    if(r[10]?.length||r[13]?.length||r[14]?.length||
       r[3]!==source[3]||r[4]!==source[4]||r[6]!==source[6]||
       r[7]!==source[7]||r[8]!==source[8])continue
    // Preserve any newer survey. An explicit profile is already fitted
    // to the replacement origin and may include newly measured ridges.
    const shape=source[12]
    if(r[12]?.length&&(r[12].length!==shape?.length||r[12].some((v,k)=>v!==shape[k])))continue
    const next=path.slice()
    if(offsets?.byId.get(r[0])===edit)rememberPlacement(i,j,r,next)
    if(shape){
      r[9]??=''
      r[10]??=[]
      r[11]??=[]
      r[12]=refit?refit.slice():shape
      if(!refit)rebase(r,path)
    }
    r[1]=next
    const measure=contours.get(r[0])
    if(measure&&structureStamp(r)===measure.prior&&measure.planes.length===r[12]?.length&&
       r[12].every((n,k)=>Math.abs(n-measure.planes[k])<.00001)){
      rebase(r,measure.path)
      r[1]=measure.path.slice()
    }
  }
}
