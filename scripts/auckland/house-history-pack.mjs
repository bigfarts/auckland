// Compact the dated observations that actually affect the existing joinery.
import assert from 'node:assert/strict'
import {readFileSync,existsSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet} from '../../src/auckland/archive.js'
import {pathBounds,hash} from '../../src/auckland/world.js'
import {housePeriod} from '../../src/auckland/architecture-front.js'
import {historicalStyle} from '../../src/auckland/architecture-history.js'
import {structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {finishes} from '../../src/auckland/architecture-residence.js'
import {roofColour} from '../../src/auckland/homes.js'
import {withSeed} from '../../src/mesh.js'

const data=new URL('../../Auckland-data/',import.meta.url)
function raw(folder,key){
  const file=new URL(folder+'/'+key+'.js',data)
  if(existsSync(file))return gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
}
const input=JSON.parse(readFileSync(process.argv[2]))
const stats={},counts=Array(6).fill(0)
const output=[],seen=new Set()
for(const [key,rows] of Object.entries(input)){
  const s=unpackSheet(raw('sheets',key),false,raw('roofs',key))
  const sites=new Map(s.b.map(r=>[r[0],r]))
  const bytes=[]
  let previous=0
  for(const [id,stamp,era] of rows){
    const r=sites.get(id)
    assert(r&&structureStamp(r)===stamp&&era>0&&era<=5)
    const m={r,s,id,...pathBounds(r[1],.1,s.x,s.z)}
    let p
    withSeed(hash(m.x,m.z,m.id),()=>p=finishes(m,housePeriod(null,m),roofColour(r[5])))
    const style=historicalStyle(m,p,era)
    if(!style)continue
    assert(!seen.has(id))
    seen.add(id)
    counts[era]++
    stats[style]=(stats[style]||0)+1
    let step=(id-previous)*8+era
    assert(step>7&&step<2**31)
    previous=id
    while(step>127){bytes.push((step&127)|128);step>>>=7}
    bytes.push(step,stamp&255,stamp>>>8&255,stamp>>>16&255,stamp>>>24)
  }
  if(bytes.length)output.push(`  '${key}':'${Buffer.from(bytes).toString('base64')}'`)
}
const source='// Plan continuity from Auckland Council, LINZ and SKYVUW, CC BY 4.0. See house-history.md.\n'+
  'export const historyPages={\n'+output.join(',\n')+'\n}\n'
writeFileSync(process.argv[3],source)
console.log({homes:seen.size,pages:output.length,counts,stats,bytes:source.length})
