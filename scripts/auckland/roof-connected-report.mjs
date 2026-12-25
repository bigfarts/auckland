// Registration has finished. Audit the actual surfaces using only
// previously withheld cells, with no further selection by height error.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from '../../test/district.mjs'
import {cellComparison} from './roof-cell-probes.mjs'
import {cellPages} from '../../src/auckland/architecture-cell-data.js'
import {opposedPages} from '../../src/auckland/architecture-opposed-data.js'
import {connectedPages} from '../../src/auckland/architecture-connected-data.js'
import {oldEnvelopes} from '../../src/auckland/architecture-recovery-far.js'
import {decodePitches,pitchStamp} from '../../src/auckland/architecture-hips.js'
import {observations,roofComparison} from './roof-compound-surface.mjs'

const opposed=process.argv.includes('--opposed')
const maxima=process.argv.includes('--maxima')
const registry=opposed?opposedPages:maxima?cellPages:connectedPages
const [proposals,held,laser,result]=process.argv.slice(2)
const survey=observations(held),cloud=observations(laser)
const pages=new Map(readFileSync(proposals,'utf8').trim().split('\n').map(q=>JSON.parse(q)))
const {area,get,world}=district()
const scores=[]

// Use the same measured points for all four means. Independently
// quantised edges can miss a ray on either skyline at a narrow joint.
// Count those rays explicitly and check that any gap is local.
function paired([n,...errors],xyz,misses){
  const sets=new Map(),total=[0,0,0,0,0]
  for(let k=0;k<n;k++){
    const [x,z]=xyz[k],cell=Math.floor(x*2)*4096+Math.floor(z*2)
    if(!errors.every(a=>Number.isFinite(a[k]))){
      assert(Number.isFinite(errors[0][k])&&Number.isFinite(errors[1][k]))
      misses.push([x,z,+!Number.isFinite(errors[2][k]),+!Number.isFinite(errors[3][k])])
      continue
    }
    if(!sets.has(cell))sets.set(cell,[0,0,0,0,0])
    const row=sets.get(cell)
    row[0]++
    total[0]++
    for(let j=0;j<4;j++){
      row[j+1]+=errors[j][k]
      total[j+1]+=errors[j][k]
    }
  }
  assert(total[0]>0)
  const balanced=[sets.size,0,0,0,0]
  for(const [count,...a]of sets.values())for(let j=0;j<4;j++)balanced[j+1]+=a[j]/count
  return [total,balanced]
}

function compare(world,s,raw,records,points,page,source){
  try{
    // Read the original skyline before the new registrations remove its
    // triangle indices. The frozen replacement rows remain available.
    delete registry[page]
    if(maxima&&points===survey)return cellComparison(points,world,s,raw,records)
    return roofComparison(points,world,s,raw,records,true)
  }finally{
    registry[page]=source
  }
}

function localGap(points,old,row,far,s,raw,records,page,source){
  if(!points.length)return
  const probes=[]
  for(const [x,z]of points){
    for(let j=0;j<8;j++)probes.push([x+Math.cos(Math.PI*j/4)/32,z+Math.sin(Math.PI*j/4)/32,0])
  }
  const map=new Map([[row[0],probes]])
  const result=compare(world,s,raw,records,map,page,source)(old,row,far)
  for(let k=0;k<probes.length;k+=8){
    for(const hits of result.slice(3))assert(hits.slice(k,k+8).some(Number.isFinite),
      'uncovered skyline interior '+row[0])
  }
}

const centres=new Map()
for(const [id,points]of survey)centres.set(id,points.map(([i,j,y])=>[i+.5,j+.5,y]))
for(const [page,source]of Object.entries(registry)){
  const s=get(page)
  const live=new Map(s.b.map(r=>[r[0],r]))
  const table=decodePitches(source,true)
  const file='Auckland-data/outlook/'+page+'.js'
  const raw=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
  const offset=16+14*raw.readUInt32LE(8)
  const n=raw.readUInt32LE(offset),p=raw.subarray(offset+8)
  const records=oldEnvelopes(s.i,s.j,p,n).filter(v=>table.has(v.r[0]))
  const distant=new Map(records.map(v=>[v.r[0],v.r]))
  assert.equal(table.size,distant.size)
  const check=compare(world,s,raw,records,maxima?survey:centres,page,source)
  const returns=records.some(q=>cloud.has(q.r[0]))&&compare(world,s,raw,records,cloud,page,source)
  let count=0
  for(const [id,stamp,,wall,peak,,,,profile,ring,pitch]of pages.get(page)){
    if(!table.has(id))continue
    count++
    const active=live.get(id),prior=active.slice()
    const far=distant.get(id)
    assert.deepEqual([active[3],active[4],...active[12]],pitch)
    assert.deepEqual([far[3],far[4],...far[12]],pitch)
    prior[3]=wall
    prior[4]=peak
    prior[12]=profile
    assert.equal(pitchStamp(prior),stamp)
    area(s.x+ring[0]*.1,s.z+ring[1]*.1,180)
    const cells=survey.get(id)
    assert(cells.every(([x,z])=>(x+3*z)%5===4))
    const gaps=[],missing=[]
    const [grid]=paired(check(prior,active,far),centres.get(id),gaps)
    assert.equal(grid[0]+gaps.length,cells.length)
    let direct
    if(cloud.has(id)){
      const xyz=cloud.get(id)
      assert(xyz.every(([x,z])=>(Math.floor(x)+3*Math.floor(z))%5===4))
      direct=paired(returns(prior,active,far),xyz,missing)
      assert.equal(direct[0][0]+missing.length,xyz.length)
    }
    localGap([...gaps,...missing],prior,active,far,s,raw,records,page,source)
    scores.push({id,page,grid,direct,gaps,missing})
  }
  assert.equal(count,table.size)
}
writeFileSync(result,JSON.stringify(scores))

function report(label,rows){
  assert(rows.every(r=>r.every(Number.isFinite)))
  let count=0,worse=0
  const total=[0,0,0,0]
  for(const [n,...errors]of rows){
    count+=n
    for(let j=0;j<4;j++)total[j]+=errors[j]
    if(errors[0]<errors[1]||errors[2]<errors[3])worse++
  }
  console.log(label,{plans:rows.length,worse,count,
    centimetres:total.map(x=>+(100*x/count).toFixed(2))})
}
report('Reserved metre cells',scores.map(q=>q.grid))
const observed=scores.filter(q=>q.direct)
assert.equal(observed.length,cloud.size)
report('Direct returns',observed.map(q=>q.direct[0]))
report('Occupied half-metres',observed.map(q=>q.direct[1]))
for(const field of ['gaps','missing']){
  const rows=scores.flatMap(q=>q[field])
  console.log('Unpaired sky rays',field,rows.length,
    {prior:rows.filter(r=>r[2]).length,current:rows.filter(r=>r[3]).length})
}
