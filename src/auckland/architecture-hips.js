// Descending end planes on existing measured ridges. The offline fit changes
// a single ridge endpoint without changing any crest elevation or eave level.
// Match both surveys independently. Updated footprints, plant and pitch
// arrays are authoritative even when LINZ retains the same building ID.
import {ends} from './architecture-hip-data.js'
import {structureStamp} from './architecture-plan-stamp.js'

export function pitchStamp(r){
  let hash=structureStamp(r)
  const add=n=>{hash=Math.imul(hash^n,16777619)}
  for(const k of [3,4,6,7,8])add(r[k])
  for(const list of [r[12],r[13]]){
    add(list?.length||0)
    if(list)for(const v of list)add(v)
  }
  return hash>>>0
}

// One small, page-local block per occupied sheet. The packed skyline
// cannot consult street sheets, so store each whole corrected slope set
// alongside its original wall corner and packed position digest.
export function hipEnds(i,j,source=ends[i+'_'+j]){
  if(source)return decodePitches(source)
}

export function decodePitches(source,primary=false){
  let k=0,id=0
  const data=atob(source)
  const byte=()=>data.charCodeAt(k++)
  const short=()=>(byte()|byte()<<8)<<16>>16
  const digest=()=>((short()&65535)|short()<<16)>>>0
  const records=new Map()
  while(k<data.length){
    let delta=0,shift=0,v
    do{
      v=byte()
      delta|=(v&127)<<shift
      shift+=7
    }while(v&128)
    id+=delta
    const key=short()*32768+short(),base=short()
    const stamp=digest(),packed=digest()
    const wall=byte(),peak=byte(),code=byte()
    // Bit 7 distinguishes a measured single slope from hips and gables.
    const n=code&3,shape=code&128?3:1+(code>>2&1)
    // Single planes have no wing count. A set shape bit in that layout
    // reuses the three remaining bits for non-dwelling building kinds.
    const other=shape===3&&(code&4)
    const kind=other?3+((code>>3)&7):1+(code>>3&1)
    const pitch=[short()],count=other?1:1+((code>>4)&3)
    for(let w=0;w<count;w++){
      pitch.push(byte()<<24>>24,byte(),short(),short(),short())
    }
    const q={id,key,base,stamp,packed,wall,peak,n,shape,kind,pitch}
    if(primary)q.implicit=(code>>6)&1
    records.set(id,q)
  }
  return records
}

export function applyHipEnds(i,j,buildings){
  const page=hipEnds(i,j)
  if(!page)return
  for(const r of buildings){
    const q=page.get(r[0])
    if(q&&r[12]?.length&&!r[10]?.length&&!r[11]?.length&&!r[14]?.length&&pitchStamp(r)===q.stamp)
      r[12]=q.pitch
  }
}
