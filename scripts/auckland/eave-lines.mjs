// Keep compact street-level observations on unchanged survey plans.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {district} from '../../test/district.mjs'
import {pathBounds} from '../../src/auckland/world.js'
import {clearance,verify,protectedPlan} from './eave-site.mjs'
import {dripStrips} from '../../src/auckland/architecture-drip-strips.js'
import {dripPages} from '../../src/auckland/architecture-drip-data.js'
import {dripMask,serviceFree} from '../../src/auckland/architecture-dripline.js'
import {pitchStamp} from '../../src/auckland/architecture-hips.js'
import {frontage} from '../../src/auckland/architecture-front.js'
import {schoolBuilding} from '../../src/auckland/architecture-schools.js'
import {shelter} from '../../src/auckland/architecture-overhang.js'
import {partyLevel} from '../../src/auckland/architecture-household.js'
import {solarPage} from '../../src/auckland/architecture-solar.js'
import {corners,edges} from '../../src/auckland/roofs.js'

const pages=JSON.parse('['+readFileSync(process.argv[2],'utf8').trim().replaceAll('\n',',')+']')
const stats={registered:0,edges:0,metres:0,pages:0,proposed:0,unmatched:0,protected:0,access:0,unsafe:0}
const {world,area,get}=district()
for(const key of Object.keys(dripPages))delete dripPages[key]
for(const key of Object.keys(dripStrips))delete dripStrips[key]
const log=[]
function pack(rows){
  const bytes=[]
  const variable=n=>{
    assert(Number.isInteger(n)&&n>0&&n<0x80000000)
    while(n>127){bytes.push((n&127)|128);n>>>=7}
    bytes.push(n)
  }
  let id=0
  for(const [fid,stamp,mask] of rows){
    variable(fid-id)
    id=fid
    for(let i=0;i<32;i+=8)bytes.push(stamp>>i&255)
    variable(mask)
  }
  return Buffer.from(bytes).toString('base64')
}

for(const [key,rows] of pages){
  const s=get(key),byId=new Map(s.b.map(r=>[r[0],r])),solar=solarPage(s.x,s.z)
  let ready=false
  const accepted=[]
  for(const [id,stamp,original,metrics] of rows){
    stats.proposed++
    const r=byId.get(id)
    if(!r||pitchStamp(r)!==stamp){stats.unmatched++;continue}
    const m={s,r,id,...pathBounds(r[1],.1,s.x,s.z)}
    const outline=corners(r[1],s),lines=edges(outline)
    if(protectedPlan(m,outline,lines,solar)){
      stats.protected++
      continue
    }
    if(!ready){area(s.x+600,s.z+600,750);ready=true}
    const layout=frontage({region:world},m,lines)
    let mask=serviceFree(lines,layout,original)
    if(!mask||schoolBuilding(m,world)||shelter(m,world,lines,layout)||lines.some(e=>partyLevel(e,layout.neighbours)!=null)){
      stats.access++
      continue
    }
    for(let j=0;j<lines.length;j++)if(mask&1<<j&&!clearance(world,m,lines,j))mask&=~(1<<j)
    if(!mask||!verify(world,m,lines,mask)){
      stats.unsafe++
      continue
    }
    accepted.push([id,stamp,mask])
    let k=0
    for(let j=0;j<lines.length;j++)if(original&1<<j){
      const data=metrics[k++]
      if(mask&1<<j){
        stats.edges++
        stats.metres+=lines[j].w
        if(process.argv[4])log.push([key,id,j,...data])
      }
    }
    stats.registered++
  }
  if(accepted.length){
    accepted.sort((a,b)=>a[0]-b[0])
    dripPages[key]=pack(accepted)
    for(const [id,,mask] of accepted)assert.equal(dripMask({id,r:byId.get(id),s}),mask)
    stats.pages++
  }
  if(stats.proposed%500<rows.length)console.error(stats.proposed,stats.registered,stats.edges)
}
const code=['// Estimated wall returns from 2024 surface transitions. See eave-lines.md.',
  'export const dripPages={',...Object.keys(dripPages).sort().map(key=>'  "'+key+'":"'+dripPages[key]+'",'),'}',''].join('\n')
console.log({...stats,bytes:code.length,gzip:gzipSync(code).length})
writeFileSync(process.argv[3],code)
if(process.argv[4])writeFileSync(process.argv[4],JSON.stringify(log))
