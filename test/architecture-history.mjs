// Run with --all to build all three walking detail levels at every changed plan.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {ridgeSite} from '../src/auckland/architecture-ridge-plan.js'
import {historyPages} from '../src/auckland/architecture-history-data.js'
import {streetPlans} from '../src/auckland/architecture-street-openings.js'
import {translatedSource} from '../src/auckland/architecture-placement.js'
import {roofHistory,datedDetails} from '../src/auckland/architecture-history.js'
import {hash,pathBounds} from '../src/auckland/world.js'
import {withSeed} from '../src/mesh.js'
import {District} from '../src/auckland/batch.js'
import {residence,finishes} from '../src/auckland/architecture-residence.js'
import {housePeriod,frontage} from '../src/auckland/architecture-front.js'
import {roofColour} from '../src/auckland/homes.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {edges,corners} from '../src/auckland/roofs.js'

const all=process.argv.includes('--all')
const {area,world,get}=district()
const counts=Array(6).fill(0),styles={}
let meshes=0,faces=0,doors=0,translated=0
const keys=Object.keys(historyPages)
const selected=keys.filter((_,i)=>all||i%Math.ceil(keys.length/20)===0)
for(const key of selected){
  const s=get(key)
  for(const r of s.b){
    const m={id:r[0],s,r,...pathBounds(r[1],.1,s.x,s.z)}
    const survey=roofHistory(m)
    if(!survey)continue
    assert(survey>=1&&survey<=5)
    counts[survey]++
    const source=translatedSource(r,s)
    if(source){
      assert.equal(roofHistory({...m,r:source}),survey)
      assert.equal(roofHistory({...m,r:structuredClone(r)}),undefined)
      translated++
    }
    const clone=structuredClone(r)
    clone[1][0]++
    assert.equal(roofHistory({...m,r:clone}),undefined)
    assert.equal(roofHistory({...m,r:[...r.slice(0,6),2,...r.slice(7)]}),undefined)
    const seed=hash(m.x,m.z,m.id)
    let base
    const colour=roofColour(r[5])
    withSeed(seed,()=>base=finishes(m,housePeriod(null,m),colour))
    const p=datedDetails(m,base)
    assert.notEqual(p,base)
    for(const k of ['body','roof','skin','material','id','salt'])assert.equal(p[k],base[k])
    const style=p.eraStyle||p.period
    styles[style]=(styles[style]||0)+1
    if(!all&&counts[survey]>4)continue
    area(m.x,m.z,150)
    const path=corners(r[1],s),lines=edges(path)
    const front=frontage({region:world},m,lines)
    const prior=stepPlan(world,m,front)
    if(prior)doors++
    for(const level of [0,1,2]){
      const b=new District(world,m.x-.01,m.z-.01,.02,level,1)
      withSeed(seed,()=>residence(b,m,path,lines,.1*r[2],null,colour))
      let count=0
      for(const part of b.finish().parts){
        for(const a of [part.p,part.n,part.u,part.c])assert(a.every(Number.isFinite),'invalid mesh at '+m.id)
        assert(part.i.every(k=>k>=0&&k<part.p.length/3))
        count+=part.i.length/3
      }
      assert(count>0)
      faces+=count
      meshes++
    }
    const updated=stepPlan(world,m,frontage({region:world},m,lines))
    for(const k of ['x','y','l','r','depth','count','run','rise','turn'])assert.equal(prior?.[k],updated?.[k])
  }
}
if(all){
  // The group-3 observation attached to a former house on the street
  // no longer has an active owner. Never reuse it on a neighbouring row.
  assert(streetPlans['-8_-6'].some(([id,stamp])=>id===3657548&&stamp===2866654867))
  const s=get('-8_-6')
  assert(!s.b.some(r=>r[0]===3657548))
  const raw=readFileSync(new URL('../Auckland-data/sheets/-8_-6.js',import.meta.url),'ascii')
  const data=gunzipSync(Buffer.from(raw.split('"')[3],'base64'))
  const r=JSON.parse(data.subarray(-data.readUInt32LE(16))).b.find(q=>q[0]===3657548)
  assert.equal(roofHistory({s,r}),3)
  // The registered survey of Engineer's Cottage supersedes the dated
  // plan. Reuse neither its era estimate nor its inferred joinery.
  const museum=get('-2_0')
  const cottage=museum.b.find(q=>q[0]===3965685)
  const registration=ridgeSite(cottage)
  assert(registration)
  assert.equal(roofHistory({s:museum,r:registration.prior}),1)
  assert.equal(roofHistory({s:museum,r:cottage}),undefined)
  assert.equal(translated,2)
  assert.deepEqual(counts,[0,1915,2984,758,402,836])
}
assert(meshes>=3&&doors>0)
console.log({pages:selected.length,counts,styles,doors,meshes,faces,translated})
