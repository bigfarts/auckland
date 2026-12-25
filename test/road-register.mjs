// node test/road-register.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {raw} from './terrace-rays.mjs'
import {unpackSheet,readIndex} from '../src/auckland/archive.js'
import {registerRoadNames,registerGuideNames,forEachStreet} from '../src/auckland/streetscape-road-register.js'
import {cartography,nearestStreet} from '../src/auckland/cartography.js'
import {directory} from '../src/survey/search.js'

// Exercise the normal guide and directory decoders using local packets.
globalThis.document={
  baseURI:new URL('../',import.meta.url).href,
  createElement:()=>({dataset:{},remove(){}}),
  head:{appendChild(el){
    const name=el.dataset.aucklandData
    const data=readFileSync(new URL(el.src),'utf8').split('"')[3]
    document.currentScript=el
    globalThis.loadAuckland(name.split('/').at(-1),data)
    document.currentScript=null
  }}
}
const guide=await readIndex('guide'),names=await readIndex('names')
const map=cartography(guide),search=directory(names)
const verified=[
  [5489462,['2_2','2_3'],'Tawera Avenue','Tawera Road',316,13529,15769],
  [475162969,['11_11'],'Broadhurst Drive','Broadhurst Road',21285,1752,16245],
  [844173537,['9_26'],'Wesleyan Road','Wesleyan Street',40291,15145,16440]
]
const directoryIDs=new Set()
forEachStreet(names,(entry,id)=>directoryIDs.add(id))
assert.equal(directoryIDs.size,names.streets.length-verified.length)
for(const [id,keys,from,to,slot,address,alias] of verified){
  for(const key of keys){
    const data=raw('sheets',key)
    const records=JSON.parse(data.subarray(-data.readUInt32LE(16)))
    const original=records.r.find(q=>q[0]===id)
    assert.equal(original[6],from)
    assert.equal(unpackSheet(data,false).r.find(q=>q[0]===id)[6],to)
    const stale=f=>{
      const row=structuredClone(original),q={r:[row],d:records.d.slice()}
      f(q,row)
      const label=row[6]
      registerRoadNames(q,key)
      assert.equal(row[6],label)
    }
    stale((q,r)=>r[7][0]++)
    stale((q,r)=>r[6]='new name')
    stale((q,r)=>q.r.push(r.slice()))
    stale(q=>q.d.push([0,0,'',from]))
    stale(q=>q.d=[])
  }
  const [k,p,code]=guide.roads[slot]
  assert.equal(guide.roadNames[code],to)
  const x=(p[0]+p[2])/2,z=(p[1]+p[3])/2
  assert.equal(nearestStreet(map,x,z,2).name,to)
  const original=guide.roadNames.indexOf(from)
  const altered={roads:[],roadNames:guide.roadNames}
  altered.roads[slot]=[k,p.slice(),original,0]
  altered.roads[slot][1][0]++
  registerGuideNames(altered)
  assert.equal(altered.roads[slot][2],original)
  assert(!directoryIDs.has(alias)&&directoryIDs.has(address))
  assert.equal(names.streets[alias][4],0)
  const newer={streets:names.streets.slice()}
  newer.streets[alias]=[from,'',x,z,1]
  const entries=new Set()
  forEachStreet(newer,(row,j)=>entries.add(j))
  assert(entries.has(alias))
  assert(!(await search(from,{x,z})).some(q=>q.name===from))
  const hits=await search(to,{x,z})
  assert(hits.some(q=>q.streetId===address&&q.name===to))
  const number=(await readIndex('numbers/'+address%128))[address][0]
  const result=await search(number+' '+to,{x,z})
  assert(result.some(q=>q.streetId===address&&q.road===to))
}
console.log('Road registrations',verified.length,'retained directory entries',directoryIDs.size)
