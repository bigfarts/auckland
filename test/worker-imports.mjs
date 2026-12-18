// node test/worker-imports.mjs
// These workers use coordinates and random seeds from world-math,
// but never unpack the full district archive. Check their real native
// imports before loading Region, without relying on a bundler's output.
import assert from 'node:assert/strict'
import * as math from '../src/auckland/world-math.js'

globalThis.self={}
for(const name of ['distance','quay']){
  await import('../src/auckland/'+name+'-worker.js')
  assert.equal(typeof self.onmessage,'function')
  assert.equal(globalThis.loadAuckland,undefined,name+' loaded the district archive')
  delete self.onmessage
}
delete globalThis.self
const index=await import('../src/auckland/streetscape-track-index.js')
const grade=await import('../src/auckland/streetscape-track-grade.js')
for(const [key,value] of Object.entries(index))assert.equal(grade[key],value,key)
const yard={i:2,j:-1,x:2400,z:-1200}
const {sections}=index.trackIndex(yard)
assert(sections.some(e=>e.id===87471623))
assert.deepEqual(index.trackSections(yard),sections)
const world=await import('../src/auckland/world.js')
assert.equal(typeof globalThis.loadAuckland,'function')
for(const [key,value] of Object.entries(math))assert.equal(world[key],value,key)
console.log('Lightweight worker imports and shared world helpers passed')
