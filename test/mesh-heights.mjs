// CPU-only smoke test of coordinate transforms, both panorama layers and
// near ownership. These deliberately stable controls do not estimate error.
// Points are sheet-local 1 m cells and raw Auckland 2024 heights in mm.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {measureSheet} from '../scripts/auckland/mesh-heights.mjs'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'

const ray=rays([[.5,.5],[1.5,.5],[3.5,2.5]],'levels')
ray.mesh([0,5,0, 3,8,0, 0,5,3],[0,1,2],0,0)
ray.mesh([0,6,0, 0,6,1, 1,6,0],[0,1,2],0,0)
assert.deepEqual([...ray.error()],[6,6.5,-Infinity])
const atlas=district()
const controls=[
  ["-11_0",3736484,1480590434,[[1113,851,29943],[1120,858,29860],[1124,864,29884],[1123,870,30094],[1132,876,29906],[1129,884,30290]]],
  ["-3_1",4038523,2254711050,[[368,915,22170],[362,918,23154],[354,920,21383],[362,921,24413],[356,923,22081],[363,924,22391]]],
  ["-1_-10",3821395,3311632978,[[453,625,33813],[455,627,34495],[457,629,34175],[459,631,33491],[454,634,34085],[456,636,34614]]],
  ["1_11",4083886,1872691412,[[890,595,19090],[907,614,18953],[921,620,18830],[878,630,15980],[911,635,19313],[920,640,19337]]],
  ["2_1",3960482,3366372756,[[195,353,86524],[191,361,86499],[204,367,86497],[204,373,86667],[213,378,86407],[221,383,86527]]],
  ["3_5",3967372,1636132200,[[1008,493,21181],[1017,494,21711],[1008,496,22277],[1014,497,22597],[1021,498,21896],[1011,500,21561]]],
  ["5_3",3965445,2040807738,[[763,244,34694],[763,245,34688],[761,246,34716],[765,246,34652],[762,247,34644],[761,248,34675]]]
]
let skyline=0,local=0,points=0
for(const [key,id,stamp,probes] of controls){
  const row={key,id,stamp,probes,interior:probes.length}
  const [sample]=measureSheet(atlas,[row])
  assert(!sample.crowd&&!sample.excluded.length)
  assert(sample.faces.every(n=>n>0))
  skyline+=sample.wide
  local+=probes.length-sample.wide
  points+=probes.length
  for(const level of [0,1,2]){
    let error=0
    for(const [k,hit] of sample.levels.entries()){
      assert(Number.isFinite(hit[level]))
      error+=Math.abs(hit[level]-probes[k][2])
    }
    assert(error/probes.length<350,id+' level '+level+' error '+error/probes.length)
  }
  if(key===controls[0][0])assert.throws(()=>measureSheet(atlas,[{...row,stamp:stamp+1}]),/Plan changed/)
}
assert(skyline&&local)
console.log({plans:controls.length,points,skyline,local})
