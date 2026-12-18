// Compare the two actual lighting grids against eager per-page decoding.
// No canvas, graphics device or ray dispatch required.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {Region} from '../src/auckland/world.js'
import {unpackSheet,keyOf} from '../src/auckland/archive.js'
import {lightGrid,LightSheets} from '../src/auckland/light-grid.js'
import {parameters} from '../src/auckland/sky-samples.js'

const {world,get}=district()
const region=tiles=>Object.assign(new Region(tiles),{motorways:world.motorways,bridges:world.bridges})
const before=region(new Map()),after=region(new LightSheets())
const packets=new Map()
for(let j=1;j<=3;j++)for(let i=-2;i<=0;i++){
  const id=keyOf(i,j),s=get(id)
  const raw=new Uint8Array(s.heights.buffer,s.heights.byteOffset-20).slice()
  const packet={task:'insert',raw,gradeData:s.gradeData,roofData:s.roofData}
  packets.set(id,packet)
  before.tiles.set(id,unpackSheet(raw,true,s.roofData,s.gradeData))
  after.tiles.insert(packet)
  assert.ok(after.tiles.has(id))
}
const count=()=>Array.from(after.tiles.values()).filter(s=>s.task!=='insert').length
assert.equal(count(),0)
let checked=0
function compare(quality,x,z){
  const options={...parameters[quality],quality}
  const {n,h,spacing,ratio}=options
  const step=spacing*ratio,snap=a=>step*Math.round(a/step)
  const centre={x:snap(x),z:snap(z),y:snap(before.terrain(x,z))}
  for(const wide of [false,true]){
    const a=new Uint32Array(n*n*h),b=new Uint32Array(n*n*h)
    const near=lightGrid(before,a,options,wide,centre)
    const actual=lightGrid(after,b,options,wide,centre)
    assert.deepEqual(actual,near)
    assert.ok(Buffer.from(a.buffer).equals(Buffer.from(b.buffer)),'Changed light grid at '+[x,z,quality,wide])
    checked+=a.length
  }
  return count()
}
const first=compare(2,-174.77,2992.41)
assert.ok(first>=2&&first<packets.size)
const second=compare(1,-1205,2405)
assert.ok(second>first)
compare(0,-616,2945)
const key='-1_2',sheet=after.tiles.get(key)
assert.equal(after.tiles.get(key),sheet)
after.tiles.delete(key)
assert.equal(after.tiles.get(key),undefined)
after.tiles.insert(packets.get(key))
assert.notEqual(after.tiles.get(key),sheet)
after.tiles.insert(packets.get(key))
const remaining=count()
after.tiles.delete(key)
assert.equal(count(),remaining)
console.log({packets:packets.size,decodedFirst:first,decodedSecond:second,matchingVoxels:checked})
