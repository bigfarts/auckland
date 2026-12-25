// Current rendered plans and stored metadata, in sheet-relative decimetres.
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet} from '../../src/auckland/archive.js'
import {structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {identitySite,coveredAddition} from '../../src/auckland/architecture-identity.js'
import {podiumAddition} from '../../src/auckland/architecture-podium-additions.js'
import {previousTerrace} from '../../src/auckland/architecture-compact-terraces.js'
const before=process.argv.includes('--before')
const source=new URL('../../Auckland-data/',import.meta.url)
function read(layer,sheet){
  const file=new URL(layer+'/'+sheet+'.js',source)
  if(existsSync(file))return gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
}
const counts={pages:0,outlines:0,foreign:0,named:0}
for(const file of readdirSync(new URL('sheets/',source)).sort()){
  if(!file.endsWith('.js'))continue
  const key=file.slice(0,-3)
  const s=unpackSheet(read('sheets',key),false,read('roofs',key))
  const page=[]
  for(const raw of s.b){
    if(before&&(podiumAddition(raw)||coveredAddition(raw)))continue
    const r=before?previousTerrace(key,raw)??identitySite(raw)?.source??raw:raw
    const id=r[0]
    page.push([...r.slice(0,9),r[9]||'',r[10]?.length||0,r[11]?.length?r[11]:null,r[12]?.length||0,structureStamp(r)])
    counts.outlines++
    if(r[9])counts.named++
    if(id<0&&id>-9e10)counts.foreign++
  }
  counts.pages++
  process.stdout.write(JSON.stringify([key,page])+'\n')
}
console.error(counts)
