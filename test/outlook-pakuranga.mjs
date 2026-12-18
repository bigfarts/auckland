// node test/outlook-pakuranga.mjs
// Every street block is activated independently. Both sides of a seam
// must meet their exact station, even at the 1,200 m packed page edge.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {outlook} from '../src/auckland/outlook-build.js'
import {pakurangaOutlook} from '../src/auckland/outlook-pakuranga.js'
import {pakurangaPoint as at,pakurangaRows as rows,pakurangaStart as begin,
  pakurangaEnd as end} from '../src/auckland/terrain-pakuranga.js'

const stats={sections:0,cells:0,verts:0}
const parts=new Map()
for(const i of [8,9]){
  const key=i+'_5'
  const raw=gunzipSync(Buffer.from(readFileSync(new URL(
    '../Auckland-data/outlook/'+key+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
  const native=raw.readUInt32LE(16+14*raw.readUInt32LE(8))
  const {position,owner,index}=outlook(raw,false).city
  const verts=new Set()
  for(const k of index)if(k>=native)verts.add(k)
  // Other historic roof corrections also append vertices to these
  // pages. Measure the flyover by itself and verify the full suffix.
  let count=0
  pakurangaOutlook({cell(){},face(){count+=4},line(){count+=16}},i,5)
  stats.verts+=count
  for(let k=position.length/3-count;k<position.length/3;k++)assert(verts.has(k))
  for(const k of verts){
    assert(k<position.length/3)
    const x=owner[k*2],z=owner[k*2+1]
    const cell=x+'_'+z
    if(!parts.has(cell))parts.set(cell,new Set())
    parts.get(cell).add([position[k*3]+(1200*i+600)*32,position[k*3+1],position[k*3+2]+6600*32].join())
  }
}
const cells=new Set()
for(let k=1;k<rows.length;k++){
  const a=rows[k-1],d=rows[k]
  if(a.u<begin-.001||d.u>end+.001)continue
  const cell=Math.floor((a.x+d.x)/120)+'_'+Math.floor((a.z+d.z)/120)
  cells.add(cell)
  const points=parts.get(cell)
  assert(points,cell)
  for(const p of [a,d])for(const s of [-1,0,1]){
    for(const h of [0,1.042]){
      const q=at(p,s*p.half,h).map(x=>Math.round(Math.fround(x)*32)).join()
      assert(points.has(q),cell+' station '+p.u+' offset '+s+' cap '+h)
    }
  }
  stats.sections++
}
stats.cells=cells.size
assert(stats.cells>12&&stats.sections>250)
assert(stats.verts<30000)
console.log(stats)
