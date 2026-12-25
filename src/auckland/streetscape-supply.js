import profiles from './streetscape-arm-data.js'
import heights from './streetscape-pole-heights.js'
import {bracketSurvey} from './streetscape-brackets.js'

// Compact decimetre records, read once when this sheet is opened. Extra
// lines carry a separate tag so we can apply stricter checks to inferred
// street-level spans without moving any of the mapped long-distance ones.
export const overhead='street-support', localArm='survey-arm'

function bytesOf(record){
  return Uint8Array.fromBase64?Uint8Array.fromBase64(record):Uint8Array.from(atob(record),s=>s.charCodeAt(0))
}

// Pairs are identified by source coordinates even when either pole
// must clear a kerb or driveway. Only add supports to unmapped corridors
// with repeated transverse returns in the raw point cloud.
export function fitCrossarms(sheet,key){
  bracketSurvey(sheet,key,overhead)
  const record=profiles[key]
  if(!record)return
  const bytes=bytesOf(record)
  const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  if(bytes.length%11)throw Error('Invalid crossarm record')
  const arms=sheet.crossarms=new Map()
  const endpoint=(u,v,h,flags,lamp)=>{
    const id=u*32768+v
    if(!arms.has(id)){
      if(flags&1)sheet.p.push([15,u,v,h,localArm])
      arms.set(id,{h:h/10,links:new Set(),single:!!(flags&1),lamp:!!(flags&lamp)})
    }
    return arms.get(id)
  }
  for(let i=0;i<bytes.length;i+=11){
    const u=data.getInt16(i,true),v=data.getInt16(i+2,true)
    const x=data.getInt16(i+4,true),z=data.getInt16(i+6,true)
    const flags=bytes[i+10]
    const a=endpoint(u,v,bytes[i+8],flags,2)
    const c=endpoint(x,z,bytes[i+9],flags,4)
    a.links.add(c)
    c.links.add(a)
    if(flags&1)sheet.l.push([15,0,localArm,[u,v,x,z]])
  }
}

// The issued sheet remains the identity of each observation. A street
// post moved well away from its original centre cannot claim the return.
const elevations=new WeakMap()
export function measuredTop(region,p,site){
  if(!site.road||Math.hypot(site.x-p.x,site.z-p.z)>1.94)return
  const s=region.at(p.x,p.z)
  if(!s)return
  const id=Math.round((p.x-s.x)*10)*32768+Math.round((p.z-s.z)*10)
  const profile=s.crossarms?.get(id)
  if(profile)return profile
  let map=elevations.get(s)
  if(!map){
    const record=heights[s.i+'_'+s.j]
    if(!record)return
    map=new Map()
    const bytes=bytesOf(record)
    const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
    if(bytes.length%5)throw Error('Invalid pole height record')
    for(let i=0;i<bytes.length;i+=5)
      map.set(data.getInt16(i,true)*32768+data.getInt16(i+2,true),{h:bytes[i+4]/10})
    elevations.set(s,map)
  }
  return map.get(id)
}

export function addPoles(sheet,record){
  if(!record)return
  const bytes=bytesOf(record)
  const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const word=i=>data.getInt16(i,true)
  const start=word(0)*5+2
  if(start<2||start>bytes.length||(bytes.length-start)%8)throw Error('Invalid street pole record')
  for(let i=2;i<start;i+=5)sheet.p.push([15,word(i),word(i+2),bytes[i+4],overhead])
  for(let i=start;i<bytes.length;i+=8)
    sheet.l.push([15,0,overhead,[word(i),word(i+2),word(i+4),word(i+6)]])
}
