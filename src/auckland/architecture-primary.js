// Retain only the evidence matched to this exact prior envelope. Street
// and AKV2 pages are independent requests and each validates its own data.
import {appearanceOrigin} from './architecture-placement.js'
import {cellPages} from './architecture-cell-data.js'
import {opposedPages} from './architecture-opposed-data.js'
import {connectedPages} from './architecture-connected-data.js'
import {compoundPages} from './architecture-compound-data.js'
import {primaryPages} from './architecture-primary-data.js'
import {workshopPages} from './architecture-workshop-data.js'
import {monoPages} from './architecture-mono-data.js'
import {flarePages} from './architecture-flare-data.js'
import {profilePages} from './architecture-profile-data.js'
import {pitchStamp,decodePitches} from './architecture-hips.js'

export function primaryRoofs(i,j,source=primaryPages[i+'_'+j],extra=profilePages[i+'_'+j]){
  const refined=extra&&decodePitches(extra,true)
  const flare=flarePages[i+'_'+j]
  const compound=compoundPages[i+'_'+j]
  const connected=connectedPages[i+'_'+j]
  const maxima=cellPages[i+'_'+j]
  const opposed=opposedPages[i+'_'+j]
  if(!source&&!flare&&!compound&&!connected&&!maxima&&!opposed)return refined
  const records=refined||new Map()
  if(compound)for(const [id,q] of decodePitches(compound,true))if(!records.has(id))records.set(id,q)
  if(flare)for(const [id,q] of decodePitches(flare,true))records.set(id,q)
  for(const [id,stamp,packed,x,z,base,wall,peak,kind,n,shape,implicit,pitch] of source||[]){
    records.set(id,{id,stamp,packed,key:x*32768+z,base,wall,peak,kind,n,shape,implicit,pitch})
  }
  for(const page of [connected,maxima,opposed])if(page)for(const [id,q] of decodePitches(page,true)){
    if(!records.has(id))records.set(id,{...q,connected:true})
  }
  return records
}

export function monoRoofs(i,j){
  const key=i+'_'+j,source=monoPages[key],workshops=workshopPages[key]
  if(!workshops)return source&&decodePitches(source,true)
  const records=decodePitches(workshops,true)
  if(source)for(const [id,q] of decodePitches(source,true))records.set(id,q)
  return records
}

// A newly measured plane is not evidence about the wall material,
// joinery or period. Keep the source survey for architectural decisions
// on reclassified or remeasured houses. Geometry uses the live row.
const originalShells=new WeakMap()
export function facadeModel(m){
  const record=appearanceOrigin(m.r)
  if(record)return {...m,...record.bounds,r:record.r}
  const r=originalShells.get(m.r)
  return r?{...m,r}:m
}

export function applyPitch(r,q){
  if(!q||r[10]?.length||r[11]?.length||r[14]?.length||pitchStamp(r)!==q.stamp)return
  if((q.connected||q.shape===3)&&(r[6]===1||r[6]===2))originalShells.set(r,r.slice())
  if(q.shape===3)r[8]=3
  r[3]=q.wall
  r[4]=q.peak
  r[9]??=''
  r[10]??=[]
  r[11]??=[]
  r[12]=q.pitch
}

export function applyPrimaryRoofs(i,j,buildings){
  const records=primaryRoofs(i,j)
  const mono=monoRoofs(i,j)
  if(!records&&!mono)return
  for(const r of buildings)applyPitch(r,records?.get(r[0])||mono?.get(r[0]))
}
