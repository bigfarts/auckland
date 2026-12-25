// Require the exact plan and context for a reviewed open space.
// Keep later roof surveys, named buildings and changed accesses.
import {within} from './world-math.js'
import {groundPlans} from './architecture-ground-data.js'
import {plazaPlans,plazaUses} from './architecture-plaza-data.js'
import {estatePlans} from './architecture-estate-data.js'
import {infieldPlans,infieldContext} from './architecture-infield-data.js'
import {vicinityStamp} from './architecture-passage-stamp.js'
import {restorePathCrowns} from './architecture-path-crowns.js'
import {openVictoria} from './architecture-victoria.js'
import {previousTerrace} from './architecture-compact-terraces.js'
import {pitchPlans} from './architecture-pitch-data.js'
import {routePlans} from './architecture-route-data.js'
import {venuePlans} from './architecture-venue-data.js'
import {commonsPlans} from './architecture-commons-data.js'
import {fieldPlans} from './architecture-field-data.js'
import {streetPlans} from './architecture-street-openings.js'
import {daldyLinks,replaceDaldy} from './architecture-daldy-plan.js'
import {pavingPlans} from './architecture-paving-data.js'
import {laneFallback,laneStamp,structureStamp} from './architecture-plan-stamp.js'

export function surfaceStamp(a,source){
  const [kind,,path]=a
  if(kind!==source||!path?.length||a.length!==3)return
  let h=Math.imul(2166136261^kind,16777619)
  h=Math.imul(h^path.length,16777619)
  for(const v of path)h=Math.imul(h^v,16777619)
  return h>>>0
}

export function padStamp(a){return surfaceStamp(a,7)}

export function openPaving(i,j,objects){
  open(objects,pavingPlans[i+'_'+j])
}

// The later review used the footprint inventory after the replacement
// sites and their standalone additions. Keep that inventory intact until
// those checks have run, then require the reviewed route or open area.
export function openGround(i,j,objects){
  open(objects,groundPlans[i+'_'+j])
  openPlazas(i,j,objects)
  clearEstates(i,j,objects)
  open(objects,streetPlans[i+'_'+j])
}

// A passage validates all sites in its neighbourhood before any further
// removals. Leave its complete inventory intact until that check is done.
export function openFields(i,j,objects){
  const key=i+'_'+j
  open(objects,fieldPlans[key])
  restorePathCrowns(key,objects.b,objects)
  if(i===1&&j===-1)openVictoria(objects)
  openInfields(objects,key)
  openMapped(objects,commonsPlans[key],true)
  openMapped(objects,venuePlans[key],false)
  openMapped(objects,routePlans[key],false)
  openMapped(objects,pitchPlans[key],false,key)
  if(i===0&&j===-2&&objects.r&&objects.d){
    replaceDaldy(objects.b,objects.r,objects.l)
    open(objects,daldyLinks)
  }
}

function openMapped(objects,page,checkedAddresses,key){
  // Check each nearby address, plan and route before removing either
  // of two adjacent structures. Keep all address records for lookup.
  if(page&&objects.d&&objects.r){
    // A refined witness outline changes two proofs at once. Recover
    // the survey-time ring only for that exact signed replacement.
    let contextRows=objects.b
    if(key)for(const entry of page){
      const k=objects.b.findIndex(r=>r[0]===entry[7])
      const original=k>=0&&previousTerrace(key,objects.b[k])
      if(!original)continue
      if(contextRows===objects.b)contextRows=objects.b.slice()
      contextRows[k]=original
    }
    const checked=page.filter(([id,,,,,,,,,context])=>{
      const r=objects.b.find(q=>q[0]===id)
      return r&&vicinityStamp({...objects,b:contextRows},[r],3)===context
    })
    open(objects,checked,checkedAddresses,contextRows)
  }
}

function openInfields(objects,key){
  // Old address points can outlive an entire row. Require every plan
  // and the exact surrounding addresses, walls and routes as one group.
  // Keep the addresses for lookup and abandon a changed group intact.
  const page=infieldPlans[key]
  if(!page||!objects.r||!objects.d||!objects.a)return
  const [,,,,digest,source]=page[0]
  if(!objects.a.some(a=>surfaceStamp(a,source)===digest))return
  const rows=[]
  for(const [id,stamp,kind,,,,witness,proof] of page){
    const r=objects.b.find(q=>q[0]===id)
    if(!r||!laneFallback(r,kind)||structureStamp(r)!==stamp)return
    if(!objects.b.some(q=>q[0]===witness&&structureStamp(q)===proof))return
    rows.push(r)
  }
  if(vicinityStamp(objects,rows,1.25)!==infieldContext[key])return
  for(const r of rows)objects.b.splice(objects.b.indexOf(r),1)
}

// A former plan can now cross several parking spaces or an entire
// residential street. Require its own unchanged fallback and the distinct
// occupied neighbour that was checked in the same LiDAR and OSM surveys.
function clearEstates(i,j,objects){
  const page=estatePlans[i+'_'+j]
  if(!page)return
  for(const [id,stamp,kind,owner,digest,use,paths] of page){
    const k=objects.b.findIndex(q=>q[0]===id)
    if(k<0)continue
    const r=objects.b[k]
    if(!laneFallback(r,kind)||structureStamp(r)!==stamp)continue
    if(objects.d?.some(([x,z])=>within(r[1],x,z,.1)))continue
    if(paths&&!paths.every(([id,sig])=>objects.r?.some(q=>q[0]===id&&laneStamp(q)===sig)))continue
    if(!objects.b.some(q=>q[0]===owner&&q[6]===use&&structureStamp(q)===digest))continue
    objects.b.splice(k,1)
  }
}

function openPlazas(i,j,objects){
  const key=i+'_'+j
  open(objects,plazaPlans[key])
  // Preserve occupied kiosks, their measured roofs and their collisions.
  for(const [id,stamp,signature,source,digest,name] of plazaUses[key]||[]){
    const r=objects.b.find(q=>q[0]===id)
    if(!r||structureStamp(r)!==stamp||!signature.every((v,k)=>r[k+3]===v))continue
    if(r.length>13||r[9]||r[10]?.length||r[11]?.length)continue
    if(!objects.a?.some(a=>surfaceStamp(a,source)===digest))continue
    r[6]=4
    r[9]=name
  }
}

function open(objects,page,checkedAddresses=false,witnessRows=objects.b){
  if(!page)return
  for(const [id,stamp,kind,way,digest,source=7,signature,witness,proof] of page){
    const index=objects.b.findIndex(r=>r[0]===id)
    if(index<0)continue
    const r=objects.b[index]
    if(signature){
      if(r.length!==9||r[6]!==kind||!signature.every((v,k)=>r[k+3]===v))continue
    }else if(!laneFallback(r,kind))continue
    if(structureStamp(r)!==stamp)continue
    if(!checkedAddresses&&objects.d?.some(([x,z])=>within(r[1],x,z,.1)))continue
    // An open field can be well away from the next standing roof.
    // Require the same separate building used to verify survey coverage.
    if(witness&&!witnessRows.some(q=>q[0]===witness&&structureStamp(q)===proof))continue
    const matched=way?objects.r?.some(q=>q[0]===way&&laneStamp(q)===digest):
      objects.a?.some(q=>surfaceStamp(q,source)===digest)
    if(matched)objects.b.splice(index,1)
  }
}
