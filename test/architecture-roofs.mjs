// node test/architecture-roofs.mjs
// Validate the medium-distance fittings against the source plans and the
// packed roof surfaces. Exercise both orders in which a travelling camera
// can receive its local survey and its skyline shell.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {pathBounds} from '../src/auckland/world.js'
import {Outlook} from '../src/auckland/outlook.js'
import {envelopeMesh} from '../src/auckland/outlook-town.js'
import {packedArrays} from '../src/auckland/architecture-solar.js'
import {roofFixtures} from '../src/auckland/outlook-roof-fixtures.js'

const atlas=district()
const sites=['0_-1','-1_-1','-2_-1','-2_1','4_3','11_4','6_5','-1_6','1_-1','2_12','9_7','-9_1','3_3']
// Wellington Street, looking east. The final roof level is measured
// against the packed triangle, so only allow one quantisation interval.
const expected=new Map([
  [3918949,23.31],[3919109,29.64],[3919108,28.33],[3919111,28.43],[3919114,23.92]
])
const key=(i,j,x,z)=>[i,j,x,z].join(',')
const stats={pages:0,objects:0,arrays:0,bytes:0}
let reply
globalThis.self={postMessage(data,transfer){
  if(data.error)throw Error(data.error)
  assert.equal(transfer.length,new Set(transfer).size)
  reply=data
}}
await import('../src/auckland/outlook-worker.js')
for(const id of sites){
  const s=atlas.get(id)
  const b=s.b.filter(r=>r[13]?.length)
  const roofs={x:s.x,z:s.z,b,solar:packedArrays(s)}
  const source=new Map()
  for(const r of b){
    const {x,z}=pathBounds(r[1],.1,s.x,s.z)
    const plant=r[13]
    for(let k=1;k+4<plant.length;k+=5)
      source.set(key(Math.floor(x/60),Math.floor(z/60),plant[k],plant[k+1]),r[0])
  }
  const file=new URL('../Auckland-data/outlook/'+id+'.js',import.meta.url)
  const raw=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
  self.onmessage({data:{id,roofs,raw}})
  const {city,fixtures}=reply
  const {position:p,owner,colour,index}=fixtures
  let a=0
  for(let n=0;n<index.length;){
    if(index[n+2]===a+2){
      // A rigid PV row occupies a single quad beside the surveyed flues.
      const x=s.x+600+(p[a*3]+p[a*3+6])/64
      const z=s.z+600+(p[a*3+2]+p[a*3+8])/64
      assert(roofs.solar.some(({i,j,panel})=>owner[a*2]===i&&owner[a*2+1]===j&&
        Math.hypot(x-panel.x,z-panel.z)<.024))
      assert.deepEqual([...index.subarray(n,n+6)],[a,a+1,a+2,a,a+2,a+3])
      n+=6
      a+=4
      stats.arrays++
      continue
    }
    const round=index[n+2]===a+7
    const size=round?18:12,count=round?84:30,opposite=round?9:6
    const x=Math.round(6000+(p[a*3]+p[a*3+opposite])*10/64)
    const z=Math.round(6000+(p[a*3+2]+p[a*3+opposite+2])*10/64)
    const i=owner[a*2],j=owner[a*2+1]
    const id=source.get(key(i,j,x,z))
    assert(id!==undefined,'Unknown survey or wrong replacement block')
    for(let k=a;k<a+size;k++){
      assert.equal(owner[k*2],i)
      assert.equal(owner[k*2+1],j)
      assert.equal(colour[k*4+3],18)
    }
    for(let k=n;k<n+count;k++)assert(index[k]>=a&&index[k]<a+size)
    assert(p[a*3+(round?37:13)]>p[a*3+1])
    if(expected.has(id)){
      assert(Math.abs(p[a*3+13]/32-expected.get(id))<.032,'Unsupported stack '+id)
      expected.delete(id)
    }
    n+=count
    a+=size
    stats.objects++
  }
  assert.equal(a*3,p.length)
  stats.pages++
  stats.bytes+=Object.values(fixtures).reduce((n,a)=>n+a.byteLength,0)

  // A loaded town can be refined once after the survey arrives. No
  // geometry from a missing or stale sheet may be mounted upon it.
  const town=envelopeMesh({city,i:s.i,j:s.j},{})
  const tile={town,i:s.i,j:s.j,nodes:[town],shadows:[],active:true}
  const ol=Object.assign(Object.create(Outlook.prototype),{
    tiles:new Map([[id,tile]]),pending:new Set(),horizon:{},root:{add(){}},
    sun:{caster:m=>m},worker:{postMessage(data){self.onmessage({data})}}
  })
  ol.lateRoofs(id,s)
  assert.equal(reply.id,'fixtures/'+id)
  assert.deepEqual(reply.fixtures,fixtures)
  ol.fitRoof(id,reply.fixtures)
  ol.fitRoof(id,reply.fixtures)
  assert.equal(tile.nodes.length,2)
  assert.equal(tile.fixtures.material,town.material)
  assert.equal(tile.shadows.length,1)
  assert(ol.horizon.change)
  assert.equal(roofFixtures(roofs,null),null)
  assert.equal(roofFixtures(roofs,{...city,index:new Uint16Array()}),null)
  assert.equal(roofFixtures(roofs,{...city,colour:new Uint8Array(city.colour.length)}),null)
  for(const mesh of tile.nodes)mesh.geometry.dispose()
}
assert.equal(expected.size,0,'Missing Wellington Street chimneys')
assert(stats.objects>3000&&stats.arrays>0)
console.log(stats)
