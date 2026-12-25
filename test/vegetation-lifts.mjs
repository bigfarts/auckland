// node test/vegetation-lifts.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {treesIn} from '../src/auckland/forest.js'
import {constructionPeaks,falsePeak} from '../src/auckland/vegetation-returns.js'
import {forest} from '../src/auckland/outlook-build.js'

const {world,area}=district()
const pages=new Map()
function inspect([cellX,cellZ,code,dx=0,dz=0],present){
  const x=cellX+.5,z=cellZ+.5
  area(x,z,220)
  const t=[...world.trees(x,z,.2)].find(t=>Math.round(t.h*5)===code)
  assert.ok(t,'Updated raw return '+x+','+z)
  assert.equal(falsePeak(t),!present)
  for(const flag of ['tagged','reference','inferred'])assert.ok(!falsePeak({...t,[flag]:true}))
  assert.ok(!falsePeak({...t,h:t.h+.2}))
  const b=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,0,1)
  treesIn(b)
  assert.equal(b.crowns.some(c=>c.key===t.key),present,'Walking crown '+t.key)
  const i=Math.floor(x/1200),j=Math.floor(z/1200),key=i+'_'+j
  if(!pages.has(key)){
    const path=new URL('../Auckland-data/outlook/'+key+'.js',import.meta.url)
    const raw=gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
    const view=new DataView(raw.buffer,raw.byteOffset,raw.byteLength)
    const count=view.getUint32(8,true)
    pages.set(key,{view,count,packet:forest(i,j,count,view)})
  }
  const {view,count,packet}=pages.get(key)
  const u=x+dx*.01,v=z+dz*.01,h=Math.round(code*.8)*.25
  const match=(a,b,c)=>Math.hypot(a-u,b-v)<.015&&c===h
  let before=0,after=0
  for(let o=16;o<16+count*14;o+=14){
    if(match(view.getUint16(o,true)*.02-24+i*1200,view.getUint16(o+2,true)*.02-24+j*1200,
      view.getUint8(o+6)*.25))before++
  }
  const {stem,spread,kind}=packet
  assert.equal(stem.length,spread.length)
  assert.equal(stem.length,kind.length)
  for(let k=0;k<stem.length;k+=4)if(match(stem[k],stem[k+2],stem[k+3]))after++
  assert.equal(before,1,'Check AKV2 address '+t.key)
  assert.equal(after,present?1:0,'Regional crown '+t.key)
}

// The first three heights decode to 19.75 m in the distant tree buffer.
for(const row of [[-917,-18583,99],[-922,-18662,99],[-850,-18667,99],[-888,-18676,20],[-2884,152,81],[-2920,191,11]])inspect(row,false)

// Lloyd Elsmore. A real broad crown reaches a third bank.
for(const row of [[13333,5838,77,60,-60],[13351,5866,77]])inspect(row,false)
inspect([13298,5901,77],true)

// Retain the actual shrub by the south-east boundary.
inspect([-773,-18573,22],true)

assert.equal(constructionPeaks.length,24)
for(const row of constructionPeaks)inspect(row,false)
// Two mature conifers and the lower tree by the construction site.
for(const row of [[3140,4613,166],[3190,4590,211],[-1136,-1295,78,-8,-86]])inspect(row,true)
console.log('24 construction and 8 sports returns excluded, 5 retained crowns checked at both viewing ranges')
