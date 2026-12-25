// Make one decision for the street and horizon. Every candidate has
// disjoint fitting cells, first mesh review and a last set of checks.
// Missing comparison points or a mismatched sheet invalidate the report.
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {readCellFaces} from '../../src/auckland/architecture-cell-facets.js'
import {cellSource} from './roof-cell-table.mjs'

const [input,report,output]=process.argv.slice(2)
const extended=process.argv.includes('--extended')
const table=extended?'extendedFaces':'pairedFaces'
const faces=(await import(pathToFileURL(resolve(input)).href))[table]
const {rows}=JSON.parse(readFileSync(report,'utf8'))
const results=new Map(rows.map(r=>[r.id,r]))
assert.equal(results.size,rows.length)
const chosen={},retained=[]
for(const [key,text] of Object.entries(faces)){
  const [count,size,...entries]=readCellFaces(text)
  const valid=[]
  for(const record of entries){
    const [,,,r]=record
    const q=results.get(r[0])
    assert(q&&q.key===key&&q.n>0,'Missing paired roof '+r[0])
    assert(q.before.length===4&&q.after.length===4)
    assert([...q.before,...q.after].every(x=>Number.isFinite(x)&&x>=0))
    results.delete(q.id)
    if(q.after.every((e,i)=>e<=q.before[i])){
      valid.push(record)
      retained.push(q)
    }
  }
  if(valid.length)chosen[key]=[count,size,...valid]
}
assert.equal(results.size,0)
assert(retained.length)
writeFileSync(output,cellSource(chosen,extended?'extended':'paired',table))
const points=retained.reduce((n,q)=>n+q.n,0)
const error=field=>retained.reduce((n,q)=>n+q.n*q[field][0],0)/points
console.log(Object.keys(chosen).length,'pages',retained.length,'plans',points,'reserved checks',
  error('before').toFixed(4),error('after').toFixed(4))
