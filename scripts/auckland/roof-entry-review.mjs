// Input is the original 1 m survey screen before adding broader roof
// families. Only retry exact entry, doorway and stair-placement failures.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {compareEntrances,clearEntrance} from './roof-entry-check.mjs'

const [input,report,output,packed,trace]=process.argv.slice(2)
const status=JSON.parse(readFileSync(report))
const ids=new Set()
if(!packed){
  for(const [id,reason] of status.skipped)
    if(['entry-0','entry-5','entry-8'].includes(reason))ids.add(id)
}else{
  const {entryFaces}=await import(pathToFileURL(resolve(packed)).href)
  const held=new Map(status.rows.map(q=>[q.id,q]))
  const results=compareEntrances(entryFaces)
  for(const row of results){
    const check=held.get(row.id)
    assert(check&&check.key===row.key&&check.after.length===4,'Missing grid check '+row.id)
    if(clearEntrance(row)&&check.after.every((v,k)=>v<check.before[k]))ids.add(row.id)
  }
  if(trace)writeFileSync(trace,JSON.stringify(results)+'\n')
}
const rows=readFileSync(input,'utf8').trim().split('\n').filter(q=>ids.has(JSON.parse(q)[1]))
assert.equal(rows.length,ids.size)
writeFileSync(output,rows.join('\n')+'\n')
console.log(rows.length,'plans')
