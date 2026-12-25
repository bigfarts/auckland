// Both calls use the real sheet decoder and walk/skyline builders. No
// analytic height from the solver is used as a substitute for a ray.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {homes} from '../../src/auckland/homes.js'
import {facetPages} from '../../src/auckland/architecture-facet-data.js'
import {outlook} from '../../src/auckland/outlook-build.js'
import {archived,owner} from './roof-halls-mesh.mjs'
import {observations,rays} from './roof-compound-surface.mjs'

import {extraFaces,extendedFaces} from '../../src/auckland/architecture-extra-facets.js'
import {shedFaces} from '../../src/auckland/architecture-garage-roof-data.js'
import {pairedFaces} from '../../src/auckland/architecture-paired-data.js'
import {cellFaces} from '../../src/auckland/architecture-cell-facets-data.js'
import {readCellFaces} from '../../src/auckland/architecture-cell-facets.js'

const [check,report,mode,source]=process.argv.slice(2)
const entries=mode==='--entries'
const garages=mode==='--garages'
const extended=mode==='--extended'
const paired=extended||mode==='--paired'
const cells=paired||mode==='--cells'||entries||garages
const target=extended?extendedFaces:paired?pairedFaces:garages?shedFaces:entries?extraFaces:cellFaces
const field=extended?'extendedFaces':paired?'pairedFaces':garages?'shedFaces':entries?'entryFaces':'cellFaces'
const packed=cells&&source?(await import(pathToFileURL(resolve(source)).href))[field]:{...target}
for(const key of Object.keys(extendedFaces))delete extendedFaces[key]
if(paired){
  if(!extended)for(const key of Object.keys(pairedFaces))delete pairedFaces[key]
}else if(garages){
  for(const key of Object.keys(shedFaces))delete shedFaces[key]
}else{
  for(const key of Object.keys(extraFaces))delete extraFaces[key]
  if(!entries)for(const key of Object.keys(cellFaces))delete cellFaces[key]
}
const data=observations(check)
const after=cells?Object.fromEntries(Object.entries(packed).map(([k,v])=>[k,readCellFaces(v)])):{...facetPages}
const results={}
const sum=a=>a.reduce((s,v)=>s+v,0)
const mean=a=>sum(a)/a.length
const uncovered=[]
const rows=[]
for(const version of ['prior','current']){
  if(!cells)for(const key of Object.keys(facetPages))delete facetPages[key]
  if(version==='current'){
    if(cells)Object.assign(target,packed)
    else Object.assign(facetPages,after)
  }
  const {world,get,area}=district()
  for(const [key,page] of Object.entries(after)){
    const valid=page.slice(2).filter(q=>data.has(q[3][0]))
    if(!valid.length)continue
    const s=get(key)
    const city=outlook(archived(key).raw).city
    for(const [,,,profile] of valid){
      const id=profile[0],r=s.b.find(q=>q[0]===id)
      if(version==='current')assert.deepEqual(r[12],profile[12])
      const {x,z}=owner(s,r)
      const pts=data.get(id)
      area(x,z,165)
      const walks=[0,1,2].map(level=>{
        const b=new District(world,x-.01,z-.01,.02,level,1)
        homes(b)
        const ray=rays(pts,true)
        for(const part of b.finish().parts)ray.mesh(part.p,part.i,b.ox-s.x,b.oz-s.z)
        return ray.error()
      })
      const ray=rays(pts,true)
      ray.mesh(city.position,city.index,600,600,1/32)
      const all=[...walks,ray.error()]
      for(const [tier,errors] of all.entries())for(let k=0;k<pts.length;k++)if(!Number.isFinite(errors[k])){
        // Old AKV2 triangles can have a small crack on a packed ridge.
        // Record the actual ray and require the replacement to cover it.
        assert(cells&&tier===3&&version==='prior'&&errors[k]===Infinity,
          'Uncovered survey return '+[version,tier,key,id,k])
        uncovered.push({key,id,point:pts[k]})
      }
      const record=results[id]??={id,x,z,key,n:pts.length}
      record[version]=all
    }
  }
}
function distribution(values){
  const sorted=values.slice().sort((a,b)=>a-b)
  return [mean(values),sorted[sorted.length>>1],sorted[Math.floor(sorted.length*.9)],sorted.filter(a=>a>.25).length]
}
const list=Object.values(results)
if(garages)assert.equal(list.length,data.size,'Unregistered garage observations')
for(const {id,x,z,key,n,prior,current} of list){
  if(cells){
    // Compare like for like. Missing old skyline triangles cannot drop a
    // whole house or remove its walking-level samples from the statistics.
    const before=prior[3],after=current[3]
    current[3]=after.filter((_,k)=>Number.isFinite(before[k]))
    prior[3]=before.filter(Number.isFinite)
    assert(prior[3].length>0)
  }
  rows.push({key,id,x,z,n,before:prior.map(mean),after:current.map(mean)})
}
const totals=['walk','medium','coarse','sky'].map((label,i)=>{
  const a=list.flatMap(f=>f.prior[i]),b=list.flatMap(f=>f.current[i])
  const worse=rows.filter(q=>q.after[i]>q.before[i])
  return {label,prior:distribution(a),current:distribution(b),
    worsened:worse.length,large:worse.filter(q=>q.after[i]-q.before[i]>.05).map(q=>q.id),
    positive:a.filter((y,k)=>b[k]+.25<y).length,negative:a.filter((y,k)=>y+.25<b[k]).length}
})
writeFileSync(report,JSON.stringify(cells?{rows,totals,uncovered}:{rows,totals}))
if(cells)console.log(uncovered.length,'earlier skyline gaps, all now covered')
console.log(rows.length,'plans',sum(rows.map(r=>r.n)),'rays')
for(const q of totals){
  const show=v=>v.map(y=>+y.toFixed(4))
  console.log(q.label,show(q.prior),show(q.current),q.worsened,q.large.length,q.positive,q.negative)
}
