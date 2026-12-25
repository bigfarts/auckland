// node test/architecture-intervals.mjs [--all]
// Cover every sheet, including older plans with a negative six-byte ID.
// --all also draws the three walking levels at every changed house.
import assert from 'node:assert/strict'
import {intervalPages} from '../src/auckland/architecture-interval-data.js'
import {siteInterval,datedStyle} from '../src/auckland/architecture-interval.js'
import {datedDetails,roofHistory} from '../src/auckland/architecture-history.js'
import {facadeModel} from '../src/auckland/architecture-primary.js'
import {finishes,residence} from '../src/auckland/architecture-residence.js'
import {measuredSides} from '../src/auckland/architecture-street-cladding.js'
import {housePeriod,frontage} from '../src/auckland/architecture-front.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {roofColour} from '../src/auckland/homes.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {hash,pathBounds} from '../src/auckland/world.js'
import {withSeed} from '../src/mesh.js'
import {District} from '../src/auckland/batch.js'
import {district} from './district.mjs'

// The farthest walk tier reduces a masonry stack to a single shaft.
// Check the placed primitive, including its registered roof position.
class House extends District{
  box(x,y,z,w,h,d,...rest){
    if(this.level===2&&w===.843&&d===.651)this.shaft=this.worldPoint(x,y+h*.5,z)
    super.box(x,y,z,w,h,d,...rest)
  }
}
const all=process.argv.includes('--all')
const {world,area,get}=district()
const total={surface:0,tag:0,changed:0,doors:0,meshes:0,triangles:0}
const seen=new Set(),stages={},missing=[]
const trims=new Set(),stains=new Set(),surrounds=new Set()
for(const [key,source] of Object.entries(intervalPages)){
  const s=get(key)
  const bytes=Buffer.from(source,'base64')
  assert.equal(bytes.length%16,0)
  const rows=new Map(s.b.map(r=>[r[0],r]))
  for(let k=0;k<bytes.length;k+=16){
    const id=bytes.readIntLE(k,6),stamp=bytes.readUInt32LE(k+6),kind=bytes[k+10]&15
    assert(!seen.has(id))
    seen.add(id)
    const q=siteInterval(key,id,stamp,kind)
    assert(q)
    assert(!siteInterval(key,id,(stamp+1)>>>0,kind))
    assert(!siteInterval(key,id,stamp,kind+1))
    assert(!siteInterval('_',id,stamp,kind))
    if(q.year){
      assert(q.year>=1800&&q.year<=2025&&q.way>0)
      total.tag++
    }else{
      assert(q.band>=1&&q.band<=3&&q.interior>=25&&Math.abs(q.before)<=.621&&q.after>=2.6)
      total.surface++
    }
    const r=rows.get(id)
    if(!r||kind!==r[6]||stamp!==structureStamp(r)){
      if(r)assert(!datedStyle({r,s}))
      missing.push(id)
      continue
    }
    const m={id,s,r,...pathBounds(r[1],.1,s.x,s.z)}
    assert.equal(datedStyle(m),q.style||undefined)
    if(!q.style)continue
    const shifted=structuredClone(r)
    shifted[1][0]++
    assert(!datedStyle({...m,r:shifted}))
    const other=structuredClone(r)
    other[6]=r[6]===1?2:1
    assert(!datedStyle({...m,r:other}))
    const original=facadeModel(m)
    assert(!roofHistory(original)&&!measuredSides(m))
    const seed=hash(m.x,m.z,id),colour=roofColour(r[5])
    let base
    withSeed(seed,()=>base=finishes(m,housePeriod(null,m),colour))
    const snapshot={...base}
    const live=datedDetails(original,base,m)
    assert.deepEqual(base,snapshot)
    if(q.style==='recent'){
      const again=datedDetails(original,base,m)
      for(const k of ['cedar','frame','trim','accent','surround']){
        assert(Number.isInteger(live[k])&&live[k]>0&&live[k]<=0xffffff)
        assert.equal(live[k],again[k])
      }
      assert.equal(live.trim,live.frame)
      trims.add(live.trim)
      stains.add(live.cedar)
      surrounds.add(live.surround)
    }
    assert.equal(live.shellForm,base)
    assert.equal(live.eraStyle||live.period,q.style)
    for(const k of ['body','material','skin','roof','id','salt','pavilion'])assert.equal(live[k],base[k],k)
    stages[q.style]=(stages[q.style]||0)+1
    total.changed++
    const regression=id===-173272698458||id===3832354||id===-158189157921||id===5213454
    if(!all&&!regression&&stages[q.style]>4&&total.changed%43)continue
    area(m.x,m.z,125)
    const path=corners(r[1],s),lines=edges(path)
    const front=()=>stepPlan(world,m,frontage({region:world},m,lines))
    const prior=front()
    if(prior)total.doors++
    for(const level of [0,1,2]){
      const b=new House(world,m.x-.01,m.z-.01,.02,level,1)
      withSeed(seed,()=>residence(b,m,path,lines,r[2]*.1,null,colour))
      if(level===2&&q.style==='recent'){
        if(!r[13]?.length)assert(!b.shaft,'Conjectural stack on a modern roof '+id)
        if(id===5213454)assert(b.shaft,'Missing surveyed stack')
        if(b.shaft){
          assert(Math.abs(b.shaft.x-s.x-r[13][1]*.1)<1e-6)
          assert(Math.abs(b.shaft.z-s.z-r[13][2]*.1)<1e-6)
        }
      }
      const {parts}=b.finish()
      assert(parts.length)
      if(id===-173272698458)assert(!parts.some(q=>q.id==='balustrade'),'Unobserved glass balcony')
      for(const q of parts){
        assert(q.i.every(i=>3*i<q.p.length)&&[q.p,q.n,q.c,q.u].every(a=>a.every(Number.isFinite)),id)
        total.triangles+=q.i.length/3
      }
      total.meshes++
    }
    const after=front()
    for(const k of ['x','y','l','r','depth','count','run','rise','turn'])assert.equal(prior?.[k],after?.[k])
  }
}
assert.deepEqual(missing,[])
assert(trims.size>=8&&stains.size>=6&&surrounds.size>=16)
assert(total.changed>1700&&total.surface>5300&&total.tag>600&&total.doors)
assert.equal(seen.size,total.surface+total.tag)
if(all)assert.equal(total.meshes,3*total.changed)
console.log({pages:Object.keys(intervalPages).length,...total,stages})
