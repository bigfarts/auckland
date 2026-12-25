// Optional, independent of the walk. The five-by-five sheet packets contain
// only test results. Geometry comes from the exact same unpacked archive.
import {gunzipSync} from '../../vendor/three/fflate.module.js'
import {corners} from '../auckland/architecture-rings.js'
import {structureStamp} from '../auckland/architecture-plan-stamp.js'
import {observedFaces} from '../auckland/architecture-band-plan.js'
import {photoSegment} from '../auckland/architecture-street-cladding.js'
import {bandPages} from '../auckland/architecture-band-index.js'
import {photographs,additionalWalls} from './photos.js'
import {finishes} from './finishes.js'
import {houseWalls} from '../auckland/architecture-house-wall-data.js'

const materials={wood:'Timber',block:'Concrete block',brick:'Brick',stone:'Stone',concrete:'Concrete',metal:'Metal',glass:'Glass',plaster:'Plaster'}
const legacy={siding:'wood',archBrick:'brick',archBlock:'block'}
const wallTags=new Map()
for(const [id,stamp,kind,i,j,way,material,colour,tone] of finishes)
  wallTags.set(id,{stamp,kind,i,j,ways:[way],material:materials[material],colour,tone})
// Include the separately registered residential tags, including two halves
// that share one outline. Explicit building:* records take precedence.
for(const [id,way,stamp,kind,material,tone,x,z] of houseWalls){
  if(wallTags.has(id))continue
  wallTags.set(id,{stamp,kind,i:Math.floor(x/20),j:Math.floor(z/20),
    ways:[].concat(way),material:materials[legacy[material]],tone})
}

const states=['sparse','low','mixed','volume','edges']
const matches=['unknown','invalid','different','close']
const shapes=['modelled','fitted','stepped']
// Store the projected segments for documented elevations only. A coloured
// swatch represents its supporting wall, with no inference about other
// floors or a parallel return around the corner.
function elevation(record,x,z,u,v,slots,offset=0){
  const dx=u-x,dz=v-z,w=Math.hypot(dx,dz)
  if(!w)return
  if(!record.lines.some(([a,b,c,d])=>Math.abs(x-a)+Math.abs(z-b)+Math.abs(u-c)+Math.abs(v-d)<.01))
    record.lines.push([x,z,u,v])
  for(const [l,r] of slots){
    const a=(offset+l*.01)/w,b=(offset+r*.01)/w
    record.glass.push([x+a*dx,z+a*dz,x+b*dx,z+b*dz])
  }
}

const wallTable=new Map()
for(const [id,stamp,,,,rows] of observedFaces){
  const q={stamp,walls:0,lines:[],glass:[]}
  for(const row of rows){
    const segment=photoSegment(row)
    if(segment)elevation(q,...segment)
  }
  q.walls=q.lines.length
  wallTable.set(id,q)
}
for(const [key,page] of Object.entries(bandPages))for(const plan of page.plans){
  const observation=wallTable.get(plan.id)
  if(!observation||observation.stamp!==plan.stamp)continue
  observation.walls+=plan.extraFaces
  const [i,j]=key.split('_').map(Number)
  const points=corners(plan.r[1],{x:i*1200,z:j*1200})
  for(const [k,row] of plan.trace){
    const [x,z]=points[k],[u,v]=points[(k+1)%points.length]
    for(const o of row)if(o.windows.length){
      elevation(observation,x,z,u,v,o.windows,o.x*.01+Math.hypot(u-x,v-z)*.5)
    }
  }
}
for(const {id,stamp,segments,pages,opposite,single,note,credit,canopy} of additionalWalls){
  const existing=wallTable.get(id)
  const q=existing?.stamp===stamp?existing:{stamp,walls:0,lines:[],glass:[]}
  const previous=q.lines.length
  for(const span of segments)elevation(q,...span)
  q.walls+=q.lines.length-previous
  if(canopy?.spans?.length)q.canopy=canopy
  if(pages||credit)Object.assign(q,{pages,opposite,single,note,credit})
  wallTable.set(id,q)
}
for(const [id,stamp,sequence,date,...frames] of photographs){
  const q=wallTable.get(id)
  if(q&&q.stamp===stamp)q.photo={sequence,date,frames}
}

export function recordedWalls(f){
  const q=wallTable.get(f.id)
  if(q&&f.evidence?.stamp===q.stamp&&f.stamp===q.stamp)return q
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
    open:walls?.stamp===stamp?walls.canopy?.spans.length??0:0,
    walls:walls?.stamp===stamp?walls.walls:0,windows:walls?.stamp===stamp?walls.glass.length:0}
}

// Per-page ID binary search avoids a second city-sized map and keeps the
// audit off the interaction path when zoomed out. Reject a superseded ring.
function reader(view,first,count,i,j){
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
        if(stamp!==structureStamp(r))return
        const record=entry(view,p,id,stamp),tag=wallTags.get(id)
        if(tag&&tag.i===i&&tag.j===j&&tag.kind===r[6]&&tag.stamp===stamp)record.finish=tag
        return record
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
    pages.set(i+'_'+j,reader(v,p,count,i,j))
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
