// node test/street-rings.mjs [frontage-checks.json [prior checkout]]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {height,skyline,prior,raw} from './terrace-rays.mjs'
import {district} from './district.mjs'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {surveyedProjection,applyPerimeters} from '../src/auckland/architecture-band-plan.js'
import {ringPages,ringSpans} from '../src/auckland/architecture-ring-data.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontage} from '../src/auckland/architecture-front.js'

const checks=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):{}
const {world,area}=district()
const source=JSON.parse(readFileSync(new URL('../scripts/auckland/street-rings.json',import.meta.url)))
const errors={old:[],walk:[],direct:[],packed:[]}
let probes=0
for(const [key,page] of Object.entries(ringPages)){
 const [i,j]=key.split('_').map(Number)
 const city=outlook(raw('outlook',key)).city
 const preview=blocks([[i,j,ringSpans[key].slice(2).map(span=>span[3])]])
 const sheet=raw('sheets',key)
 const archive=JSON.parse(sheet.subarray(-sheet.readUInt32LE(16))).b
 for(const p of page.plans){
  const original=archive.find(row=>row[0]===p.id)
  for(const fields of [p.original,p.coarse]){
   const sample=[p.id,original[1],...fields],copy=structuredClone(sample)
   const intact=[sample]
   applyPerimeters(i,j,intact)
   assert.deepEqual(intact,[p.r])
   for(const slot of [1,3,12]){
    const stale=structuredClone(copy)
    if(slot===1)stale[1][0]++
    if(slot===3)stale[3]++
    if(slot===12)stale[12]=[100,0,13]
    const before=structuredClone(stale),list=[stale]
    applyPerimeters(i,j,list)
    assert.deepEqual(list,[before])
   }
  }
  const row=source.find(q=>q.id===p.id)
  const [ox,oz,c,s]=row.base
  const at=(u,w)=>[ox+c*u+s*w,oz+s*u-c*w]
  area(ox,oz,150)
  const m=[...world.houses(ox,oz,55)].find(q=>q.id===p.id)
  assert(m)
  assert.equal(surveyedProjection(m.r),row.projection)
  const changed=structuredClone(m.r)
  changed[12][5]++
  assert.equal(surveyedProjection(changed),undefined)
  const cornersXZ=corners(m.r[1],m.s),lines=edges(cornersXZ)
  const wall=openingHeight(m,lines)
  const packed=skyline(city,m.s,p.owner),direct=skyline(preview,m.s,p.owner)
  const baseline=process.argv[3]?await prior(key,p.id,world,process.argv[3]):null
  for(const level of [0,1,2]){
   const b=new District(world,m.x-.01,m.z-.01,.02,level,1)
   homes(b)
   const f=frontage(b,m)
   assert(f.door?.observed&&f.garage)
   for(const [q,position] of [[f.door,row.entry],[f.garage,row.garage]]){
    const [x,z]=at(...position)
    assert(Math.hypot(q.x-x,q.z-z)<.03)
   }
   const {parts}=b.finish()
   for(const part of parts){
    for(const a of [part.p,part.c,part.n,part.u])assert(a.every(Number.isFinite))
   }
   const roof=parts.filter(q=>q.id==='archIron'||q.id==='panTiles')
   const all=parts.filter(q=>q.id==='paint'||roof.includes(q))
   assert(roof.length)
   function compare(x,z,rim){
    const y=height(rim?all:roof,x-b.ox,z-b.oz)
    const a=height(direct,x,z),d=height(packed,x,z)
    const h=wall(x,z)+row.datum
    assert(Math.abs(y-h)<(rim?.029:.006),'Walking mismatch '+[level,x,z,h,y,a,d,rim])
    assert(Math.abs(a-h)<.008,'Direct mismatch '+[level,x,z,h,y,a,d,rim])
    assert(Math.abs(d-h)<.044,'Packed mismatch '+[level,x,z,h,y,a,d,rim])
    probes++
   }
   for(const e of lines){
    const at=(t,z)=>[e.x+e.nz*t+e.nx*z,e.z-e.nx*t+e.nz*z]
    for(let j=1;j<7;j++){
     const t=e.w*j/7
     compare(...at(t,-.273),false)
     compare(...at(t,p.projection-.124),true)
     assert(world.blocked(...at(t,-.339),.11))
     assert(!world.blocked(...at(t,.477),.099))
    }
   }
   for(let u=0;u<16;u++)for(let w=0;w<21;w++){
    const a=(u+.5)/16,b=(w+.5)/21
    const position=[0,1].map(k=>{
      const [l,r,v,z]=cornersXZ.map(q=>q[k])
      return (l*(1-a)+r*a)*(1-b)+(z*(1-a)+v*a)*b
    })
    compare(...position,false)
   }
   if(level===0)for(const [x,z,target,fitted] of checks[p.id]??[]){
    const y=height(roof,x-b.ox,z-b.oz)
    assert(Math.abs(y-fitted)<.024,'Predicted surface mismatch '+[x,z,fitted,y])
    errors.walk.push(Math.abs(y-target))
    errors.direct.push(Math.abs(height(direct,x,z)-target))
    errors.packed.push(Math.abs(height(packed,x,z)-target))
    if(baseline)errors.old.push(Math.abs(baseline(x,z)-target))
   }
  }
 }
}
console.log('Roof checks',probes)
for(const [key,list] of Object.entries(errors))if(list.length){
 const hits=list.filter(Number.isFinite).sort((a,b)=>a-b)
 const at=t=>hits[Math.floor(t*hits.length)]
 console.log(key,hits.length,'/',list.length,'median',at(.5),'p90',at(.9))
 if(key!=='old'){
  assert.equal(hits.length,list.length)
  assert(at(.5)<.04&&at(.9)<.09)
 }
}
