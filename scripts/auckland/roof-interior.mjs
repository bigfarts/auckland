// Match the measured swatch independently to a live plan and packed skyline.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet} from '../../src/auckland/archive.js'
import {regionalPages} from '../../src/auckland/architecture-regional-colour-data.js'
import {shedPages} from '../../src/auckland/architecture-shed-colour-data.js'
import {shedPlan,interiorPlan,interiorShape,surveyTone} from '../../src/auckland/architecture-colour.js'
import {interiorPages} from '../../src/auckland/architecture-interior-data.js'
import {appearanceFor} from '../../src/auckland/architecture-appearance.js'
import {pathBounds,hash} from '../../src/auckland/world.js'
import {withSeed} from '../../src/mesh.js'
import {roofColour} from '../../src/auckland/homes.js'
import {airportVolumes} from '../../src/auckland/airport-grid.js'
import {landingVolumes} from '../../src/auckland/ferry-volumes.js'
import {campusVolumes} from '../../src/auckland/university-volumes.js'
import {attachedCandidate} from '../../src/auckland/architecture-attached.js'
import {registeredRoof} from './roof-registration.mjs'
import {previous} from './roof-spans.mjs'

const regional=process.argv.includes('--regional')
const sheds=regional||process.argv.includes('--sheds')
const [source,output,report]=process.argv.slice(2).filter(v=>v!=='--sheds'&&v!=='--regional')
assert(source&&output,'Expected measurements JSONL and output module')
for(const k of Object.keys(regionalPages))delete regionalPages[k]
if(!regional)for(const k of Object.keys(shedPages))delete shedPages[k]
if(!sheds)for(const k of Object.keys(interiorPages))delete interiorPages[k]
const rgb=q=>q[0]<<16|q[1]<<8|q[2]
const change=(a,b)=>Math.max(...[0,8,16].map(k=>Math.abs((a>>k&255)-(b>>k&255))))
const read=name=>{
  const file=new URL('../../Auckland-data/'+name+'.js',import.meta.url)
  if(existsSync(file))return gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
}

// A fitted pitch can replace the historical envelope. Accept only its
// exact, independently registered building and the same measured pitch
// as the current walking model. The wall ring may be wound in reverse.
function equivalent(entry,r,swatch,first,end){
  const v=entry.r
  if(!v||entry.parts||entry.first!==first||entry.end<=end||v[5]!==swatch)return false
  if([0,2,3,4,6,7,8].some(k=>v[k]!==r[k]))return false
  if(!v[12]?.length||v[10]?.length||v[11]?.length||v[13]?.length||v[14]?.length)return false
  if(JSON.stringify(v[12])!==JSON.stringify(r[12]))return false
  const a=r[1],b=v[1]
  if(a.length!==b.length)return false
  if(a.every((x,i)=>x===b[i]))return true
  for(let i=0,j=b.length-2;i<a.length;i+=2,j-=2){
    if(a[i]!==b[j]||a[i+1]!==b[j+1])return false
  }
  return true
}

const counts={},accepted=[],fitted=new Set()
const miss=k=>counts[k]=(counts[k]||0)+1
const pages=new Map()
for(const line of readFileSync(source,'utf8').trim().split('\n')){
  const [key,resolution,rows]=JSON.parse(line)
  const raw=read('outlook/'+key)
  if(!raw||raw.readUInt32BE(0)!==0x414b5632){miss('no skyline');continue}
  const s=unpackSheet(read('sheets/'+key),false,read('roofs/'+key))
  const {i,j}=s
  const head=16+14*raw.readUInt32LE(8)
  const n=raw.readUInt32LE(head),size=raw.readUInt32LE(head+4)
  const p=raw.subarray(head+8,head+8+n*16+size)
  const active=previous(i,j,p,n,size).slice()
  const byId=new Map(s.b.map(r=>[r[0],r]))
  // The AKV2 indices are signed deltas. Check the raw triangle stream
  // before any replacement, and exclude the reserved ranges separately.
  const deltas=new Int8Array(p.buffer,p.byteOffset+n*16,size)
  const indices=new Uint32Array(size)
  for(let a=0,k=0;k<size;k++)indices[k]=a+=deltas[k]
  for(const [source,reason,colour,paint,observations] of rows){
    const id=source[0],r=byId.get(id),tone=rgb(paint)
    if(!r||JSON.stringify(r.slice(0,9))!==JSON.stringify(source.slice(0,9))){miss('changed');continue}
    if(regional!==(reason==='page'))throw Error('Incompatible survey '+id)
    if(sheds&&(r[6]!==9||source[11]!==shedPlan(r))){miss('changed pitch');continue}
    if(appearanceFor(id)||surveyTone(r,s)!=null||attachedCandidate(r)){miss('listed');continue}
    if(airportVolumes(id)||campusVolumes(id)||landingVolumes(id)){miss('custom solids');continue}
    const m={...pathBounds(r[1],.1,s.x,s.z),id,r,s}
    const swatch=withSeed(hash(m.x,m.z,id),()=>roofColour(r[5]))
    assert.equal(swatch,source[10])
    assert(change(swatch,tone)>=7)
    if(reason!=='light')assert.equal(roofColour(rgb(colour)),tone)
    const domestic=r[6]===9||r[6]<=2
    const match=registeredRoof(m,p,n,swatch,null,indices,domestic)
    if(!match){miss('unmatched '+r[6]);continue}
    const [first,count]=match,end=first+count
    const reserved=active.filter(q=>q.first<end&&q.end>first)
    if(reserved.length){
      if(reserved.length!==1||!equivalent(reserved[0],r,swatch,first,end)){
        miss('other registration')
        continue
      }
    }else active.push({first,end})
    if(fitted.has(id))throw Error('Ambiguous roof '+id)
    fitted.add(id)
    const plan=sheds?shedPlan(r):interiorPlan(r),shape=interiorShape(p,n,first,count)
    if(!pages.has(key))pages.set(key,{n,size,roofs:[]})
    pages.get(key).roofs.push({id,tone,first,count,shape,plan,raw:r[5],prior:swatch})
    if(report)accepted.push({key,id,tone,first,count,shape,plan,kind:r[6],reason,swatch,raw:r[5],
      replacement:reserved.length>0,
      colour,resolution,observations})
  }
}
// The packed range is verified against every wall and triangle above.
// Store only the RGB and two shape signatures, never the image samples.
function encode({n,size,roofs}){
  if(sheds&&!regional)return [n,size,roofs.sort((a,b)=>a.id-b.id)]
  const out=[]
  const stamp=k=>{out.push(k&255,k>>8&255,k>>16&255,k>>>24)}
  const variable=k=>{
    assert(Number.isInteger(k)&&k>=0&&k<0x80000000)
    while(k>=128){out.push((k&127)|128);k>>>=7}
    out.push(k)
  }
  let last=0
  for(const q of roofs.sort((a,b)=>a.id-b.id)){
    assert(Number.isInteger(q.plan)&&q.id>last)
    variable(q.id-last)
    last=q.id
    out.push(q.tone>>16,q.tone>>8&255,q.tone&255)
    stamp(q.plan)
    variable(q.first)
    variable(q.count)
    stamp(q.shape)
    if(regional){
      for(const v of [q.raw,q.prior])out.push(v>>16,v>>8&255,v&255)
    }
  }
  return [n,size,Buffer.from(out).toString('base64')]
}
const data=[...pages].map(([k,v])=>'  '+JSON.stringify(k)+':'+JSON.stringify(encode(v)))
const result=(regional?'// Generated by scripts/auckland/roof-regional.py and roof-interior.mjs.\n':
  sheds?'// Generated by scripts/auckland/roof-sheds.py and roof-interior.mjs.\n':
  '// Generated by scripts/auckland/roof-interior.{py,mjs}.\n')+
  '// Auckland Council 2024–25 aerial RGB and LINZ NZ Building Outlines, CC BY 4.0.\n'+
  '// AKV2 page dimensions and ID-sorted roof tones with plan and mesh stamps.\n'+
  'export const '+(regional?'regionalPages':sheds?'shedPages':'interiorPages')+'={\n'+data.join(',\n')+'\n}\n'
writeFileSync(output,result)
if(report)writeFileSync(report,JSON.stringify(accepted))
console.log({pages:data.length,roofs:fitted.size,bytes:result.length,skipped:counts})
