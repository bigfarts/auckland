// Run against the unmodified AKL2 and AKV2 archives. An index into a
// retired vertex would leave a visible ghost after a detail transition.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Region,pathBounds,within} from '../src/auckland/world.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {applyReconciliation} from '../src/auckland/architecture-reconcile.js'
import {registeredBuildings,surveyBuildings} from '../src/auckland/architecture-registration.js'
import {retiredPlans,retiredRanges} from '../src/auckland/architecture-overlap-data.js'
import {outlook} from '../src/auckland/outlook-build.js'

function read(name){
  const url=new URL('../Auckland-data/'+name+'.js',import.meta.url)
  if(existsSync(url))return gunzipSync(Buffer.from(readFileSync(url,'utf8').split('"')[3],'base64'))
}
function sheet(key){
  return unpackSheet(read('sheets/'+key),false,read('roofs/'+key))
}

const ids=new Set(),extended={row:0,edge:0,court:0}
let renewedPoints=0
let sites=0,pairs=0,crossings=0,interior=0,tested=0,spans=0,high=0
for(const [key,entries] of Object.entries(retiredPlans)){
  const [i,j]=key.split('_').map(Number)
  const raw=read('sheets/'+key)
  const base=JSON.parse(raw.subarray(-raw.readUInt32LE(16))).b
  const s=sheet(key)
  const sheets=new Map([[key,s]])
  for(const [id,stamp,path,host,target,at,reason] of entries){
    assert(!ids.has(id))
    ids.add(id)
    assert.equal(path,null)
    const original=base.find(q=>q[0]===id)
    assert.equal(structureStamp(original),stamp)
    assert(!s.b.some(q=>q[0]===id),'Still present in street sheet '+id)
    const revised=structuredClone(original)
    revised[1][0]++
    const lone=[revised]
    applyReconciliation(i,j,lone,true)
    assert.deepEqual(lone,[revised],'A later survey was retired')
    if(!host){
      assert(id<0&&id> -1e11)
      sites++
      continue
    }
    assert(id>0&&host<0)
    if(!sheets.has(at))sheets.set(at,sheet(at))
    const owner=sheets.get(at).b.find(q=>q[0]===host)
    assert(owner&&structureStamp(owner)===target,'Replacement changed or absent '+id)
    if(at===key){
      const changed=structuredClone(owner)
      changed[1][0]++
      const untouched=[structuredClone(original),changed]
      applyReconciliation(i,j,untouched)
      assert(untouched.some(r=>r[0]===id),'Changed host removed a neighbour')
      const missing=[structuredClone(original)]
      applyReconciliation(i,j,missing)
      assert.equal(missing.length,1)
    }else crossings++
    // Confirm occupancy in the rebuilt spatial index, including hosts
    // on the other side of a page edge.
    const world=new Region(sheets)
    const box=pathBounds(original[1],.1,s.x,s.z)
    let total=0,shared=0
    for(let z=box.b+.233;z<box.d;z+=.63)for(let x=box.a+.299;x<box.c;x+=.63){
      if(!within(original[1],x-s.x,z-s.z,.1))continue
      assert(!world.blocked(x,z,0,h=>h.id===id))
      if(world.blocked(x,z,0,h=>h.id===host))shared++
      total++
    }
    if(reason){
      // Only the inner part is supposed to be occupied in a projected
      // outline. The outer part has a matching roof profile (row), a
      // small eave overrun (edge), or an open court in both surveys.
      assert.equal(at,key)
      assert([1,2,9].includes(original[6])&&!original.slice(9).some(Boolean))
      assert(Object.hasOwn(extended,reason))
      const minimum={row:.31,edge:.64,court:.34}[reason]
      assert(total>=14&&shared>=minimum*total,'Replacement projection changed '+id)
      extended[reason]++
      renewedPoints+=total
      continue
    }
    assert(total>=6&&shared>=.94*total,'Uncovered interior '+id+' '+shared+'/'+total)
    pairs++
    interior+=shared
    tested+=total
  }
  const page=retiredRanges[key]
  if(!page)continue
  const rawCity=read('outlook/'+key)
  const begin=16+14*rawCity.readUInt32LE(8)
  const n=rawCity.readUInt32LE(begin),size=rawCity.readUInt32LE(begin+4)
  assert.deepEqual(page.slice(0,2),[n,size])
  const p=rawCity.subarray(begin+8,begin+8+n*16+size)
  const active=registeredBuildings(i,j,p,n,size)
  const wrong=registeredBuildings(i,j,p,n,size+1)
  const {city}=outlook(rawCity,false),used=new Uint8Array(n)
  for(const k of city.index){
    assert(k<city.position.length/3)
    if(k<n)used[k]=1
  }
  for(const [first,count] of page.slice(2)){
    assert(!used.subarray(first,first+count).includes(1),'Old skyline visible '+key)
    const matches=active.filter(q=>q.first===first)
    assert.deepEqual(matches,[{first,end:first+count,r:null}])
    assert(!wrong?.some(q=>q.first===first))
    p[first]^=1
    assert(!registeredBuildings(i,j,p,n,size)?.some(q=>q.first===first))
    p[first]^=1
    spans++
  }
}
for(const [i,j,towers] of JSON.parse(read('skyline')).skyline){
  for(const row of towers)if(ids.has(row[0]))high++
  for(const r of surveyBuildings(i,j,towers))assert(!ids.has(r[0]))
}
assert(sites>=3&&pairs>50&&crossings>=2&&high>=2&&spans>50)
assert.equal(pairs,65)
assert.equal(extended.row+extended.edge+extended.court,28)
assert(ids.has(3791274)&&!ids.has(3791277))
console.log({sites,pairs,crossings,interior,tested,spans,high,extended,renewedPoints})
