// Check every packet, then compare the actual garden, side-fence,
// entrance and collision passes against the untrimmed solver.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {treesIn} from '../src/auckland/forest.js'
import {accessPaths,frontagePlan} from '../src/auckland/streetscape-access.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {propertySpans,boundaries} from '../src/auckland/streetscape-fronts.js'
import {clearDivisions,clearSpans,openBed} from '../src/auckland/streetscape-open.js'
import {hash,jitterSeed} from '../src/auckland/world.js'
import pages from '../src/auckland/streetscape-open-data.js'

const counts={cuts:0,whole:0,segments:0,rows:0,roots:0}
const crops=new Set()
for(const [key,[edges,plants]] of Object.entries(pages)){
  const [i,j]=key.split('_').map(Number)
  const url=new URL('../Auckland-data/parcels/'+key+'.js',import.meta.url)
  const parcels=gunzipSync(Buffer.from(readFileSync(url,'utf8').split('"')[3],'base64'))
  const clips=clearDivisions({i,j,parcels})
  assert.equal(!!clips,!!edges)
  for(const [k,row] of clips||[]){
    assert.equal(parcels.readUInt16LE(k+8),2)
    const length=.05*Math.hypot(parcels.readInt16LE(k)-parcels.readInt16LE(k+4),
      parcels.readInt16LE(k+2)-parcels.readInt16LE(k+6))
    const p={length,clear:row}
    let previous=-1,total=0
    for(let t=0;t<row.length;t+=2){
      const a=row[t],b=Math.min(length,row[t+1])
      assert(a>previous&&b-a>=3.099&&b<=length&&a>=0)
      previous=b
      total+=b-a
      counts.cuts++
      if(!a&&b===length)counts.whole++
    }
    let remaining=0
    for(const {l,r} of clearSpans(p,-length*.5,length*.5)){
      assert(l>=-length*.5&&r<=length*.5&&r-l>.854)
      remaining+=r-l
    }
    assert(Math.abs(length-remaining-total)<1e-7)
    counts.segments++
  }
  if(clips){
    const k=clips.keys().next().value
    parcels[k]^=1
    assert(!clearDivisions({i,j,parcels}))
  }
  const bytes=Buffer.from(plants,'base64')
  assert.equal(bytes.length%7,0)
  for(let at=0;at<bytes.length;at+=7){
    const id=key+'/'+bytes.readUInt32LE(at)
    assert(!crops.has(id))
    crops.add(id)
    const mask=bytes.readUIntLE(at+4,3)
    assert(mask>0&&mask<1<<19)
    const bands=mask.toString(2).split('0').filter(Boolean)
    for(const s of bands){
      assert(s.length>=4)
      counts.roots+=s.length
    }
    counts.rows++
  }
}
assert.equal(counts.cuts,23197)
assert.equal(counts.whole,4931)
assert.equal(counts.segments,22139)
assert.equal(counts.rows,18650)
assert.equal(counts.roots,155678)
if(process.argv[2]){
  const lines=readFileSync(process.argv[2],'utf8').trim().split('\n')
  for(const line of lines){
    const [i,j,id,,n]=JSON.parse(line)
    const key=i+'_'+j
    if(!crops.delete(key+'/'+id))continue
    const bytes=Buffer.from(pages[key][1],'base64')
    for(let k=0;k<bytes.length;k+=7)if(bytes.readUInt32LE(k)===id)
      assert(bytes.readUIntLE(k+4,3)<1<<n)
  }
  assert(!crops.size)
}

// Fresh tiles keep the cached survey, path and house placements separate
// between the two passes. Include hilly sections and a parcel join.
function collect(x,z,level){
  const {world,area}=district()
  area(x+30,z+30,300)
  const b=new District(world,x,z,60,level,1)
  const all=survey(b,31),paths=accessPaths(b,15)
  const spans=[]
  for(const {p,l,r} of propertySpans(b,all,paths))
    spans.push({a:p.ax,z:p.az,k:p.k,l,r})
  const sample=x===-9150&&world.houses(-9116,407,20).find(m=>m.id===3709512)
  let mask=0
  if(sample){
    const q=frontagePlan(b,sample),rnd=jitterSeed(hash(sample.x,sample.z,sample.id))
    for(let i=0;i<4;i++)rnd()
    const wide=Math.min(7.74,q.f.front.w*.546+.517),offset=q.rim+rnd(.53,1.038)
    const n=Math.ceil(wide*2/.821)
    mask=openBed(q,offset,wide,n)
    assert(!openBed({...q,yard:{}},offset,wide,n))
    assert(!openBed(q,offset+.1,wide,n))
    assert(!openBed(q,offset,wide,n+1))
  }
  boundaries(b,all)
  const trees=new District(world,x,z,60,level,1)
  treesIn(trees)
  return {spans,mask,solids:b.obstacles,plants:trees.crowns,paths:paths.map(p=>[p.ax,p.az,p.bx,p.bz,p.half])}
}
const cases=[[-9150,375],[-3240,4560],[3720,11580],[3300,-4980],[-2100,-15720],
  [10440,2640],[12780,39420],[-9240,-3300]]
let trimmed=0,absent=0,solids=0
for(const [x,z] of cases)for(const level of [0,1]){
  const saved={...pages}
  for(const key of Object.keys(pages))delete pages[key]
  const old=collect(x,z,level)
  Object.assign(pages,saved)
  const now=collect(x,z,level)
  assert.deepEqual(old.paths,now.paths)
  for(const s of now.spans){
    assert(old.spans.some(o=>o.a===s.a&&o.z===s.z&&o.k===s.k&&o.l<=s.l&&o.r>=s.r))
  }
  for(const s of old.spans)if(s.k!==2)assert(now.spans.some(o=>o.a===s.a&&o.z===s.z&&o.k===s.k&&o.l===s.l&&o.r===s.r))
  const length=spans=>spans.reduce((n,s)=>n+s.r-s.l,0)
  trimmed+=length(old.spans)-length(now.spans)
  solids+=old.solids.length-now.solids.length
  const kept=new Set(now.plants.map(t=>t.key))
  for(const t of old.plants)if(!kept.has(t.key)){
    assert(!t.frontage&&!t.screenReturn&&!t.edgeReturn)
    if(t.form==='hedge')absent++
  }
  if(x===-9150){
    assert.equal(now.mask,127)
    const atGate=t=>t.form==='hedge'&&t.x+x>-9111.9&&t.x+x<-9109.8&&t.z+z>410&&t.z+z<414.3
    assert(old.plants.filter(atGate).length>=5)
    assert(!now.plants.some(atGate))
  }
}
assert(trimmed>600&&absent>50&&solids>250)
console.log('Open garden survey',counts,{metres:Math.round(trimmed),absent,solids})
