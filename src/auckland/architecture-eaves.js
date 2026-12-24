// Both views retain the original footprint and ground level. Ordinary
// eave fits also retain the ridge direction.
// A measured plane, a changed foundation or a new building record takes
// precedence over the height fit. Nothing modifies the shared street atlas.
import {shapeHash} from './architecture-clearance.js'
import {structureStamp} from './architecture-plan-stamp.js'
import {flatShedPages} from './architecture-flat-shed-data.js'
import {eavePages} from './architecture-eaves-data.js'

export function eaveStamp(r){
  let h=structureStamp(r)
  for(const k of [3,4,6,7,8])h=Math.imul(h^r[k],16777619)
  return h>>>0
}

// A sheet typically has only a handful of corrections. Keep the encoded
// collection compact and unpack only the pages in the active neighbourhood.
const cache=new Map()
function page(i,j,flats=false){
  const tile=i+'_'+j
  const key=flats?'flat'+tile:tile
  const source=(flats?flatShedPages:eavePages)[tile]
  if(!source)return
  let records=cache.get(key)
  if(records)return records
  records=new Map()
  const bytes=atob(source)
  let cursor=0,code=0
  const byte=()=>bytes.charCodeAt(cursor++)
  const signed=()=>byte()<<24>>24
  const digest=()=>(byte()|byte()<<8|byte()<<16|byte()<<24)>>>0
  const integer=()=>{
    let scale=1,value=0,v
    do{
      v=byte()
      value+=scale*(v&127)
      scale*=128
    }while(v>=128)
    return value
  }
  while(cursor<bytes.length){
    code+=integer()
    const id=code%2?-(code+1)/2:code/2
    const stamp=digest(),first=integer(),end=first+integer(),hash=digest()
    // Heights and offsets are in the source decimetres. Stretch preserves
    // the spacing of roof sheet seams measured along the sloping surface.
    const rise=byte(),wall=signed(),peak=signed()
    const stretch=rise?2**(signed()/120):1
    records.set(id,{id,stamp,first,end,hash,rise,wall,peak,stretch})
  }
  if(cache.size>=24)cache.delete(cache.keys().next().value)
  cache.set(key,records)
  return records
}

// Low ancillary roofs can inherit a steep gable from returns on nearby
// trees. Apply the measured low plane to all workers on the same page.
export function flatSheds(i,j){
  return page(i,j,true)
}

export function applyFlatSheds(i,j,rows){
  const fits=flatSheds(i,j)
  if(!fits)return
  for(const r of rows){
    if(r[6]!==9||r.length!==9)continue
    const q=fits.get(r[0])
    if(!q||eaveStamp(r)!==q.stamp)continue
    r[3]+=q.wall
    r[4]+=q.peak
    r[8]=0
  }
}

export function surveyedEaves(sheet,r){
  if(r[10]?.length||r[11]?.length||r[12]?.length||r[13]?.length||r[14]?.length)return r
  const q=page(sheet.x/1200,sheet.z/1200)?.get(r[0])
  if(!q||eaveStamp(r)!==q.stamp)return r
  const fitted=r.slice()
  fitted[3]+=q.wall
  fitted[4]+=q.peak
  return fitted
}

// AKV2 positions are quantised to 1/32 m. The initial roof triangles
// contain at least one eave on the 10 cm survey grid. All other vertices
// in this registered span are wall corners or gable fills. No horizontal
// coordinate, window count, owner, triangle, material or foot moves.
export function fitPackedEaves(q,p,n,position,uv){
  const {first,end,rise,wall,peak,stretch}=q
  const tag=11*n
  if(end>n||p[tag+first]!==19||shapeHash(p,n,first,end-first)!==q.hash)return false
  let eave=Infinity,body=first
  while(body<end&&p[tag+body]===19){
    eave=Math.min(eave,position[3*body+1])
    body++
  }
  if(body===end)return false
  // A previous repair (for example a re-pitched shed) also takes priority.
  for(let k=first;k<end;k++){
    const original=(p[2*n+k]|p[3*n+k]<<8)<<16>>16
    if(position[3*k+1]!==original)return false
  }
  const low=Math.round(eave*.3125)*3.2
  const high=low+wall*3.2
  const pitch=rise?(rise+peak-wall)/rise:1
  const shift=Math.round(high)-eave
  for(let k=first;k<end;k++){
    const at=3*k+1,y=position[at]
    if(y>eave)position[at]=Math.round(high+(y-low)*pitch)
    else if(y>=eave-1)position[at]=y+shift  // includes 13 mm gable lap
    if(k<body)uv[2*k+1]=Math.round(uv[2*k+1]*stretch)
  }
  // Re-anchor the facade UVs at the same floor datum, 6.86 m above
  // the submerged bottom of each wall. The top contains the row count.
  for(let k=body;k+3<end;k+=4){
    if((p[tag+k]>>5)!==4)continue
    const ground=Math.round((position[3*k+1]/32+6.86)*10)*.1
    const height=position[3*k+10]/32-ground
    const v=Math.round(Math.max(-48*60,-6.86*uv[2*k+7]/height))
    uv[2*k+1]=uv[2*k+3]=v
  }
  return true
}

export function adjustPackedEaves(i,j,p,n,position,uv,replaced,audit){
  return fitPage(page(i,j),p,n,position,uv,replaced,audit)
}

export function adjustPackedSheds(i,j,p,n,position,uv,replaced){
  return fitPage(flatSheds(i,j),p,n,position,uv,replaced)
}

function fitPage(data,p,n,position,uv,replaced,audit){
  if(!data)return 0
  let changed=0
  for(const q of data.values()){
    if(replaced?.some(r=>q.first<r.end&&q.end>r.first))continue
    if(fitPackedEaves(q,p,n,position,uv)){
      changed++
      if(audit)audit(q)
    }
  }
  return changed
}
