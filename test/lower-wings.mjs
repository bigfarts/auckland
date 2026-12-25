import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {measureSheet} from '../scripts/auckland/mesh-heights.mjs'
import {unpackSheet} from '../src/auckland/archive.js'
import {surveyBuildings} from '../src/auckland/architecture-registration.js'
import {lowerWings,wingCover} from '../src/auckland/architecture-lower-wings.js'

const data=name=>gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const sky=JSON.parse(data('skyline')).skyline
const atlas=district()
function check(key,id,stamp,anchor,probes){
  const [i,j]=key.split('_').map(Number)
  const page=sky.find(([a,b])=>a===i&&b===j)[2]
  const source=page.find(q=>q[0]===id)
  const companion=page.find(q=>q[0]===anchor)
  assert(source&&companion)
  const pair=[source,companion]
  const [far,other]=surveyBuildings(i,j,structuredClone(pair))
  assert.deepEqual(other,companion)
  const close=atlas.get(key).b.find(q=>q[0]===id)
  const map=unpackSheet(data('sheets/'+key),false).b.find(q=>q[0]===id)
  assert.deepEqual(close,map)
  const expected=close.slice()
  expected[5]=source[5]
  assert.deepEqual(far,expected)
  assert.notEqual(far[3],source[3])
  for(const k of [0,1,2,5,6,9,11])assert.deepEqual(far[k],source[k])
  for(const change of [
    rows=>rows.pop(),
    rows=>rows[1][1][0]++,
    rows=>rows[0][7]++,
    rows=>rows[0][1][1]--,
    rows=>rows[0][12]=[1]
  ]){
    const rows=structuredClone(pair)
    change(rows)
    const before=structuredClone(rows)
    lowerWings(i,j,rows,true)
    assert.deepEqual(rows,before)
  }
  const [sample]=measureSheet(atlas,[{key,id,stamp,probes,interior:probes.length}])
  assert(!sample.crowd&&!sample.excluded.length)
  assert.equal(sample.wide,probes.length)
  assert(sample.faces.every(n=>n>0))
  for(const [k,hits] of sample.levels.entries()){
    assert(hits.every(Number.isFinite))
    const [,,target]=probes[k]
    for(const h of hits)assert(Math.abs(h-target)<100,`${id} #${k} expected ${target}, got ${h}`)
    assert(Math.max(...hits)-Math.min(...hits)<=2)
  }
  return close
}

// NZVD2016 millimetres at 1 m cell centres. The street-end control is
// the median of class 6 returns at the ledge, the rest are DSM samples.
const hotel=check('1_-2',3972874,2831129059,3972876,[
  [475,1172,13124],[474,1173,19028],[477,1177,19473],[477,1178,19511],
  [472,1181,19121],[475,1187,16858],[470,1193,19361],[470,1194,19401],[467,1199,19265]
])
assert(wingCover(structuredClone(hotel)))
assert(!wingCover({...hotel,10:[]}))
assert.deepEqual(hotel[10].map(q=>q[0]),[134,153,153])
const {world}=atlas
assert(world.blocked(1674,-1221))
const sidewalk=world.roadAt(1678,-1231,6,r=>r.id===964436793)
assert(sidewalk?.road.k===12)
assert(!world.blocked(sidewalk.x,sidewalk.z))
assert(!world.blocked(1686.56,-1253.68))
console.log('Lower wing, source guards, footway and three mesh distances passed')
