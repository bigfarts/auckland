// Optional, independent of the walk. The five-by-five sheet packets contain
// only test results. Geometry comes from the exact same unpacked archive.
import {gunzipSync} from '../../vendor/three/fflate.module.js'
import {structureStamp} from '../auckland/architecture-plan-stamp.js'
import {observedFaces} from '../auckland/architecture-band-plan.js'
import {bandPages} from '../auckland/architecture-band-index.js'

const states=['sparse','low','mixed','volume','edges']
const matches=['unknown','invalid','different','close']
const shapes=['modelled','fitted','stepped']
// Older records store an upper row directly. Later records separate
// the upper and lower lights and may contain just one of the two.
function lights(row){
  return Array.isArray(row)?row.length:(row?.upper?.length??0)+(row?.ground?.length??0)
}
const wallTable=new Map(observedFaces.map(([id,stamp,,,,rows])=>[id,{
  stamp,walls:rows.length,windows:rows.reduce((n,a)=>n+lights(a[5]),0)
}]))
for(const page of Object.values(bandPages))for(const plan of page.plans){
  const observation=wallTable.get(plan.id)
  if(!observation||observation.stamp!==plan.stamp)continue
  observation.walls+=plan.extraFaces
  for(const [,row] of plan.trace)for(const p of row)observation.windows+=p.windows.length
}
const packets=new Map()
const empty=()=>undefined
const bytesPerPlan=37

function entry(v,p,id,stamp){
  const flags=v.getUint8(p+12),overlap=v.getUint16(p+15,true)
  const distance=v.getUint16(p+17,true),height=v.getInt16(p+35,true)
  const year=n=>v.getUint8(n)?v.getUint8(n)+1900:null
  const walls=wallTable.get(id)
  return {id,stamp,source:id>0?'linz':id> -1e11?'osm':'inferred',
    roof:shapes[flags&3],landmark:!!(flags&4),state:states[flags>>5],agreement:matches[(flags>>3)&3],
    year:year(p+13),modified:year(p+14),iou:overlap===65535?null:overlap/10000,
    difference:distance===65535?null:distance/100,
    total:v.getUint32(p+19,true),valid:v.getUint32(p+23,true),high:v.getUint32(p+27,true),
    pairs:v.getUint16(p+31,true),edges:v.getUint16(p+33,true),height:height===-32768?null:height/100,
    walls:walls?.stamp===stamp?walls.walls:0,windows:walls?.stamp===stamp?walls.windows:0}
}

// Per-page ID binary search avoids a second city-sized map and keeps the
// audit off the interaction path when zoomed out. Reject a superseded ring.
function reader(view,first,count){
  return r=>{
    const id=r[0]
    let lo=0,hi=count
    while(lo<hi){
      const mid=(lo+hi)>>>1,p=first+mid*bytesPerPlan
      const key=view.getFloat64(p,true)
      if(key<id)lo=mid+1
      else if(key>id)hi=mid
      else{
        const stamp=view.getUint32(p+8,true)
        return stamp===structureStamp(r)?entry(view,p,id,stamp):undefined
      }
    }
  }
}

export function decodeEvidence(bytes){
  const data=gunzipSync(bytes),v=new DataView(data.buffer,data.byteOffset,data.byteLength)
  if(v.byteLength<4||v.getUint32(0)!==0x414b5031)throw Error('Unexpected building evidence format')
  const pages=new Map()
  for(let p=4;p<v.byteLength;){
    const i=v.getInt16(p,true),j=v.getInt16(p+2,true),count=v.getUint16(p+4,true)
    p+=6
    if(p+count*bytesPerPlan>v.byteLength)throw Error('Incomplete building evidence')
    pages.set(i+'_'+j,reader(v,p,count))
    p+=count*bytesPerPlan
  }
  return pages
}

async function fetchPacket(key){
  const response=await fetch(new URL('survey-data/'+key+'.bin',document.baseURI))
  if(response.status===404)return new Map()
  if(!response.ok)throw Error('Building evidence unavailable')
  return decodeEvidence(new Uint8Array(await response.arrayBuffer()))
}

export async function evidencePage(i,j){
  if(!Number.isInteger(i)||!Number.isInteger(j))throw Error('Invalid survey sheet')
  const key=Math.floor(i/5)+'_'+Math.floor(j/5)
  let task=packets.get(key)
  if(task)packets.delete(key)
  else task=fetchPacket(key).catch(e=>{
    if(packets.get(key)===task)packets.delete(key)
    throw e
  })
  if(packets.size>=8)packets.delete(packets.keys().next().value)
  packets.set(key,task)
  return (await task).get(i+'_'+j)??empty
}
