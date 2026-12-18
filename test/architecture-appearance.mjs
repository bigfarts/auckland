import assert from 'node:assert/strict'
import {appearanceFor,coverFor} from '../src/auckland/architecture-appearance.js'
import {mixed,paints,ribs} from '../src/auckland/architecture-appearance-data.js'

const fids=new Set([...Object.keys(paints),...Object.keys(mixed)].map(Number))
let scales=0,materials=0
function check(q){
  for(const c of [q.roof,q.wall])if(c!==undefined)assert.ok(Number.isInteger(c)&&c>=0&&c<=0xffffff)
  if(q.finish)assert.ok(['brick','stone','concrete','metal','glass','wood','block','plaster'].includes(q.finish))
  if(q.cover){
    assert.ok(['iron','tile'].includes(q.cover))
    materials++
  }
  if(q.spacing!==undefined){
    assert.ok(q.cover&&q.roof!==undefined)
    const [min,max]=q.cover==='iron'?[.176,.243]:[.26,.41]
    assert.ok(q.spacing>=min&&q.spacing<=max)
    scales++
  }
}

for(const fid of fids){
  const q=appearanceFor(fid)
  assert.ok(q&&Object.keys(q).length)
  check(q)
  if(q.pitch){
    assert.ok(q.pitch>0&&q.pitch<1&&!q.cover&&!q.spacing)
    assert.strictEqual(appearanceFor(fid,q.pitch-.001),q.flat)
    assert.strictEqual(appearanceFor(fid,q.pitch+.001),q.steep)
    assert.strictEqual(appearanceFor(fid,NaN),q)
    check(q.flat)
    check(q.steep)
  }else{
    assert.strictEqual(appearanceFor(fid,.2),q)
  }
}
assert.ok(fids.size>300&&materials>20&&scales>=10)

// Native texture windows registered to the measured roof planes.
const low=appearanceFor(3926865,.08),high=appearanceFor(3926865,.42)
assert.deepEqual([low.cover,low.spacing,high.cover,high.spacing],['iron',.202,'tile',.329])
assert.notEqual(low.roof,high.roof)
assert.equal(coverFor(3926865,0,0,0,.42),'tile')
assert.equal(coverFor(3926865,0,0,0,.08),'iron')
assert.equal(coverFor(3926865,0,0,0),undefined)
assert.equal(appearanceFor(3926810,.38).spacing,.207)
assert.equal(appearanceFor(3926812,.04).spacing,.202)
for(const [key,axis] of Object.entries(ribs)){
  const fid=Number(key),q=appearanceFor(fid,0)
  assert.equal(q.cover,'iron')
  assert.equal(q.across,axis)
  assert.ok(Math.abs(axis)<=Math.PI*.5)
  for(const slope of [undefined,-1,NaN,.07,.31])assert.equal(appearanceFor(fid,slope).across,undefined)
}
assert.equal(appearanceFor(3926810,.03).across,-.8987)
assert.equal(appearanceFor(3926812,.05).across,.6633)
assert.equal(appearanceFor(3926865,.06).across,.6607)
assert.equal(appearanceFor(3824518).spacing,.316)
assert.equal(appearanceFor(-162266927268).spacing,.189)

// Absence of direct evidence must not be converted to a new finish,
// pitch class or whole-building colour. OSM tags provide no spacing.
assert.equal(appearanceFor(3972829).cover,'iron')
assert.equal(appearanceFor(3972829).spacing,undefined)
assert.deepEqual(appearanceFor(3672654),{finish:'brick'})
assert.equal(appearanceFor(4007400).wall,0xe8ded1)
assert.equal(appearanceFor(3734270)?.cover,undefined)
for(const id of [undefined,NaN,0,-1,Infinity,'constructor'])assert.equal(appearanceFor(id),undefined)
console.log('Appearance survey passed',fids.size,'buildings,',materials,'materials,',scales,'measured repeats')
