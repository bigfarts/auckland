import {structureStamp} from './architecture-plan-stamp.js'
import {institutionPages} from './architecture-institution-data.js'

const byId=new Map(),verified=new WeakMap()
for(const page of Object.values(institutionPages)){
  for(const entry of page)byId.set(entry[0],{page,entry})
}

// Exact before any outline reconciliation, retained for an updated wing
// on that same verified row. A raw overview read can call this directly.
export function institutionUse(r){
  const entry=byId.get(r[0])?.entry
  if(!entry)return ''
  if(r[6]===7&&verified.get(r)===entry)return entry[3]
  if((r[6]===entry[2]||r[6]===7)&&structureStamp(r)===entry[1])return entry[3]
  return ''
}

export function applyInstitution(i,j,rows){
  const page=institutionPages[i+'_'+j]
  if(!page)return
  for(const r of rows){
    const known=byId.get(r[0])
    if(known?.page!==page)continue
    const {entry}=known
    if(r[6]!==entry[2]||structureStamp(r)!==entry[1])continue
    verified.set(r,entry)
    r[6]=7
    // Only the legacy skyline stores a domestic wall palette in this slot.
    // The street archive's actual building title is left alone.
    if(Array.isArray(r[9]))r[9]=''
  }
}
