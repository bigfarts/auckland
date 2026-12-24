// node test/survey-order.mjs
// Compare the indexed searches with an exhaustive sweep of the same
// survey records. Ordering matters to deterministic building placement.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet} from '../src/auckland/archive.js'
import {Region} from '../src/auckland/world.js'

const world=new Region()
const sheets=['-1_-1','0_-1','-1_0','0_0','1_-1','-5_4','11_7','2_13','-2_3']
for(const key of sheets){
  const file=new URL('../Auckland-data/sheets/'+key+'.js',import.meta.url)
  const raw=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
  const s=unpackSheet(raw)
  world.tiles.set(key,s)
  // Materialise the normal survey records through the public iterators.
  for(const m of world.houses(s.x+600,s.z+600,600))assert(m.r)
  for(const t of world.trees(s.x+600,s.z+600,600))assert(t.h>=0)
}
const property=(x,z,r,overlap)=>world.houses(x,z,r,overlap)
const plants=(x,z,r)=>world.trees(x,z,r)
// The reference must include even buildings whose centres or far walls
// extend outside their survey sheet. Keep the normal row-major order.
const ordered=Array.from(world.tiles.values()).sort((a,b)=>a.z-b.z||a.x-b.x)

let queries=0,matches=0
function check(find,x,z,r,overlap=false,nested=false){
  const expected=[]
  for(const s of ordered){
    for(const m of find===plants?s.trees:s.houses){
      if(overlap?m.a>x+r||m.b>z+r||m.c<x-r||m.d<z-r:
        m.x<x-r||m.z<z-r||m.x>=x+r||m.z>=z+r)continue
      expected.push(m)
    }
  }
  let i=0
  for(const m of find(x,z,r,overlap)){
    if(nested&&i===0){
      const other=find(x,z,r,overlap)
      assert.equal(other.next().value,m)
      for(const q of find(x+47,z-61,r+19,overlap))if(q.x>x)break
    }
    assert(m===expected[i++],'Source order changed at '+[x,z,r,overlap,i])
  }
  assert.equal(i,expected.length)
  matches+=i
  queries++
}
for(const s of world.tiles.values()){
  // Positive and negative sheets, exact bin and sheet boundaries,
  // positions just beyond a boundary, collision and large-area queries.
  for(const offset of [0,-.00001,.00001,37.5,60,1199.99,1200,1200.001]){
    for(const r of [0,1,1.0001,30,60,82,279.99,280,600]){
      const x=s.x+offset,z=s.z+1200-offset
      check(property,x,z,r)
      check(property,x,z,r,true)
      check(plants,x,z,r)
    }
  }
  // Exercise the high bit and the first bit of consecutive mask words,
  // and a final incomplete word. The lower endpoint of a centre query
  // is inclusive, while its upper endpoint is exclusive.
  for(const find of [property,plants]){
    const list=find===plants?s.trees:s.houses
    for(const index of [0,30,31,32,63,64,127,128,list.length-1]){
      const m=list[index]
      if(!m)continue
      for(const r of [.03,3.64,30,41,112]){
        check(find,m.x-r,m.z,r)
        check(find,m.x,m.z+r,r,false,true)
        if(find===property){
          check(find,m.a-r,m.d,r,true)
          check(find,m.c+r,m.b,r,true,true)
        }
      }
    }
  }
}
console.log({sheets:sheets.length,queries,matches})
