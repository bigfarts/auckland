// Verify the stem against the effective AKV2 page before packing the
// selected habit. The existing width correction has a separate lookup.
import {readFileSync} from 'node:fs'
import {amendedCanopy} from '../../src/auckland/canopy-changes.js'
import {loadChanges,treePage} from './canopy-tables.mjs'
const pages=new Map(),changes=loadChanges(),streets=new Set()
const prior=[0,0,0,0],next=[0,0,0,0]
let broad=0,trailing=0,narrowed=0,skipped=0
function sheet(id){
  const v=amendedCanopy(treePage(id),changes),stems=new Map(),records=new Map()
  for(let k=0;k<v.getUint32(8,true);k++){
    const o=16+k*14
    if(v.getUint8(o+11)!==1)continue
    const x=v.getUint16(o,true)-1200,z=v.getUint16(o+2,true)-1200
    if(x<0||x>=60000||z<0||z>=60000)continue
    stems.set(x*65536+z,[v.getUint8(o+6),v.getUint8(o+7),v.getUint8(o+8)])
  }
  return {stems,records}
}
for(const line of readFileSync(process.argv[2],'utf8').trim().split('\n')){
  const t=JSON.parse(line)
  const [train,check]=t.before
  let winner,best=Infinity
  for(const candidate of t.choices){
    const [a,b]=candidate.after
    if(candidate.worse>.026||candidate.over>.35)continue
    if(a[3]>train[3]*1.02||a[1]>train[1]+1||b[3]>check[3]+1||b[1]>check[1]+1)continue
    // Prefer a passing rotation at the existing width. A smaller spread
    // must also improve both footprint and height in the training cells.
    if(candidate.size&&(a[3]>=train[3]||a[1]>=train[1]||winner&&!winner.size))continue
    const cost=a[1]+a[3]+candidate.over*1.6
    if(cost<best||(!candidate.size&&winner?.size)){best=cost;winner=candidate}
  }
  if(!winner)continue
  const i=Math.floor(t.x/1200),j=Math.floor(t.z/1200),id=i+'_'+j
  if(!pages.has(id))pages.set(id,sheet(id))
  const {stems,records}=pages.get(id)
  const x=Math.round((t.x-i*1200+24)*50)-1200,z=Math.round((t.z-j*1200+24)*50)-1200
  const key=x*65536+z,stem=stems.get(key)
  if(!stem||stem[0]!==Math.round(t.h*4)){skipped++;continue}
  if(records.has(key))throw Error('Duplicate crown')
  const record=Buffer.alloc(8)
  record.writeUInt32LE(key)
  record.set(stem,4)
  if(winner.size)narrowed++
  record[7]=winner.size+winner.mode+1+(t.style==='broad'?16:0)+(t.form==='road-lime'?32:0)
  records.set(key,record)
  if(t.road)streets.add(t.road)
  if(t.style==='broad')broad++
  else trailing++
  for(let k=0;k<4;k++){prior[k]+=t.before[2][k];next[k]+=winner.after[2][k]}
}
console.error({broad,trailing,narrowed,skipped,streets:streets.size,prior,next})
console.log('// Derived from ALTO 6.5 and LINZ Auckland 2024 LiDAR. CC BY 4.0.')
console.log('// Better Places Lab, University of Auckland. https://alto.org.nz/')
console.log('export const habitPages={')
for(const id of [...pages.keys()].sort()){
  const {records}=pages.get(id)
  if(!records.size)continue
  const entries=[...records].sort(([a],[b])=>a-b).map(([,b])=>b)
  console.log('  "'+id+'":"'+Buffer.concat(entries).toString('base64')+'",')
}
console.log('}')
