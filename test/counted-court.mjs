// node test/counted-court.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {verifyRanges,walkingProbe} from './open-paving-probes.mjs'
import {unpackSheet} from '../src/auckland/archive.js'
import {formerSites,installPassages,passageOutlook} from '../src/auckland/architecture-renewed.js'
import {within,pathBounds} from '../src/auckland/world.js'
import {frontage} from '../src/auckland/architecture-front.js'

const key='2_-6',old=[3902377,3902379],way=816877008
const read=name=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+name+'/'+key+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const raw=read('sheets'),original=JSON.parse(raw.subarray(-raw.readUInt32LE(16)))
const {area,get,world}=district(),s=get(key)
const overview=unpackSheet(raw)
const changed=formerSites(2,-6).filter(q=>old.includes(q[0]))
assert.equal(changed.length,2)
for(const id of old){
  const r=original.b.find(row=>row[0]===id)
  assert(!original.d.some(([x,z])=>within(r[1],x,z,.1)))
  for(const page of [s,overview])assert(!page.b.some(q=>q[0]===id))
}
for(const f of [
  a=>a.b.find(r=>r[0]===old[0])[4]++,
  a=>a.b.find(r=>r[0]===old[1]).push('New survey'),
  a=>a.b.find(r=>r[0]===-816877009)[1][0]++,
  a=>a.b.find(r=>r[0]===-714977551)[1][2]++,
  a=>a.r.find(r=>r[0]===way)[7][2]++,
  a=>a.d.push([194,670,'10B','Purchas Road','Hauraki'])
]){
  const inputs=structuredClone(original)
  f(inputs)
  installPassages(2,-6,inputs)
  assert(old.every(id=>inputs.b.some(r=>r[0]===id)))
}

const packed=read('outlook'),k=16+packed.readUInt32LE(8)*14
const n=packed.readUInt32LE(k),size=packed.readUInt32LE(k+4)
const p=packed.subarray(k+8,k+8+n*16+size)
verifyRanges(packed,key,2,-6,[n,size,...changed.map(q=>q.slice(2,5))],2)
for(const [,,first,count] of changed){
  const prior=[{first,end:first+count,r:null}]
  assert.equal(passageOutlook(2,-6,p,n,size,prior),prior)
  p[first]^=1
  assert(!passageOutlook(2,-6,p,n,size))
  p[first]^=1
}

const road=s.r.find(r=>r[0]===way)
assert.equal(road[6],'Tuaone Court')
const walk=walkingProbe(world,area)
walk.fullRoute(s,road)
assert(walk.stats().metres>45&&walk.stats().maxStep<.04)
for(const id of [-714977551,-816877009]){
  const r=s.b.find(v=>v[0]===id)
  const m={s,r,id,...pathBounds(r[1],.1,s.x,s.z)}
  const f=frontage({region:world},m),d=f.door
  assert(d&&!f.garage)
  assert.equal(f.street,id===-714977551?'Tuaone Court':'Purchas Road')
  for(let t=.58;t<4;t+=.13)
    assert(!world.blocked(d.x+d.nx*t,d.z+d.nz*t,.43))
}
console.log(walk.stats())
