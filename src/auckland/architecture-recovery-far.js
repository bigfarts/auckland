// The earliest AKV2 pages predate the second DSM pass. Their inferred
// roofs carry metre UVs (19). Surveyed planes carry a direction (147)
// and take precedence over inferred surfaces. A verified change of level
// or ridge end can replace a 147 roof. Reconstruct the obsolete spans
// from the original decimetre wall coordinates, which round-trip through
// the packed 1/32 m grid. The same Envelope builder supplies the update.
// No city archive request, repack or scene-wide vertex lookup is needed.
import {storeyRows,bindStep} from './architecture-stepped-plan.js'
import {replacementPitches} from './architecture-patches.js'
import {sites} from './architecture-recovery-sites.js'
import {recovered} from './architecture-recovery-data.js'
import {setbackRows,bindSetback} from './architecture-setback-plan.js'
import {tierRows,tierStamp,bindTier} from './architecture-tier-plan.js'
import {returns} from './architecture-returns.js'
import {primaryRoofs,monoRoofs} from './architecture-primary.js'
import {hipEnds} from './architecture-hips.js'
import {shapeHash} from './architecture-clearance.js'
import {pathBounds,hash} from './world.js'

const ids=Object.keys(recovered).map(Number).sort((a,b)=>a-b)
const roof=19,side=18
// Terrace units may start on exactly the same corner at different grades.
const atGrade=(key,base)=>key*32768+base

function anchors(source){
  const raw=atob(source)
  const short=o=>(raw.charCodeAt(o)|raw.charCodeAt(o+1)<<8)<<16>>16
  const records=new Map()
  for(let k=0;k<raw.length;k+=8){
    const code=short(k+6)&65535
    const id=ids[code>>3]
    const base=short(k+4)
    records.set(atGrade(short(k)*32768+short(k+2),base),{id,base,n:code&3,shape:1+(code>>2&1)})
  }
  return records
}

// A stepped building ends with walls then a flat top. The next plan
// starts with its roof then walls. Those two roofs can be one run of
// material 19, even in a single owner cell with identical paint. Split
// only a complete flat cap that tiles the preceding closed upper ring.
// Use the original integer grid so all comparisons (including twice
// the projected area) are exact.
function afterCap(first,end,material,short){
  if(first<12||material[first-1]>>5!==6||short(first-1,2)!==short(first,2))return first
  const y=short(first,2)
  const key=k=>short(k,0)+65536*short(k,4)
  const cross=(a,b)=>short(a,0)*short(b,4)-short(a,4)*short(b,0)
  const corners=new Set()
  let area=0
  for(let a=first-4;a>=0;a-=4){
    const c=material[a]
    if(c>>5!==4||material[a+1]!==c+32||material[a+2]!==c+96||material[a+3]!==c+64||
      short(a+2,2)!==y||short(a+3,2)!==y||key(a+2)!==key(a+1)||key(a+3)!==key(a)||
      a+4<first&&key(a+1)!==key(a+4)||corners.has(key(a)))return first
    area+=cross(a,a+1)
    corners.add(key(a))
    if(key(a)!==key(first-3))continue
    const next=first+3*(corners.size-2)
    if(corners.size<3||!area||next>end)return first
    let sum=0
    for(let v=first;v<next;v++){
      if(short(v,2)!==y||short(v,6)!==short(first-1,6)||!corners.has(key(v)))return first
      if((v-first)%3===2)sum+=Math.abs(cross(v-2,v-1)+cross(v-1,v)+cross(v,v-2))
    }
    if(sum!==Math.abs(area))return first
    // Both ends must retain their own block owner. Skip the replacement
    // entirely if the cap consumes the run or the suffix is ambiguous.
    for(let v=next;v<end;v++)if(short(v,6)!==short(end,6))return end
    return next
  }
  return first
}

export function oldEnvelopes(i,j,p,n,hips=hipEnds(i,j),primary=primaryRoofs(i,j),stepped=tierRows(i,j),upper=setbackRows(i,j),mono=monoRoofs(i,j),split=storeyRows(i,j)){
  const page=sites[i+'_'+j]
  const fitted=returns(i,j)
  if(!page&&!fitted&&!stepped&&!upper&&!hips&&!primary&&!mono&&!split)return
  const records=page?anchors(page):new Map()
  if(primary)for(const q of primary.values())records.set(atGrade(q.key,q.base),q)
  if(hips)for(const q of hips.values())records.set(atGrade(q.key,q.base),q)
  if(fitted)for(const q of fitted)records.set(atGrade(q.key,q.base),q)
  if(stepped)for(const q of stepped.values())records.set(atGrade(q.key,q.base),q)
  for(const rows of [upper,mono,split])if(rows)for(const q of rows.values()){
    const key=atGrade(q.key,q.base)
    if(!records.has(key))records.set(key,q)
  }
  const short=(k,a)=>(p[a*n+k]|p[(a+1)*n+k]<<8)<<16>>16
  const x=k=>Math.round(6000+short(k,0)*.3125)
  const z=k=>Math.round(6000+short(k,4)*.3125)
  const tint=k=>p[8*n+k]*65536+p[9*n+k]*256+p[10*n+k]
  const material=p.subarray(11*n,12*n)
  const rows=[]
  const measured=!!(stepped||upper||hips||primary||split)
  let first=0
  for(let k=1;k<n;k++){
    const code=material[k-1]
    if(material[k]===code||code!==roof&&(!measured||code!==roof+128))continue
    const key=atGrade(x(k)*32768+z(k),Math.round((short(k,2)/32+6.86)*10))
    const q=records.get(key)
    if(!q||(code!==roof&&!q.high&&!q.pitch&&!q.sections)||Math.abs(short(k,2)/32-q.base*.1+6.86)>.033)continue
    first=k-1
    while(first&&material[first-1]===code)first--
    if(code===roof&&(k-first)%3)continue
    const prior=first
    if(code===roof)first=afterCap(first,k,material,short)
    if(first===k)continue
    const ring=[]
    let end=k,body,form
    let closed=false
    while(end+3<n&&ring.length<80){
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
    const commercial=q.pitch&&(q.kind===4||q.kind===6)
    if(!closed||ring.length<6||form==null)continue
    if(commercial?form>8:form<10||form>15)continue
    const box=pathBounds(ring,.1,i*1200,j*1200)
    const salt=(commercial?hash(box.x,box.z,q.id)>>>13:hash(box.x,box.z,q.id+91))&1023
    if((salt%59)+1!==short(k,12))continue
    // Earlier digests included the preceding cap. Keep verifying all
    // covered positions while permitting a freshly generated exact span.
    const stale=()=>shapeHash(p,n,first,end-first)!==q.packed&&
      (first===prior||shapeHash(p,n,prior,end-prior)!==q.packed)
    let r
    if(q.pitch||q.sections){
      // The generator passes the surveyed ring itself to find a span.
      // At runtime verify its entire old AKV2 position stream instead.
      if(code!==(q.implicit?roof:roof+128))continue
      if(q.ring){
        if(q.ring.length!==ring.length||q.ring.some((v,t)=>v!==ring[t]))continue
      }else if(stale())continue
      // Nonresidential walls use the same profile as the street building.
      const facade=commercial?'':[body,salt,form]
      r=[q.id,ring,q.base,q.wall,q.peak,tint(first),q.kind,q.n,q.shape,facade,[],[],q.pitch]
      if(q.pitch)replacementPitches.add(q.pitch)
      if(q.sections)bindStep({x:i*1200,z:j*1200},r,q,true)
    }else if(q.high){
      const outline=[]
      for(let t=0;t<ring.length;t+=2)outline.push([.1*ring[t],.1*ring[t+1]])
      if(tierStamp(outline,{x:0,z:0})!==q.stamp)continue
      if(q.packed!=null&&stale())continue
      r=[q.id,ring,q.base,Math.round(q.low.wall*10),Math.round(q.high.peak*10),tint(first),q.kind??1,q.n,q.shape,[body,salt,form]]
      if(q.packed!=null){
        if(q.ring)bindSetback(r,q)
        else bindTier(r,q)
      }
    }else{
      const plan=q.plan||recovered[q.id]
      r=[q.id,ring,q.base,plan[0],plan[0]+plan[3],tint(first),1,q.n,q.shape,[body,salt,form]]
      if(q.plan)r[14]=q.plan
    }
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
  const count=extra?extra.position.length/3:0
  const x=i*1200+600,z=j*1200+600
  for(let k=0;k<count;k++){
    positions[(k+n)*3]=Math.round((extra.position[k*3]-x)*32)
    positions[(k+n)*3+1]=Math.round(extra.position[k*3+1]*32)
    positions[(k+n)*3+2]=Math.round((extra.position[k*3+2]-z)*32)
  }
  if(extra){
    owners.set(extra.owner,n*2)
    colours.set(extra.colour,n*4)
    uv.set(extra.uv,n*2)
  }
  let prev=0,offset=0,cursor=0
  for(let k=0;k<len;k++){
    prev+=codes[16*n+k]
    if(cursor<rows.length&&prev>=rows[cursor].end)cursor++
    if(cursor===rows.length||prev<rows[cursor].first)index[offset++]=prev
  }
  if(extra)for(const vertex of extra.index)index[offset++]=vertex+n
  return index.subarray(0,offset)
}
