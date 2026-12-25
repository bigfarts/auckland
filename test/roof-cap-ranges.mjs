// node test/roof-cap-ranges.mjs [--all] [--list]
// Check the packed page against the current secondary outlines. Compare
// triangle sets, elevations and ownership independently of the decoder's
// area test. Also exercise an old hash covering two plans and a newly
// generated hash covering only the intended replacement.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {oldEnvelopes} from '../src/auckland/architecture-recovery-far.js'
import {primaryRoofs} from '../src/auckland/architecture-primary.js'
import {shapeHash} from '../src/auckland/architecture-clearance.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {outlook} from '../src/auckland/outlook-build.js'

const url=name=>new URL('../Auckland-data/'+name,import.meta.url)
function read(name){
  const file=url(name+'.js')
  if(existsSync(file))return gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
}
const plans=new Map([
  [2664749,2664750], // same 60 m owner, measured pitch registration
  [3996932,3996933], // same owner, returned ridge
  [3960624,3960642], // separate owners
  [3958228,3958234], // intervening plans absent from this stream
  [3922038,3922039]
])
const full=process.argv.includes('--all')
const keys=full?readdirSync(url('outlook')).filter(f=>f.endsWith('.js')).map(f=>f.slice(0,-3)):
  ['-17_-9','1_3','1_0','0_4','-3_0']
const stats={pages:0,replacements:0,tops:0,vertices:0,sharedCell:0}
let digests=false
for(const key of keys){
  const raw=read('outlook/'+key)
  if(raw.readUInt32BE(0)!==0x414b5632)continue
  const [i,j]=key.split('_').map(Number)
  const offset=16+14*raw.readUInt32LE(8)
  const n=raw.readUInt32LE(offset),p=raw.subarray(offset+8)
  const spans=oldEnvelopes(i,j,p,n)||[]
  stats.replacements+=spans.length
  const tag=k=>p[11*n+k]
  const value=(k,d)=>(p[d*n+k]|p[(d+1)*n+k]<<8)<<16>>16
  const point=k=>[0,4].map(d=>Math.round(6000+value(k,d)*.3125))
  const colour=k=>p[8*n+k]*65536+p[9*n+k]*256+p[10*n+k]
  let sheet,used
  for(const {first,end,r} of spans){
    if(tag(first)!==19)continue
    let start=first
    while(start&&tag(start-1)===19)start--
    if(!start||tag(start-1)>>5!==6||value(start-1,2)!==value(start,2))continue
    // Locate a flat top using the independent plan payload. A shared
    // corner or storey on a neighbouring plan is insufficient.
    sheet??=unpackSheet(read('sheets/'+key),false,read('roofs/'+key))
    const level=value(start,2)/32
    const candidates=[]
    for(const row of sheet.b)for(const [h,path] of row[10]||[]){
      if(row[0]===r[0]||Math.abs(level-(row[2]+h)*.1)>.016)continue
      const size=path.length/2,tail=start+3*(size-2)
      if(size<3||start<4*size||tail>=end||tag(tail)!==19)continue
      const corners=new Set()
      for(let k=0;k<path.length;k+=2)corners.add(path.slice(k,k+2).join(','))
      const vertices=new Set()
      for(let k=start;k<tail;k++){
        if(value(k,2)/32!==level)break
        vertices.add(point(k).join(','))
      }
      if(corners.size===size&&vertices.size===size&&[...vertices].every(v=>corners.has(v)))
        candidates.push({row,tail,size})
    }
    if(!candidates.length)continue
    assert.equal(candidates.length,1)
    const [{row,tail,size}]=candidates
    const id=row[0],next=r[0]
    assert.equal(first,tail,'clipped '+id+' beside '+next)
    assert.equal(r[5],colour(tail),'borrowed colour '+next)
    if(plans.has(id)){
      assert.equal(next,plans.get(id))
      plans.delete(id)
    }
    if(!used){
      const city=outlook(raw).city
      used=new Uint8Array(city.position.length/3)
      for(const k of city.index)used[k]++
      assert.equal(city.index.length%3,0)
      stats.pages++
    }
    for(let k=start;k<tail;k++)assert.equal(used[k],1,'missing original top '+id)
    assert(!used.subarray(first,end).some(Boolean),'old and new roofs '+next)
    stats.tops++
    stats.vertices+=tail-start
    if(value(start,6)===value(tail,6))stats.sharedCell++
    if(process.argv.includes('--list')){
      // Packed order can untangle crossing edges in the source ring.
      const ring=[]
      for(let k=start-4*size;k<start;k+=4)ring.push(...point(k))
      console.log(JSON.stringify({key,id,next,stamp:structureStamp(row),level,ring}))
    }
    if(next===2664750){
      const records=primaryRoofs(i,j),q=records.get(next)
      const find=()=>oldEnvelopes(i,j,p,n,undefined,records)?.find(v=>v.r[0]===next)
      const exact=shapeHash(p,n,first,end-first),legacy=shapeHash(p,n,start,end-start)
      assert([legacy,exact].includes(q.packed))
      // A wall of the suffix, or the roof's own first vertex, changing
      // position must invalidate either version of the registration.
      for(const packed of [legacy,exact]){
        records.set(next,{...q,packed})
        assert.equal(find()?.first,first)
        for(const k of (packed===legacy?[start,first,end-1]:[first,end-1])){
          p[k]^=1
          assert(!find(),'stale roof '+next)
          p[k]^=1
        }
        p[6*n+first]^=1
        assert(!find(),'mixed ownership '+next)
        p[6*n+first]^=1
        // Matching paint and owner cannot merge unrelated roofs.
        assert.equal(value(start,6),value(tail,6))
        const paint=[8,9,10].map(d=>Buffer.from(p.subarray(d*n+start,d*n+first)))
        for(let d=8;d<11;d++)p.fill(p[d*n+first],d*n+start,d*n+first)
        assert.equal(find()?.first,first)
        for(let d=8;d<11;d++)paint[d-8].copy(p,d*n+start)
      }
      digests=true
    }
  }
}
assert(!plans.size&&digests)
if(full)assert(stats.tops>=50&&stats.vertices>=807&&stats.sharedCell>=19)
console.error(stats)
