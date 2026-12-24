// Geometry and wall observations are joined by survey ID and exact plan.
// A sheet can acquire newer surveys independently of its skyline packet.
import {bandPages} from './architecture-band-index.js'
import {streetCladding} from './architecture-street-cladding-data.js'
import {structureStamp} from './architecture-plan-stamp.js'

const rows=new Map()
for(const data of Object.values(bandPages))for(const q of data.plans)rows.set(q.id,q)

export function bandSurvey(r){
  const q=rows.get(r[0])
  if(q&&q.r[3]===r[3]&&q.r[4]===r[4]&&q.r[6]===r[6]&&q.r[7]===r[7]&&
     q.r[8]===r[8]&&!r[10]?.length&&!r[12]?.length&&!r[13]?.length&&structureStamp(r)===q.stamp)return q
}

// Install after applying older site inventories. All associated controls
// must still match before moving a single wall or clearing an obsolete shed.
export function applyBands(i,j,list){
  const page=bandPages[i+'_'+j]
  if(!page)return
  const source=new Map(list.map((r,k)=>[r[0],k]))
  for(const q of page.plans){
    const r=list[source.get(q.id)]
    if(!r||structureStamp(r)!==q.before)return
    const fields=JSON.stringify(r.slice(2))
    if(fields!==JSON.stringify(q.original)&&(!q.coarse||fields!==JSON.stringify(q.coarse)))return
  }
  for(const [id,digest,fields] of page.drop){
    const r=list[source.get(id)]
    if(!r||structureStamp(r)!==digest||r[6]!==9||r.slice(9).some(q=>q?.length))return
    if(fields&&JSON.stringify(r.slice(2))!==JSON.stringify(fields))return
  }
  for(const q of page.plans){
    const r=q.r.slice()
    r[1]=r[1].slice()
    list[source.get(q.id)]=r
  }
  const retired=page.drop.map(([id])=>source.get(id)).sort((a,b)=>b-a)
  for(const at of retired)list.splice(at,1)
}

// Keep the original photographic rectification controls unchanged. Their
// wall endpoints in the new model are taken from the fitted outside ring.
function registeredWalls(raw){
  const q=rows.get(raw[0])
  if(!q||raw[1]!==q.before)return raw
  if(q.surface)return [q.id,q.stamp,...q.owner,q.surface]
  return [q.id,q.stamp,...q.owner,q.links.map(([i,...edge])=>edge.concat(raw[5][i].slice(4)))]
}

// The original rectified swatch observations remain immutable. Additional
// observations made after a plan re-fit refer to its new wall endpoints.
export const observedFaces=streetCladding.map(registeredWalls)
for(const q of rows.values())if(q.observed)observedFaces.push([q.id,q.stamp,...q.owner,q.observed])
