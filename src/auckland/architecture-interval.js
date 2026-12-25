// A roof above formerly low ground is evidence of a change on the site.
// It does not establish a construction year or a specific wall treatment.
import {intervalPages} from './architecture-interval-data.js'
import {structureStamp} from './architecture-plan-stamp.js'

const records=new Map()
const styles=[null,'recent','villa','bungalow','postwar','ranch']

function decode(key){
  const encoded=intervalPages[key]
  if(!encoded)return
  let page=records.get(key)
  if(page)return page
  page=new Map()
  const bytes=atob(encoded)
  const v=new DataView(Uint8Array.from(bytes,c=>c.charCodeAt(0)).buffer)
  for(let p=0;p<v.byteLength;p+=16){
    // Some inferred buildings have negative identifiers beyond 32 bits.
    const id=v.getInt16(p+4,true)*4294967296+v.getUint32(p,true)
    const stamp=v.getUint32(p+6,true),flags=v.getUint8(p+10)
    const kind=flags&15,style=styles[flags>>4],tag=v.getUint8(p+11)
    page.set(id,tag>=4?{stamp,kind,style,year:1796+tag,way:v.getUint32(p+12,true)}:
      {stamp,kind,style,band:tag,before:v.getInt8(p+12)*.01,
        after:v.getUint8(p+13)*.1,interior:v.getUint16(p+14,true)})
  }
  records.set(key,page)
  return page
}

// Keep the same signature check on a selected map feature and in the
// walking worker. Test the live footprint before consulting an old frame.
export function siteInterval(owner,id,stamp,kind){
  const q=decode(owner)?.get(id)
  if(q&&q.stamp===stamp&&q.kind===kind)return q
}

export function datedStyle(m){
  const {s,r}=m
  if(!s||(r[6]!==1&&r[6]!==2)||r[7]>2||r[10]?.length||r[11]?.length)return
  const q=decode(s.i+'_'+s.j)?.get(r[0])
  if(q?.style&&q.kind===r[6]&&q.stamp===structureStamp(r))return q.style
}
