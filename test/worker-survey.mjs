// Compare the retained backing stores after the real worker registrations.
// The source on the main thread must remain reusable by a restarted worker.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {unpackSheet,workerSheet} from '../src/auckland/archive.js'

function stored(sheet){
  const buffers=new Set()
  for(const field of Object.values(sheet))if(ArrayBuffer.isView(field))buffers.add(field.buffer)
  return [...buffers].reduce((n,b)=>n+b.byteLength,0)
}

const {area,world}=district()
for(const [x,z,r] of [[-186.37,2992.6,1092],[-231.21,-54.9,842]]){
  area(x,z,r)
  let before=0,after=0
  for(const s of world.tiles.values()){
    const raw=new Uint8Array(s.heights.buffer,s.heights.byteOffset-20).slice()
    const roofData=s.roofData&&new Uint8Array(s.roofData)
    const gradeData=s.gradeData.slice()
    const packet={raw,roofData,gradeData}
    const header=new DataView(raw.buffer)
    const json=header.getUint32(16,true)
    const a=unpackSheet(raw,true,roofData,gradeData)
    const b=workerSheet(packet)
    assert.deepEqual(b,{...a,roofData:null})
    assert.equal(b.mesh,a.mesh)
    assert.equal(a.heights.buffer,raw.buffer)
    assert.equal(a.roofData,roofData)
    assert.equal(b.heights.buffer.byteLength,raw.length-json)
    for(const key of ['zone','cover','colour','plants'])assert.equal(b[key].buffer,b.heights.buffer)
    assert.equal(stored(a)-stored(b),json+(roofData?.byteLength||0))
    before+=stored(a)
    after+=stored(b)
  }
  assert.ok(before>after&&after>0)
  console.log({x,z,pages:world.tiles.size,before,after,bytesReleased:before-after})
}

// Offset views must not retain adjacent data. Also exercise a sheet
// without either optional survey and the same truncated-packet check.
const s=world.at(-230,-55)
const source=new Uint8Array(s.heights.buffer,s.heights.byteOffset-20)
const padded=new Uint8Array(source.byteLength+80)
padded.set(source,32)
const raw=padded.subarray(32,32+source.length)
const worker=workerSheet({raw})
assert.deepEqual(worker,unpackSheet(raw,true))
assert.equal(worker.plants.byteOffset+worker.plants.length,worker.heights.buffer.byteLength)
assert.throws(()=>workerSheet({raw:raw.subarray(0,-1)}),/Incomplete/)
