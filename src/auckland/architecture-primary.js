// Retain only the evidence matched to this exact prior envelope. Street
// and AKV2 pages are independent requests and each validates its own data.
import {primaryPages} from './architecture-primary-data.js'
import {monoPages} from './architecture-mono-data.js'
import {profilePages} from './architecture-profile-data.js'
import {pitchStamp,decodePitches} from './architecture-hips.js'

export function primaryRoofs(i,j,source=primaryPages[i+'_'+j],extra=profilePages[i+'_'+j]){
  const refined=extra&&decodePitches(extra,true)
  if(!source)return refined
  const records=refined||new Map()
  for(const [id,stamp,packed,x,z,base,wall,peak,kind,n,shape,implicit,pitch] of source){
    records.set(id,{id,stamp,packed,key:x*32768+z,base,wall,peak,kind,n,shape,implicit,pitch})
  }
  return records
}

export function monoRoofs(i,j){
  const page=monoPages[i+'_'+j]
  if(page)return decodePitches(page,true)
}

export function applyPrimaryRoofs(i,j,buildings){
  const records=primaryRoofs(i,j)
  const mono=monoRoofs(i,j)
  if(!records&&!mono)return
  for(const r of buildings){
    const q=records?.get(r[0])||mono?.get(r[0])
    if(!q||r[10]?.length||r[11]?.length||r[14]?.length||pitchStamp(r)!==q.stamp)continue
    if(q.shape===3)r[8]=3
    r[3]=q.wall
    r[4]=q.peak
    r[9]??=''
    r[10]??=[]
    r[11]??=[]
    r[12]=q.pitch
  }
}
