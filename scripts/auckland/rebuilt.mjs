// Match complete obsolete roof spans and bind the replacements as one site.
// Registration depends on the unchanged historical AKV2 and walking archives.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {packRoofs} from './packed-roofs.mjs'
import {previous} from './roof-spans.mjs'
import {unpackSheet} from '../../src/auckland/archive.js'
import {rebuiltPages} from '../../src/auckland/architecture-rebuilt-data.js'
import {shapeHash} from '../../src/auckland/architecture-clearance.js'
import {pathBounds,hash,within} from '../../src/auckland/world.js'
import {vicinityStamp} from '../../src/auckland/architecture-passage-stamp.js'
import {structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {pitchStamp} from '../../src/auckland/architecture-hips.js'
import {housePeriod,dwelling} from '../../src/auckland/architecture-front.js'
import {finishes} from '../../src/auckland/architecture-residence.js'
import {roofColour} from '../../src/auckland/homes.js'
import {solarPage} from '../../src/auckland/architecture-solar.js'
import {stackRecords} from '../../src/auckland/architecture-stack-survey.js'
import {recoverRoof} from '../../src/auckland/architecture-recovery.js'
import {surveyedEaves} from '../../src/auckland/architecture-eaves.js'
import {approachRecords} from '../../src/auckland/streetscape-observations.js'
import paths from '../../src/auckland/streetscape-entrance-data.js'
import lawns from '../../src/auckland/streetscape-entrance-lawns.js'
import drives from '../../src/auckland/streetscape-vehicle-data.js'
import {withSeed} from '../../src/mesh.js'

const [,,file,target]=process.argv
const fit=JSON.parse(readFileSync(file))
const sites=JSON.parse(readFileSync(new URL('./rebuilt.json',import.meta.url)))
const table={},ids=new Set(),added=new Set()
const read=(type,key)=>gunzipSync(Buffer.from(readFileSync(
  new URL('../../Auckland-data/'+type+'/'+key+'.js',import.meta.url),'ascii'
).split('"')[3],'base64'))
for(const k of Object.keys(rebuiltPages))delete rebuiltPages[k]
assert.equal(sites.length,fit.length)

function palette(s,r,recent=false){
  const id=r[0],data=r.slice()
  const m={...pathBounds(r[1],.1,s.x,s.z),id,s,r}
  withSeed(hash(m.x,m.z,id),()=>{
    data[5]=roofColour(r[5])
    if(!dwelling(r))return
    const period=recent?(r[6]===2?'terrace':'modern'):housePeriod(null,m)
    const p=finishes(m,period,data[5],true)
    data[9]=[p.body,p.salt,p.shed?10:p.period==='villa'?11:p.brick?15:p.bungalow?13:12]
  })
  return data
}

// The original packed positions are six planes of one-byte components.
// Match every vertex, not a nearby centre or a best-effort triangle range.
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

for(const [index,{sheet:key,old,ways,original,count,adjoining}] of sites.entries()){
  const owners=adjoining?[...old,...adjoining.old]:old
  const extra=adjoining?.plans||[]
  const proposals=ways.map(([way,n])=>[-way,n])
  for(const [id,,n] of extra){
    assert(id< -1e11)
    proposals.push([id,n])
  }
  assert(proposals.length>=owners.length)
  const data=read('sheets',key),s=unpackSheet(data,false,read('roofs',key)),{i,j}=s
  const bare=unpackSheet(data,false)
  const lane=sites[index].route
  if(lane)assert.deepEqual(s.r.find(q=>q[0]===lane[0]),lane)
  const source=read('outlook',key)
  assert.equal(source.readUInt32BE(0),0x414b5632)
  const at=16+14*source.readUInt32LE(8)
  const n=source.readUInt32LE(at),size=source.readUInt32LE(at+4),p=source.subarray(at+8)
  const prior=previous(i,j,p,n,size)
  const page=table[key]??=[n,size]
  const access=new Set([...approachRecords(paths[key]),...approachRecords(lawns[key],true),
    ...approachRecords(drives[key])].map(q=>q.id))
  const current=[],earlier=[],members=[]
  assert(old.length>=(sites[index].block?1:2)&&ways.length>=old.length)
  assert(old.some(([id])=>id>0))
  if(!sites[index].block)assert(old.some(([id])=>id< -1e11))
  for(const [id,path] of owners){
    assert(!ids.has(id)&&(id>0||id< -1e11))
    ids.add(id)
    const a=s.b.filter(r=>r[0]===id),b=bare.b.filter(r=>r[0]===id)
    assert(a.length===1&&b.length===1)
    const r=a[0],other=b[0]
    for(const v of [r,other]){
      assert(!v[9]&&!v[10]?.length&&!v[11]?.length&&v.length<=13)
      assert.deepEqual(v[1],path)
    }
    assert.equal(r[5],other[5])
    assert.equal(structureStamp(r),structureStamp(other))
    assert(!access.has(id)&&!solarPage(s.x,s.z)?.has(id)&&!stackRecords(s)?.has(id))
    assert.equal(surveyedEaves(s,r),r)
    assert.equal(recoverRoof(r),r)
    current.push(r)
    earlier.push(other)
    const roof=palette(s,r)
    let owner=span(packRoofs(i,j,[roof]),p,n)
    if(!owner&&r[12]?.length){
      roof[6]=7
      owner=span(packRoofs(i,j,[roof]),p,n)
    }
    assert(owner,'Historical surface missing '+id)
    const [first,length]=owner
    assert(!prior.some(q=>q.first<first+length&&q.end>first),'Prior edit '+id)
    for(const [,,l,h] of [...page.slice(2).flatMap(q=>q[0]),...members])assert(l>=first+length||l+h<=first)
    members.push([id,structureStamp(r),...owner,pitchStamp(r),pitchStamp(other),r[5]])
  }
  const incoming=fit[index]
  assert.equal(incoming.length,proposals.length)
  const houses=incoming.map((r,k)=>{
    const id=r[0]
    assert(id===proposals[k][0]&&id<0&&!added.has(id)&&dwelling(r))
    if(k<ways.length)assert(id> -1e11)
    else{
      const [,path]=extra[k-ways.length]
      assert.deepEqual(r[1],path.map((n,i)=>n+adjoining.shift[i%2]))
    }
    assert(!s.b.some(q=>q[0]===id)&&!access.has(id))
    added.add(id)
    const tone=palette(s,r,true)
    const q=[...r.slice(0,9),[tone[5],...tone[9]]]
    if(r[12]){
      assert.equal(r[12].length,6)
      q.push(r[12])
    }
    return q
  })
  const addressCount=houses.map(()=>0)
  let previousCount=0
  for(const [x,z] of s.d){
    const inside=r=>within(r[1],x,z,.1)
    const hit=houses.filter(inside)
    assert(hit.length<=1)
    if(current.some(inside)){assert(hit.length);previousCount++}
    if(hit.length)addressCount[houses.indexOf(hit[0])]++
  }
  assert.equal(previousCount,count+(adjoining?.count||0))
  assert.deepEqual(addressCount,proposals.map(q=>q[1]))
  const context=vicinityStamp(s,[...current,...houses],3)
  assert.equal(context,vicinityStamp(bare,[...earlier,...houses],3))
  assert.deepEqual([members,context],original,'New survey at '+key)
  page.push([members,houses,context])
}
const code=Object.entries(table).map(([key,page])=>'  '+JSON.stringify(key)+':'+JSON.stringify(page))
writeFileSync(target,'// Generated by scripts/auckland/rebuilt.mjs. OSM ways and LINZ 2024 surface observations.\n'+
  '// Each site retains all previous owners, mapped or inferred envelopes and one surrounding survey signature.\n'+
  'export const rebuiltPages={\n'+code.join(',\n')+'\n}\n')
console.log({pages:code.length,sites:sites.length,removed:ids.size,added:added.size})
