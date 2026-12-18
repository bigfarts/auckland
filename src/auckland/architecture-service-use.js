// Use the same matched footprint on the main thread and in every worker.
// Apply after the roof and access overlays so a reassigned station canopy,
// detailed return or occupied second level always keeps its own renderer.
import {serviceRole} from './architecture-service-plan.js'

export function applyOutbuilding(r){
  if(r[7]!==1||r[3]>44||r[4]>61||r[9]||r[10]?.length||r[11]?.length||r[13]?.length)return
  const role=serviceRole(r[0])
  if(role==='greenhouse'&&(r[6]===1||r[6]===3||r[6]===6))r[6]=9
  if(r[6]===1&&(role==='garage'||role==='shed')&&r[3]<=36&&r[4]<=51&&r[4]-r[3]<24)r[6]=9
}
