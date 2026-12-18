// The earliest AKV2 pages predate the second DSM pass. Their inferred
// roofs carry metre UVs (19). Surveyed planes carry a direction (147)
// and always take precedence. Reconstruct only the obsolete roof spans
// from the original decimetre wall coordinates, which round-trip through
// the packed 1/32 m grid. The same Envelope builder supplies the update.
// No city archive request, repack or scene-wide vertex lookup is needed.
import {sites} from './architecture-recovery-sites.js'
import {recovered} from './architecture-recovery-data.js'
import {pathBounds,hash} from './world.js'

const ids=Object.keys(recovered).map(Number).sort((a,b)=>a-b)
const roof=19,side=18

function anchors(source){
  const raw=atob(source)
  const short=o=>(raw.charCodeAt(o)|raw.charCodeAt(o+1)<<8)<<16>>16
  const records=new Map()
  for(let k=0;k<raw.length;k+=8){
    const code=short(k+6)&65535
    const id=ids[code>>3]
    records.set(short(k)*32768+short(k+2),{id,base:short(k+4),n:code&3,shape:1+(code>>2&1)})
  }
  return records
}

export function oldEnvelopes(i,j,p,n){
  const page=sites[i+'_'+j]
  if(!page)return
  const records=anchors(page)
  const short=(k,a)=>(p[a*n+k]|p[(a+1)*n+k]<<8)<<16>>16
  const x=k=>Math.round(6000+short(k,0)*.3125)
  const z=k=>Math.round(6000+short(k,4)*.3125)
  const tint=k=>p[8*n+k]*65536+p[9*n+k]*256+p[10*n+k]
  const material=p.subarray(11*n,12*n)
  const rows=[]
  let first=0
  for(let k=1;k<n;k++){
    if(material[k-1]!==roof||material[k]===roof)continue
    const key=x(k)*32768+z(k)
    const q=records.get(key)
    if(!q||Math.abs(short(k,2)/32-q.base*.1+6.86)>.033)continue
    first=k-1
    while(first&&material[first-1]===roof)first--
    if((k-first)%3)continue
    const ring=[]
    let end=k,body,form
    let closed=false
    while(end+3<n&&ring.length<34){
      const c=material[end]
      if((c>>5)!==4||material[end+1]!==c+32||material[end+2]!==c+96||
         material[end+3]!==c+64)break
      if((c&31)!==side){body=tint(end);form=c&31}
      ring.push(x(end),z(end))
      closed=x(end+1)===ring[0]&&z(end+1)===ring[1]
      end+=4
      while(end+3<n&&material[end]===side)end+=4
      if(closed)break
    }
    if(!closed||ring.length<6||form<10||form>15||form==null)continue
    const box=pathBounds(ring,.1,i*1200,j*1200)
    const salt=hash(box.x,box.z,q.id+91)&1023
    if((salt%59)+1!==short(k,12))continue
    const plan=recovered[q.id]
    const r=[q.id,ring,q.base,plan[0],plan[0]+plan[3],tint(first),1,q.n,q.shape,[body,salt,form]]
    rows.push({first,end,r})
    records.delete(key)
    if(!records.size)break
    k=end-1
  }
  return rows.length?rows:null
}

// Append just the replacement roofs to the typed vertex buffers.
// The old vertices become unreferenced and the draw count stays fixed.
// Each replaced face range is contiguous and begins with fresh vertices.
export function correctedBlocks(i,j,n,rows,extra,positions,owners,colours,uv,index,codes,len){
  const count=extra.position.length/3
  const x=i*1200+600,z=j*1200+600
  for(let k=0;k<count;k++){
    positions[(k+n)*3]=Math.round((extra.position[k*3]-x)*32)
    positions[(k+n)*3+1]=Math.round(extra.position[k*3+1]*32)
    positions[(k+n)*3+2]=Math.round((extra.position[k*3+2]-z)*32)
  }
  owners.set(extra.owner,n*2)
  colours.set(extra.colour,n*4)
  uv.set(extra.uv,n*2)
  let prev=0,offset=0,cursor=0
  for(let k=0;k<len;k++){
    prev+=codes[16*n+k]
    if(cursor<rows.length&&prev>=rows[cursor].end)cursor++
    if(cursor===rows.length||prev<rows[cursor].first)index[offset++]=prev
  }
  for(const vertex of extra.index)index[offset++]=vertex+n
  return index.subarray(0,offset)
}
