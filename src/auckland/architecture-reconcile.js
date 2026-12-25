// Source rings are in local decimetres. Reconcile them before constructing
// the spatial index so collision, vegetation, frontage and street geometry
// all share one owner and the same entrances.
import {lanePlans} from './architecture-lane-data.js'
import {crownPlans} from './architecture-crown-data.js'
import {applyOverhead} from './architecture-overhead.js'
import {accessPlans} from './architecture-access-data.js'
import {retiredPlans} from './architecture-overlap-data.js'
import {outlinePages} from './architecture-reconcile-data.js'
import {laneFallback,laneStamp,structureStamp} from './architecture-plan-stamp.js'
import {applyInfill} from './architecture-infill.js'
import {recoverRoof} from './architecture-recovery.js'

function origin(p){
  let x=Infinity,z=Infinity
  for(let k=0;k<p.length;k+=2){
    x=Math.min(x,p[k])
    z=Math.min(z,p[k+1])
  }
  return [x,z]
}

// The measured ridge endpoints and offsets use the lower corner of the
// footprint as origin. Moving that corner must not slide a surviving roof
// across the remaining walls. The signed slope selects the ridge axis.
export function rebase(r,p){
  const prior=recoverRoof(r)
  if(!prior[12]?.length)return
  const [x,z]=origin(r[1]),[a,b]=origin(p)
  const data=prior[12].slice()
  const angle=data[0]*Math.PI/720,c=Math.cos(angle),s=Math.sin(angle)
  const u=(x-a)*c+(z-b)*s,v=(z-b)*c-(x-a)*s
  for(let k=1;k<data.length;k+=5){
    const turn=data[k]<0
    data[k+2]+=turn?v:u
    data[k+3]+=turn?v:u
    data[k+4]+=turn?u:v
  }
  r[3]=prior[3]
  r[4]=prior[4]
  r[7]=prior[7]
  r[12]=data
}

// Edits are accepted only against the contour and base actually audited.
// A newer survey, an already-repaired plan or a different courtyard wins.
export function applyReconciliation(i,j,rows,partial=false,roads){
  applyInfill(i,j,rows,rebase)
  applyOverhead(i,j,rows,partial)
  const key=i+'_'+j,page=outlinePages[key],retired=retiredPlans[key]
  const access=accessPlans[key],crowns=crownPlans[key]
  const lanes=lanePlans[key]
  if(!page&&!retired&&!access&&!crowns&&!lanes)return
  const byId=new Map(page?.map(q=>[q[0],q]))
  if(access)for(const change of access)byId.set(change[0],change)
  // Recheck the host when it belongs to this sheet. Cross-sheet hosts
  // are checked during registration. A skyline list can contain only
  // one tall volume, even when the complete street sheet holds both.
  if(retired)for(const change of retired){
    const [id,,,host,digest,at]=change
    if(!partial&&at===key){
      const other=rows.find(r=>r[0]===host)
      if(!other||structureStamp(other)!==digest)continue
    }
    byId.set(id,change)
  }
  // A 2017 outline crossed by measured open pavement. The full survey
  // must still carry exactly that lane, with the same width and level.
  // A skyline has no roads and uses the audited plan or AKV2 span.
  if(lanes)for(const [id,stamp,,kind,way,digest] of lanes){
    if(byId.has(id)||!partial&&!roads?.some(q=>q[0]===way&&laneStamp(q)===digest))continue
    const r=rows.find(q=>q[0]===id)
    if(!r||!laneFallback(r,kind))continue
    byId.set(id,[id,stamp,null])
  }
  let kept=0,parts
  for(const r of rows){
    const change=byId.get(r[0])
    // A measured crown can retire only the exact original inference.
    // A later outline, changed survey, title or rooftop unit takes priority.
    const tree=crowns&&r[0]<-1e11&&crowns[r[0]]
    if(tree&&!change&&tree[0]===structureStamp(r)&&r[6]===1&&
       r[3]===tree[1]&&r[4]===tree[2]&&r[5]===tree[3]&&r[7]===tree[4]&&r[8]===tree[5]&&
       !r[9]&&!r[10]?.length&&!r[11]?.length&&!r[13]?.length&&!r[14]?.length)continue
    if(change&&structureStamp(r)===change[1]){
      if(!change[2])continue
      if(change[3]){
        const [eave,peak,kind,storeys,form]=change[3]
        r[3]=eave
        r[4]=peak
        r[6]=kind
        r[7]=storeys
        r[8]=form
      }else rebase(r,change[2])
      r[1]=change[2].slice()
      // A mapped split keeps the original building's title and roof
      // swatch but has independent coordinates, grade and wall heights.
      if(change[4]){
        parts??=[]
        for(const [id,path,grade,wall,peak,kind,n,form] of change[4]){
          parts.push([id,path.slice(),grade,wall,peak,r[5],kind,n,form,r[9]||'',[],[]])
        }
      }
    }
    rows[kept++]=r
  }
  rows.length=kept
  if(parts){
    const present=new Set(rows.map(r=>r[0]))
    for(const part of parts)if(!present.has(part[0])){
      rows.push(part)
      present.add(part[0])
    }
  }
}
