// Geometry and wall observations are joined by survey ID and exact plan.
// A sheet can acquire newer surveys independently of its skyline packet.
import {garageProjection} from './architecture-garage-returns.js'
import {rememberFinish} from './architecture-placement.js'
import {storeySurvey,applyStoreys} from './architecture-stepped-plan.js'
import {foldedCourts} from './architecture-rebuilt-data.js'
import {sectionData} from './architecture-section-data.js'
import {bandPages} from './architecture-band-index.js'
import {streetCladding} from './architecture-street-cladding-data.js'
import {ringPages} from './architecture-ring-data.js'
import {fittedPages} from './architecture-tint-volumes-data.js'
import {panelTints} from './architecture-panel-tints-data.js'
import {wallTints} from './architecture-wall-tints-data.js'
import {structureStamp} from './architecture-plan-stamp.js'

const rows=new Map()
for(const data of Object.values(bandPages))for(const q of data.plans)rows.set(q.id,q)

// A detached outer wall with one continuous pitch retains ordinary
// doors, windows, collision and walking tiers. Each site stands alone.
const outlines=new Map()
for(const page of Object.values(ringPages))for(const q of page.plans)outlines.set(q.id,q)
const fitted=new Map()
for(const {plans} of Object.values(fittedPages))for(const q of plans)fitted.set(q.id,q)
export function applyPerimeters(i,j,list){
  const key=i+'_'+j
  applyRings(ringPages[key],list)
  applyRings(fittedPages[key],list)
}
function applyRings(page,list){
  if(!page)return
  for(const q of page.plans){
    const k=list.findIndex(r=>r[0]===q.id)
    if(k<0||structureStamp(list[k])!==q.before)continue
    const fields=JSON.stringify(list[k].slice(2))
    if(fields!==JSON.stringify(q.original)&&fields!==JSON.stringify(q.coarse))continue
    list[k]=q.r.map(v=>Array.isArray(v)?v.slice():v)
  }
}
// A continuous measured hedge can rule out a randomly proposed
// street-facing shutter. Preserve any mapped or later measured approach.
export function screenedPanel(m,e){
  const q=fitted.get(m.id)
  return q?.sections.capture?.screened&&q.panel.every((x,i)=>Math.abs(x*.1-[e.x,e.z,e.u,e.v][i])<.002)&&
    volumeSurvey(m.r)
}
export function surveyedProjection(r){
  if(r[6]===9)return garageProjection(r)
  const q=outlines.get(r[0])
  if(q&&r[3]===q.r[3]&&r[4]===q.r[4]&&r[6]===1&&r[7]===q.r[7]&&r[8]===q.r[8]&&
     !r[10]?.length&&r[12]?.length===6&&q.r[12].every((n,k)=>n===r[12][k])&&
     structureStamp(r)===q.stamp)return q.projection
}

// Some calibrated sections add height changes along an existing wall.
// Keep the original perimeter, address controls and garage approach.
const volumes=new Map(sectionData.concat(foldedCourts).map(q=>[q.id,q]))
export function volumeSurvey(r){
  const q=volumes.get(r[0])
  if(!q){
    const house=fitted.get(r[0])
    if(!house)return storeySurvey(r)
    if(house.r[3]===r[3]&&house.r[4]===r[4]&&r[6]===1&&r[7]===2&&house.r[8]===r[8]&&
       !r[10]?.length&&!r[11]?.length&&!r[12]?.length&&!r[13]?.length&&!r[14]?.length&&
       structureStamp(r)===house.stamp)return {...house,r,volumes:true}
    return
  }
  const [floor,eaves,peak,type,count,style,planes]=q.source
  if(r[2]===floor&&r[3]===eaves&&r[4]===peak&&r[6]===type&&r[7]===count&&r[8]===style&&
     !r[10]?.length&&!r[11]?.length&&!r[13]?.length&&!r[14]?.length&&r[12]?.length===planes.length&&
     planes.every((v,k)=>Math.abs(v-r[12][k])<.00001)&&structureStamp(r)===q.stamp)
    return {...q,r,volumes:true}
}

// A successful photo registration takes precedence over an age estimate.
// Check IDs cheaply before examining the small number of matching plans.
export function registeredElevation(r){
  if(volumes.has(r[0]))return volumeSurvey(r)?.sections.elevation
}

export function bandSurvey(r){
  const q=rows.get(r[0])
  if(!q)return volumeSurvey(r)
  if(q.r[3]===r[3]&&q.r[4]===r[4]&&q.r[6]===r[6]&&q.r[7]===r[7]&&
     q.r[8]===r[8]&&!r[10]?.length&&!r[12]?.length&&!r[13]?.length&&structureStamp(r)===q.stamp)return q
}

// Install after applying older site inventories. All associated controls
// must still match before moving a single wall or clearing an obsolete shed.
export function applyBands(i,j,list){
  applyStoreys(i,j,list)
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
    const k=source.get(q.id)
    if(q.retainFinish)rememberFinish(i,j,r,list[k])
    list[k]=r
  }
  const retired=page.drop.map(([id])=>source.get(id)).sort((a,b)=>b-a)
  for(const at of retired)list.splice(at,1)
}

// Keep the original photographic rectification controls unchanged. Their
// wall endpoints in the new model are taken from the fitted outside ring.
function registeredWalls(raw){
  const q=rows.get(raw[0])??outlines.get(raw[0])
  if(!q||raw[1]!==q.before)return raw
  if(q.surface)return [q.id,q.stamp,...q.owner,q.surface]
  return [q.id,q.stamp,...q.owner,q.links.map(([i,...edge])=>edge.concat(raw[5][i].slice(4)))]
}

// A colour sample has no opening or address information. Reattach its
// measured direction and salt only after both ends have been registered.
export const fittedTints=wallTints.map(raw=>{
  const q=fitted.get(raw[0])
  if(!q||q.before!==raw[1])return raw
  return [q.id,q.stamp,...q.owner,q.r[6],q.r[3],...q.panel,q.coating??raw[11]]
})

// A covered approach moves the old sample from a solid wall to
// the corresponding suspended gable. Keep both original endpoints
// so a later change to the tint survey invalidates this transfer.
export const fittedPanels=panelTints.map(raw=>{
  const q=rows.get(raw[0]),cover=q?.sections.carport
  if(!cover||raw[1]!==q.before||cover.from.some((v,j)=>raw[7+j]!==v))return raw
  return [q.id,q.stamp,...q.owner,q.r[6],q.r[3],...cover.panel,raw[11]]
})

// Additional observations made after a plan re-fit refer to its new
// wall endpoints. The original rectification remains unchanged.
export const observedFaces=streetCladding.map(registeredWalls)
for(const q of rows.values())if(q.observed)observedFaces.push([q.id,q.stamp,...q.owner,q.observed])
