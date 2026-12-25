// Regenerate signed comparisons from raw walking and packed AKV2 pages.
// Registers each complete roof group under the original single footprint.
// node scripts/auckland/inferred-groups.mjs FIT.json OUT.js
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {packRoofs} from './packed-roofs.mjs'
import {previous} from './roof-spans.mjs'
import {unpackSheet} from '../../src/auckland/archive.js'
import {inferredGroups} from '../../src/auckland/architecture-inferred-groups-data.js'
import {surveyAdditions} from '../../src/auckland/architecture-survey-additions.js'
import {shapeHash} from '../../src/auckland/architecture-clearance.js'
import {pathBounds,hash} from '../../src/auckland/world.js'
import {vicinityStamp} from '../../src/auckland/architecture-passage-stamp.js'
import {structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {pitchStamp} from '../../src/auckland/architecture-hips.js'
import {housePeriod,dwelling} from '../../src/auckland/architecture-front.js'
import {finishes} from '../../src/auckland/architecture-residence.js'
import {roofColour} from '../../src/auckland/homes.js'
import {solarPage,solarStamp,roofArrays} from '../../src/auckland/architecture-solar.js'
import {supportPlane} from '../../src/auckland/architecture-solar-plan.js'
import {corners,edges,openingHeight} from '../../src/auckland/roofs.js'
import {withSeed} from '../../src/mesh.js'

const [,,input,output]=process.argv
const fit=JSON.parse(readFileSync(input))
const sources=JSON.parse(readFileSync(new URL('./inferred-groups.json',import.meta.url)))
const table={},ids=new Set(),arrays={}
const read=(type,key)=>gunzipSync(Buffer.from(readFileSync(
  new URL('../../Auckland-data/'+type+'/'+key+'.js',import.meta.url),'ascii'
).split('"')[3],'base64'))
// Both sets of fits sign the same pre-edit inventory.
for(const key of Object.keys(inferredGroups))delete inferredGroups[key]
for(const key of Object.keys(surveyAdditions))delete surveyAdditions[key]

// Match archived() and contiguous() in architecture-registration.mjs.
function palette(s,r){
  const id=r[0],data=r.slice()
  const m={...pathBounds(r[1],.1,s.x,s.z),id,s,r}
  withSeed(hash(m.x,m.z,id),()=>{
    data[5]=roofColour(r[5])
    if(!dwelling(r))return
    const p=finishes(m,housePeriod(null,m),data[5],true)
    data[9]=[p.body,p.salt,p.shed?10:p.period==='villa'?11:p.brick?15:p.bungalow?13:12]
  })
  return data
}
function span(block,p,n){
  const count=block.readUInt32LE(0)
  assert(count)
  const coords=block.subarray(8,8+6*count)
  let first=-1
  outer:for(let k=0;k+count<=n;k++){
    if(p[k]!==coords[0]||p[n+k]!==coords[count])continue
    for(let a=0;a<6;a++){
      if(!p.subarray(a*n+k,a*n+k+count).equals(coords.subarray(a*count,(a+1)*count)))continue outer
    }
    assert.equal(first,-1,'Non-unique archived roof')
    first=k
  }
  if(first>=0)return [first,count,shapeHash(p,n,first,count)]
}
for(const {sheet:key,id,homes,original,arrays:packet} of sources){
  const data=read('sheets',key)
  const s=unpackSheet(data,false,read('roofs',key)),{i,j}=s
  const bare=unpackSheet(data,false),before=bare.b.find(q=>q[0]===id)
  const r=s.b.find(q=>q[0]===id)
  assert(id< -1e11&&r&&before&&r[1].join()===before[1].join())
  assert(!r[9]&&!r[10]?.length&&!r[11]?.length&&r.length<=13)
  assert.equal(structureStamp(before),structureStamp(r))
  assert.equal(fit[id]?.length,homes.length)
  const context=vicinityStamp(s,[r,...fit[id]],3)
  assert.equal(vicinityStamp(bare,[before,...fit[id]],3),context)
  const meta=[structureStamp(r),pitchStamp(r),pitchStamp(before),r[5],context]
  assert.deepEqual(meta,original,"Revised source or surroundings "+id)
  const source=read('outlook',key)
  assert.equal(source.readUInt32BE(0),0x414b5632)
  const at=16+14*source.readUInt32LE(8)
  const n=source.readUInt32LE(at),size=source.readUInt32LE(at+4),p=source.subarray(at+8)
  const prior=previous(i,j,p,n,size)
  const roof=palette(s,r)
  let owner=span(packRoofs(i,j,[roof]),p,n)
  if(!owner&&r[12]?.length){
    // The first packed version clipped measured planes at the eave.
    roof[6]=7
    owner=span(packRoofs(i,j,[roof]),p,n)
  }
  assert(owner,'Historical surface missing '+id)
  const [first,count]=owner
  assert(!prior.some(q=>q.first<first+count&&q.end>first),'Existing correction '+id)
  const page=table[key]??=[n,size]
  assert(!page.slice(2).some(([a,b])=>a<first+count&&a+b>first))
  const swatches=[],replacements=[]
  for(const [k,row] of fit[id].entries()){
    const fid=row[0]
    assert(dwelling(row))
    assert(Number.isSafeInteger(fid)&&fid===id-k*1e12&&!ids.has(fid))
    ids.add(fid)
    if(k)assert(!s.b.some(q=>q[0]===fid))
    const {x,z}=pathBounds(row[1],.1)
    assert(x>0&&z>0&&x<1200&&z<1200)
    swatches.push(row[5])
    replacements.push(palette(s,row))
  }
  // Every original array must remain on the original ID. Compare the
  // complete old stamp and panel bytes with the live solar page first.
  const panels=roofArrays(solarPage(s.x,s.z),r)
  if(packet||panels){
    assert(packet&&panels,'Unreviewed solar placement '+id)
    const old=solarPage(s.x,s.z,btoa('\0'+atob(packet))).get(0)
    assert.equal(old.stamp,solarStamp(r))
    assert.deepEqual(old.panels,panels)
    const next=fit[id][0]
    const m={...pathBounds(next[1],.1,s.x,s.z),id,s,r:next}
    const height=openingHeight(m,edges(corners(next[1],s)))
    const rises=panels.map(q=>{
      const support=supportPlane(q,height)
      assert(support,'Array crosses replacement ridge '+id)
      return Math.round(support.y*10)
    })
    const fits=arrays[key]??={}
    fits[id]=[packet,solarStamp(next),rises]
  }
  page.push([...owner,replacements[0],replacements.slice(1),meta,swatches])
}
const rows=Object.entries(table).map(([key,page])=>'  '+JSON.stringify(key)+':'+JSON.stringify(page))
writeFileSync(output,'// Generated by scripts/auckland/inferred-groups.mjs from Auckland 2024 elevation and aerial imagery.\n'+
  '// [first, count, old vertices, skyline, other roofs, survey signatures, street swatches]\n'+
  'export const inferredGroups={\n'+rows.join(',\n')+'\n}\n'+
  '// [prior placement bytes, new solar stamp, support heights in dm]\n'+
  'export const splitArrays='+JSON.stringify(arrays)+'\n')
console.log({pages:rows.length,former:sources.length,roofs:ids.size})
