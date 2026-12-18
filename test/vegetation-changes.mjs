// node test/vegetation-changes.mjs [--all]
// Exact AKV2 row round trips, stale-cache safety and city compatibility.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {amendedCanopy,canopyCRC,readCanopyChanges} from '../src/auckland/canopy-changes.js'
import {outlook,forest} from '../src/auckland/outlook-build.js'
import {treeEdits,encodeChanges} from '../scripts/auckland/canopy-delta.mjs'
import {groves,treePage,loadChanges} from '../scripts/auckland/canopy-tables.mjs'
import {plants} from '../scripts/auckland/canopy-records.mjs'
import {district} from './district.mjs'

const view=b=>new DataView(b.buffer,b.byteOffset,b.length)
const rows=v=>Buffer.from(v.buffer,v.byteOffset+16,14*v.getUint32(8,true))
const record=n=>Buffer.from(Array.from({length:14},(_,i)=>(n*613+i*179)&255))
const encode=list=>Buffer.concat(list.map(record))
const key='-7_13'
function sheet(before){
  const header=Buffer.alloc(16)
  header.write('AKV2')
  header.writeInt16LE(-7,4)
  header.writeInt16LE(13,6)
  header.writeUInt32LE(before.length/14,8)
  header.writeUInt32LE(9,12)
  return Buffer.concat([header,before,Buffer.from('buildings')])
}
function change(before,after){
  return encodeChanges(new Map([[key,treeEdits(before,after)]]))
}
assert.equal(canopyCRC(Buffer.from('123456789')),0xcbf43926)
assert.equal(readCanopyChanges(encodeChanges(new Map())).size,0)
assert.equal(treeEdits(encode([2]),encode([2])),undefined)
assert.throws(()=>treeEdits(Buffer.alloc(1),Buffer.alloc(0)))
let seed=719
const random=n=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)%n
for(let pass=0;pass<160;pass++){
  const start=Array.from({length:random(68)},()=>random(48))
  const end=start.slice()
  for(let n=0;n<8;n++)end.splice(random(end.length+1),random(5),random(98))
  if(pass%3===0)start.length=0
  else if(pass%3===1)end.length=0
  const a=encode(start),b=encode(end)
  if(a.equals(b))continue
  const source=sheet(a),copy=Buffer.from(source)
  const data=change(a,b),edits=readCanopyChanges(data)
  assert.deepEqual(encodeChanges(edits),data)
  const updated=amendedCanopy(view(source),edits)
  assert.deepEqual(rows(updated),b)
  assert.deepEqual(source,copy)
  assert.equal(amendedCanopy(updated,edits),updated)
  const native=view(sheet(b))
  assert.equal(amendedCanopy(native,edits),native)
}

const before=encode([1,2,3]),after=encode([1,6,7,3])
const source=sheet(before),bytes=change(before,after),edits=readCanopyChanges(bytes)
assert.throws(()=>readCanopyChanges(bytes.subarray(0,-1)))
assert.throws(()=>readCanopyChanges(bytes.subarray(0,7)))
assert.throws(()=>readCanopyChanges(bytes.subarray(1)))
for(const offset of [0,4,6,8,16,22,57]){
  const changed=Buffer.from(source)
  changed[offset]^=1
  const stale=view(changed)
  assert.equal(amendedCanopy(stale,edits),stale)
}
// A building-only change must not disable a matching tree revision.
const building=Buffer.from(source)
building[building.length-1]^=1
assert.deepEqual(rows(amendedCanopy(view(building),edits)),after)
for(const offset of [20,24,32,36,40,44,bytes.length-1]){
  const corrupt=Buffer.from(bytes)
  corrupt[offset]^=0x40
  const original=view(source)
  assert.equal(amendedCanopy(original,readCanopyChanges(corrupt)),original)
}

const folder=process.argv.find(x=>x.startsWith('--dir='))?.slice(6)||groves
const updates=loadChanges(folder)
assert(updates.size>0,'Generate canopy-changes.mjs first')
const tested=new Set(['1_-1','0_-2','-1_-1','4_3','3_-3'])
const stats={pages:updates.size,matched:0,rebaked:0,checked:0,bytes:0}
const full=process.argv.includes('--all')
for(const [id,edit] of updates){
  if(!full&&!tested.has(id))continue
  const src=treePage(id)
  const result=amendedCanopy(src,updates)
  assert.equal(result.getUint32(8,true),edit.after,id+' count')
  assert.equal(canopyCRC(rows(result)),edit.toCRC,id+' stale base')
  assert.equal(amendedCanopy(result,updates),result,id+' replay')
  if(result===src)stats.rebaked++
  else stats.matched++
  stats.bytes+=rows(result).length
}
const atlas=district()
for(const id of tested){
  const page=new URL('../Auckland-data/outlook/'+id+'.js',import.meta.url)
  const raw=gunzipSync(Buffer.from(readFileSync(page,'utf8').split('"')[3],'base64'))
  const original=outlook(raw,false)
  const result=outlook(raw,false,updates)
  assert.deepEqual(result.city,original.city,id+' buildings')
  const s=atlas.get(id)
  atlas.area(s.x+600,s.z+600,758)
  const expected=plants(s,atlas.world)
  const actual=amendedCanopy(view(raw),updates)
  assert.deepEqual(rows(actual),expected,id+' tree bake')
  assert.deepEqual(result.trees,forest(s.i,s.j,expected.length/14,actual),id+' worker')
  stats.checked+=expected.length/14
}
console.log(stats)
