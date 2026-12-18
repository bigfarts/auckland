// node scripts/auckland/roof-shape-pack.mjs pitches.jsonl OUTPUT.js
// Require a normalized contour in the existing AKV2 file before recording
// either version. This avoids changing the walking mesh on its own.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {unpackSheet} from '../../src/auckland/archive.js'
import {oldEnvelopes} from '../../src/auckland/architecture-recovery-far.js'
import {registeredBuildings} from '../../src/auckland/architecture-registration.js'
import {shapeHash} from '../../src/auckland/architecture-clearance.js'
import {structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {ends} from '../../src/auckland/architecture-hip-data.js'
import {hipEnds,pitchStamp} from '../../src/auckland/architecture-hips.js'

function read(directory,key){
  const file=new URL('../../Auckland-data/'+directory+'/'+key+'.js',import.meta.url)
  if(existsSync(file))return gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
}
function pack(rows){
  const bytes=[]
  const byte=n=>{
    assert(Number.isInteger(n)&&n>=0&&n<256)
    bytes.push(n)
  }
  const short=n=>{
    assert(Number.isInteger(n)&&n>=-32768&&n<32768)
    byte(n&255)
    byte((n>>8)&255)
  }
  const digest=n=>{short(n<<16>>16);short(n>>16)}
  let last=0
  for(const q of rows){
    let delta=q.id-last
    assert(delta>0&&delta<0x80000000)
    last=q.id
    while(delta>127){byte((delta&127)|128);delta>>>=7}
    byte(delta)
    short(q.ring[0])
    short(q.ring[1])
    short(q.base)
    digest(q.stamp)
    digest(q.packed)
    byte(q.wall)
    byte(q.peak)
    const count=(q.pitch.length-1)/5
    assert(Number.isInteger(count)&&count>0&&count<=4)
    byte(q.n+((q.shape-1)<<2)+((q.kind-1)<<3)+((count-1)<<4))
    const d=q.pitch
    short(d[0])
    for(let t=1;t<d.length;t+=5){
      assert(d[t]>=-127&&d[t]<128)
      byte(d[t]&255)
      byte(d[t+1])
      short(d[t+2])
      short(d[t+3])
      short(d[t+4])
    }
  }
  return Buffer.from(bytes).toString('base64')
}

const pages=readFileSync(process.argv[2],'utf8').trim().split('\n').filter(Boolean).map(s=>JSON.parse(s))
pages.sort(([a],[b])=>a.localeCompare(b,'en'))
const lines=['// Reproducible via scripts/auckland/roof-shape-pack.mjs from the LINZ 1 m DSM.', 'export const ends={']
const stats={pages:0,accepted:0,unmatched:0,overlap:0,wasGable:0}
const ids=new Set()
for(const [key,list] of pages){
  const [i,j]=key.split('_').map(Number)
  const raw=read('outlook',key)
  if(!raw){stats.unmatched+=list.length;continue}
  assert(raw.readUInt32BE(0)===0x414b5632)
  const head=16+14*raw.readUInt32LE(8)
  const n=raw.readUInt32LE(head),size=raw.readUInt32LE(head+4)
  const p=raw.subarray(head+8,head+8+n*16+size)
  // This generator runs in its own process. Always verify the unmodified
  // measured input, including when rebuilding an existing supplement.
  delete ends[key]
  const source=unpackSheet(read('sheets',key),false,read('roofs',key))
  const houses=new Map(source.b.map(r=>[r[0],r]))
  const candidates=new Map()
  for(const [id,stamp,base,wall,peak,kind,n,shape,prior,index,stop,ring,metrics] of list){
    const r=houses.get(id)
    assert(r&&structureStamp(r)===stamp)
    assert.deepEqual([r[2],r[3],r[4],r[6],r[7],r[8],r[12]],[base,wall,peak,kind,n,shape,prior])
    assert((index-3)%5===0||(index-4)%5===0)
    const pitch=prior.slice()
    pitch[index]=stop
    const anchor=ring[0]*32768+ring[1]
    candidates.set(id,{id,key:anchor,base,wall,peak,kind,n,shape,pitch,ring,stamp:pitchStamp(r),metrics})
  }
  const historical=oldEnvelopes(i,j,p,n,candidates)??[]
  const existing=registeredBuildings(i,j,p,n,size,oldEnvelopes(i,j,p,n))??[]
  const accepted=[]
  for(const {first,end,r} of historical){
    const q=candidates.get(r?.[0])
    if(!q||r[12]!==q.pitch)continue
    candidates.delete(q.id)
    if(existing.some(old=>old.first<end&&old.end>first)){
      stats.overlap++
      continue
    }
    assert(!ids.has(q.id))
    ids.add(q.id)
    q.packed=shapeHash(p,n,first,end-first)
    assert.equal(p[n*11+first],147)
    if(q.metrics[0]<.12)stats.wasGable++
    accepted.push(q)
  }
  stats.unmatched+=candidates.size
  if(!accepted.length)continue
  accepted.sort((a,b)=>a.id-b.id)
  const sourceCode=pack(accepted)
  const decoded=hipEnds(i,j,sourceCode)
  for(const {ring,metrics,...q} of accepted)assert.deepEqual(decoded.get(q.id),q)
  const after=oldEnvelopes(i,j,p,n,decoded)
  const matches=new Map(after.map(q=>[q.r[0],q.r]))
  for(const q of accepted)assert.deepEqual(matches.get(q.id)?.[12],q.pitch)
  stats.pages++
  stats.accepted+=accepted.length
  lines.push('  '+JSON.stringify(key)+':'+JSON.stringify(sourceCode)+',')
}
const text=lines.join('\n')+'\n}\n'
assert(stats.accepted)
console.log({...stats,bytes:text.length,gzip:gzipSync(text).length})
writeFileSync(process.argv[3],text)
