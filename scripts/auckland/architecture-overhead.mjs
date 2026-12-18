// After architecture-overhead.py, run from the application root with
// node scripts/auckland/architecture-overhead.mjs WORK
// Verify the measured shape and each far representation independently.
// Unmatched or superseded levels are omitted from both editions.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {join} from 'node:path'
import {packRoofs} from './packed-roofs.mjs'
import {unpackSheet} from '../../src/auckland/archive.js'
import {shapeHash} from '../../src/auckland/architecture-clearance.js'
import {tierStamp} from '../../src/auckland/architecture-overhead.js'
import {overheadPlans,overheadRanges} from '../../src/auckland/architecture-overhead-data.js'
import {registeredBuildings,surveyBuildings} from '../../src/auckland/architecture-registration.js'
import {outlook} from '../../src/auckland/outlook-build.js'
import {landmark} from '../../src/auckland/architecture-landmarks.js'
import {hallSites} from '../../src/auckland/architecture-hall-data.js'
import {dwelling,housePeriod} from '../../src/auckland/architecture-front.js'
import {finishes} from '../../src/auckland/architecture-residence.js'
import {roofColour} from '../../src/auckland/homes.js'
import {pathBounds,hash} from '../../src/auckland/world.js'
import {withSeed} from '../../src/mesh.js'

const work=process.argv[2]
assert(work,'Expected survey work directory')
const selected=JSON.parse(readFileSync(join(work,'overhead.json')))
const read=name=>{
  const file=new URL('../../Auckland-data/'+name+'.js',import.meta.url)
  if(existsSync(file))return gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
}
const skyline=new Map(JSON.parse(read('skyline')).skyline.map(([i,j,rows])=>[i+'_'+j,rows]))
const plans={},ranges={},accepted=[],skipped=[]
const totals={}
// Run in a separate process so regenerating the layer never measures
// its own changes, even after the previous edition has been installed.
for(const pages of [overheadPlans,overheadRanges])for(const k in pages)delete pages[k]

function archived(s,r){
  const data=r.slice(0,15),id=r[0]
  const m={...pathBounds(r[1],.1,s.x,s.z),id,s,r}
  withSeed(hash(m.x,m.z,id),()=>{
    data[5]=roofColour(r[5])
    if(dwelling(r)){
      const p=finishes(m,housePeriod(null,m),data[5],true)
      data[9]=[p.body,p.salt,p.shed?10:p.period==='villa'?11:p.brick?15:p.bungalow?13:12]
    }
  })
  return data
}

// Match positions, heights and district owners for every original
// vertex. Do not rely on materials, neighbouring roofs or row numbers.
function span(block,p,n){
  const count=block.readUInt32LE(0)
  if(!count)return
  let first
  outer:for(let k=0;k+count<=n;k++){
    if(p[k]!==block[8]||p[n+k]!==block[8+count])continue
    for(let a=0;a<8;a++){
      const start=8+a*count
      if(!p.subarray(a*n+k,a*n+k+count).equals(block.subarray(start,start+count)))continue outer
    }
    if(first!=null)return
    first=k
  }
  if(first!=null)return [first,count,shapeHash(p,n,first,count)]
}

// The index stream can already omit vertices at either end of a span.
// Compare every active triangle to the replay, not just the span's hash.
function wholeSpan(block,first,count,indices){
  let local=0,k=8+16*count
  for(const index of indices)if(index>=first&&index<first+count){
    if(k===block.length)return false
    local+=block.readInt8(k++)
    if(index!==first+local)return false
  }
  return k===block.length
}

for(const [key,items] of Object.entries(selected)){
  const [i,j]=key.split('_').map(Number)
  const sheet=unpackSheet(read('sheets/'+key),false,read('roofs/'+key))
  const raw=read('outlook/'+key)
  assert.equal(raw.readUInt32BE(0),0x414b5632)
  const head=16+14*raw.readUInt32LE(8)
  const n=raw.readUInt32LE(head),size=raw.readUInt32LE(head+4)
  const p=raw.subarray(head+8,head+8+n*16+size)
  const towers=JSON.parse(raw.subarray(head+8+n*16+size))
  const active=registeredBuildings(i,j,p,n,size)||[]
  let indices
  for(const [source,drops] of items){
    const id=source[0],r=sheet.b.find(row=>row[0]===id)
    const miss=reason=>skipped.push([key,id,reason])
    if(!r||tierStamp(r)!==tierStamp(source)){miss('new plan or height');continue}
    const {x,z}=pathBounds(r[1],.1,sheet.x,sheet.z)
    if(landmark(x,z,id)||hallSites[id]||r[12]?.length||r[14]?.length||r[6]===9){
      miss('specialized');continue
    }
    assert(r[10].length<31&&Object.keys(drops).every(k=>r[10][k]))
    const edited=r.slice()
    edited[10]=r[10].filter((_,k)=>!drops[k])
    const change=[id,tierStamp(r),Object.keys(drops).reduce((v,k)=>v|(1<<k),0)]
    if(!dwelling(r)&&dwelling(edited))change.push(archived(sheet,edited)[9])
    const direct=skyline.get(key)?.find(row=>row[0]===id)
    const original=towers.find(row=>row[0]===id)
    let record
    if(direct||original){
      if(!direct||!original||[direct,original].some(q=>tierStamp(q)!==change[1])){
        miss('different skyline');continue
      }
      record=direct
    }else record=archived(sheet,r)
    const [before]=surveyBuildings(i,j,[structuredClone(record)])
    if(!before||tierStamp(before)!==change[1]){miss('superseded');continue}
    const after=before.slice()
    after[10]=edited[10]
    if(change[3])after[9]=change[3]
    const old=packRoofs(i,j,[before]),next=packRoofs(i,j,[after])
    const a=old.readUInt32LE(0),b=next.readUInt32LE(0)
    if(!b||b>=a){miss('no removable geometry');continue}
    if(!direct){
      const match=span(old,p,n)
      if(!match){miss('no exact AKV2 span');continue}
      const [first,count]=match,end=first+count
      if(active.some(q=>q.first<end&&q.end>first)){miss('other registration');continue}
      indices??=outlook(raw).city.index
      if(!wholeSpan(old,first,count,indices)){miss('partial historical span');continue}
      active.push({first,end})
      const list=ranges[key]??=[n,size]
      list.push([...match,record])
    }
    const entries=plans[key]??=[]
    entries.push(change)
    for(const [reason] of Object.values(drops))totals[reason]=(totals[reason]||0)+1
    accepted.push([key,id,direct?'tower':'packed',a,b,drops])
  }
}
function encode(name,data){
  const rows=Object.entries(data).map(([key,row])=>'  '+JSON.stringify(key)+':'+JSON.stringify(row)+',')
  return ['export const '+name+'={',...rows,'}',''].join('\n')
}
const header='// Generated by scripts/auckland/architecture-overhead.mjs\n'
const output=header+encode('overheadPlans',plans)+encode('overheadRanges',ranges)
writeFileSync(join(work,'architecture-overhead-data.js'),output)
writeFileSync(join(work,'report.json'),JSON.stringify({totals,accepted,skipped})+'\n')
console.log({plans:accepted.length,tiers:totals,packed:accepted.filter(p=>p[2]==='packed').length,
  skipped:skipped.length,bytes:output.length})
