// node scripts/auckland/survey-photos.mjs --check && node test/survey-corners.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {corners} from '../src/auckland/architecture-rings.js'
import {decodeEvidence,recordedWalls} from '../src/survey/evidence.js'

const {get}=district()
const packet=decodeEvidence(readFileSync(new URL('../survey-data/-2_-2.bin',import.meta.url)))
// Edges in the current ring, then observed window stations in centimetres.
// Keep two overlapping storeys separate, excluding doors and covered lights.
for(const [id,key,frames,faces] of [
  [3746487,'-7_-7',[33,34,35,36,37],[
    [7,[690,743],[1029,1159],[629,839]],
    [0,[91,299],[413,529],[92,298]],[2]]],
  [3746508,'-7_-6',[37,38,39,51,52],[
    [9,[36,139]],[8,[900,1029]],[0],[1,[72,218]],[3,[157,292]]]]
]){
  const s=get(key),r=s.b.find(q=>q[0]===id),ring=corners(r[1],s)
  const evidence=packet.get(key)(r),stamp=evidence.stamp
  const {photo,lines,glass}=recordedWalls({id,stamp,evidence})
  assert.deepEqual(photo,{sequence:3595337,date:'2020-05-17',frames})
  assert.equal(recordedWalls({id,stamp:stamp+1,evidence}),undefined)
  assert.equal(evidence.walls,faces.length)
  assert.equal(lines.length,faces.length)
  assert.equal(evidence.windows,glass.length)
  let count=0
  for(const [index,...spans] of faces){
    const [x,z]=ring[index],[u,v]=ring[(index+1)%ring.length]
    assert(lines.some(([a,b,c,d])=>Math.hypot(a-x,b-z,c-u,d-v)<.001))
    const w=Math.hypot(u-x,v-z)
    const at=n=>[x+(u-x)*n*.01/w,z+(v-z)*n*.01/w]
    for(const [l,r] of spans){
      assert(l>=0&&r>l&&r<=w*100)
      const visible=glass[count++],want=[...at(l),...at(r)]
      assert(visible.every((x,k)=>Math.abs(x-want[k])<.001))
    }
  }
  assert.equal(count,glass.length)
  console.log(id,lines.length,'walls',count,'window spans',frames.length,'frames')
}
