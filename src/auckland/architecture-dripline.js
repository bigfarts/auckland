// Some LINZ rings are wider than both the ground-level wall and
// the visible drip line. Move only supported, non-entry sides. The
// displacement is a conservative estimate calibrated on laser returns.
import {edges} from './roofs.js'
import {pitchStamp} from './architecture-hips.js'
import {dripStrips} from './architecture-drip-strips.js'
import {dripPages} from './architecture-drip-data.js'

export const dripInset=.236

const saved=new WeakMap()
function decode(records,source,offsets){
  const raw=atob(source)
  let k=0,key=0
  const byte=()=>raw.charCodeAt(k++)
  const read=()=>{
    let n=0,b,shift=0
    do{
      b=byte()
      n|=(b&127)<<shift
      shift+=7
    }while(b&128)
    return n
  }
  while(k<raw.length){
    key+=read()
    const stamp=(byte()|byte()<<8|byte()<<16|byte()<<24)>>>0
    const mask=read()
    if(!offsets){records.set(key,{stamp,mask});continue}
    const prior=records.get(key)
    const record=prior?.stamp===stamp?prior:{stamp,mask:0}
    const detail=record.detail=[]
    for(let j=0;j<20;j++)if(mask&1<<j){
      const code=byte(),n=code&127
      if(!n){record.mask&=~(1<<j);continue}
      record.mask|=1<<j
      const depth=n===1?.343:n===2?.414:n===3?dripInset:n*.01
      detail[j]={depth,cover:code&128?byte()*.01:undefined}
    }
    records.set(key,record)
  }
}

export function dripRecord(m){
  const {s,r,id}=m
  if(!s||id<=0||r[6]!==1||r[9]||r[10]?.length||r[11]?.length||
     !r[12]?.length||r[13]?.length||r[14]?.length)return
  let records=saved.get(s)
  if(records===undefined){
    const key=s.x/1200+'_'+s.z/1200
    if(!dripPages[key]&&!dripStrips[key]){saved.set(s,null);return}
    records=new Map()
    if(dripPages[key])decode(records,dripPages[key],false)
    if(dripStrips[key])decode(records,dripStrips[key],true)
    saved.set(s,records)
  }
  const record=records?.get(id)
  if(record?.mask&&record.stamp===pitchStamp(r))return record
}

export const dripMask=m=>dripRecord(m)?.mask??0

// Keep both endpoints of every entrance and garage wall, including
// the selected return of a side driveway. Leave shared courts alone.
export function serviceFree(lines,layout,mask){
  if(!layout?.front||layout.court||layout.units||layout.shutters)return 0
  const n=lines.length
  for(const e of [layout.front,layout.wing?.front]){
    if(!e)continue
    const k=lines.findIndex(a=>a.x===e.x&&a.z===e.z&&a.u===e.u&&a.v===e.v)
    if(k<0)return 0
    mask&=~(1<<k|1<<((k+1)%n)|1<<((k+n-1)%n))
  }
  return mask
}

// Intersect the translated wall lines, including their returns. Never
// shrink about a centroid or change the original survey coordinates.
export function innerWalls(lines,mask,detail){
  const n=lines.length
  if(!mask||n<4||n>20||mask>>>n)return
  const outline=[]
  for(let i=0,j=n-1;i<n;j=i++){
    const a=lines[j],e=lines[i]
    const p=mask&1<<j?detail?.[j]?.depth??dripInset:0
    const q=mask&1<<i?detail?.[i]?.depth??dripInset:0
    if(!p&&!q){outline.push([e.x,e.z]);continue}
    const det=a.nx*e.nz-a.nz*e.nx
    if(Math.abs(det)<.99||Math.min(a.w,e.w)<1.32)return
    const dx=(q*a.nz-p*e.nz)/det,dz=(p*e.nx-q*a.nx)/det
    outline.push([e.x+dx,e.z+dz])
  }
  const sides=edges(outline)
  if(sides.length!==n||sides.some((e,i)=>e.w<.9&&e.w<lines[i].w-.001))return
  if(detail)for(let i=0;i<n;i++)if(detail[i]?.cover&&mask&1<<i)sides[i].coverDepth=detail[i].cover
  return {outline,sides,path:outline.flat()}
}

// Ordinary eave mitres assume equal projection depths. A measured
// wall and lip can give one side a different width. Intersect the two
// outer lines once and give both fascia strips the same corner.
export function joinReturns(lines,standard){
  for(let i=0,j=lines.length-1;i<lines.length;j=i++){
    const a=lines[j],b=lines[i]
    const l=a.coverDepth??standard,r=b.coverDepth??standard
    if(l===r)continue
    const det=a.nx*b.nz-a.nz*b.nx
    if(Math.abs(det)<.99)continue
    const x=(l*b.nz-r*a.nz)/det,z=(r*a.nx-l*b.nx)/det
    a.right=[x/l,z/l]
    b.left=[x/r,z/r]
  }
}
