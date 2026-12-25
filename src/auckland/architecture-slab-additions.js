// The previous survey predates these large buildings. There is no
// old ID or triangle range to replace. Verify the complete footprint
// inventory and approaches on the walking sheet, and independently
// the full AKV2 position stream before adding any distant vertices.
import {inventory} from './architecture-renewed.js'
import {laneStamp} from './architecture-plan-stamp.js'
import {canopyCRC as positionCRC} from './canopy-changes.js'
import {awatea} from './architecture-awatea-plan.js'
import {landing} from './architecture-te-tiki-plan.js'

function site(i,j){
  if(i===6&&j===9)return awatea
  if(i===0&&j===12)return landing
}

export function addSlabs(i,j,{b,r}){
  const data=site(i,j)
  if(!data||!r||inventory(b)!==data.stamp)return
  if(data.routes.some(([id,h])=>!r.some(q=>q[0]===id&&laneStamp(q)===h)))return
  const rows=data.records.map(q=>JSON.parse(q))
  if(!rows.some(q=>b.some(w=>w[0]===q[0])))b.push(...rows)
}

export function slabOutlook(i,j,p,n,size,prior){
  const data=site(i,j)
  if(!data||data.vertices!==n||data.indices!==size||positionCRC(p.subarray(0,6*n))!==data.checksum)return prior
  const [r,...parts]=data.records.map(q=>JSON.parse(q))
  const added=q=>q&&[r,...parts].some(a=>a[0]===q[0])
  if(prior?.some(q=>added(q.r)||q.parts?.some(added)))return prior
  return [...(prior??[]),{first:n,end:n,r,parts}]
}
