// Some LINZ rings are wider than both the ground-level wall and
// the visible drip line. Move only supported, non-entry sides. The
// displacement is a conservative estimate calibrated on laser returns.
import {edges} from './roofs.js'
import {pitchStamp} from './architecture-hips.js'
import {dripPages} from './architecture-drip-data.js'

export const dripInset=.236

const saved=new WeakMap()
export function dripMask(m){
  const {s,r,id}=m
  if(!s||id<=0||r[6]!==1||r[9]||r[10]?.length||r[11]?.length||
     !r[12]?.length||r[13]?.length||r[14]?.length)return 0
  let records=saved.get(s)
  if(records===undefined){
    const source=dripPages[s.x/1200+'_'+s.z/1200]
    if(!source){saved.set(s,null);return 0}
    const raw=atob(source)
    let k=0,key=0
    const read=()=>{
      let n=0,b,shift=0
      do{
        b=raw.charCodeAt(k++)
        n|=(b&127)<<shift
        shift+=7
      }while(b&128)
      return n
    }
    records=new Map()
    while(k<raw.length){
      key+=read()
      const stamp=(raw.charCodeAt(k++)|raw.charCodeAt(k++)<<8|
        raw.charCodeAt(k++)<<16|raw.charCodeAt(k++)<<24)>>>0
      records.set(key,{stamp,mask:read()})
    }
    saved.set(s,records)
  }
  const record=records?.get(id)
  return record&&record.stamp===pitchStamp(r)?record.mask:0
}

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
export function innerWalls(lines,mask){
  const n=lines.length
  if(!mask||n<4||n>20||mask>>>n)return
  const outline=[]
  for(let i=0,j=n-1;i<n;j=i++){
    const a=lines[j],e=lines[i]
    const p=mask&1<<j?dripInset:0,q=mask&1<<i?dripInset:0
    if(!p&&!q){outline.push([e.x,e.z]);continue}
    const det=a.nx*e.nz-a.nz*e.nx
    if(Math.abs(det)<.99||Math.min(a.w,e.w)<1.32)return
    const dx=(q*a.nz-p*e.nz)/det,dz=(p*e.nx-q*a.nx)/det
    outline.push([e.x+dx,e.z+dz])
  }
  const sides=edges(outline)
  if(sides.length!==n||sides.some((e,i)=>e.w<.9&&e.w<lines[i].w-.001))return
  return {outline,sides,path:outline.flat()}
}
