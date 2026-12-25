// The 2024 roof appears continuous where the domestic fallback would
// build a large masonry stack. Keep every observed fixture, whether
// or not it looks like masonry, and never apply a check to another roof.
import {clearRoofs} from './architecture-stack-data.js'
import {extraRoofs} from './architecture-stack-extra.js'
import {pitchStamp} from './architecture-hips.js'

const sheets=new WeakMap()
export function stackRecords(s){
  if(sheets.has(s))return sheets.get(s)
  const key=s.i+'_'+s.j,source=clearRoofs[key],extra=extraRoofs[key]
  let page
  if(source||extra){
    // Retain the full signed ID. Split OSM ways may exceed 32 bits.
    page=new Map(extra)
    const data=atob(source??'')
    const word=k=>(data.charCodeAt(k)|data.charCodeAt(k+1)<<8|
      data.charCodeAt(k+2)<<16|data.charCodeAt(k+3)<<24)>>>0
    for(let k=0;k<data.length;k+=8)page.set(word(k),word(k+4))
  }
  sheets.set(s,page)
  return page
}

export function stackStamp(m,x,z){
  let h=pitchStamp(m.r)
  for(const v of [m.id,Math.round((x-m.s.x)*100),Math.round((z-m.s.z)*100)])
    h=Math.imul(h^v,16777619)
  return h>>>0
}

export function continuousRoof(m,x,z){
  const {id,r,s}=m
  if(!id||r[0]!==id||r[6]!==1||r[9]||r[10]?.length||r[11]?.length||r[13]||r[14]?.length)return false
  const stamp=stackRecords(s)?.get(id)
  return stamp!==undefined&&stamp===stackStamp(m,x,z)
}
