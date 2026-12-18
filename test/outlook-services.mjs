// node test/outlook-services.mjs
// Compare the suppressed historical roof, current near footprint and
// final indexed skyline. Include pages shared with station overlays.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {applyOutbuilding} from '../src/auckland/architecture-service-use.js'
import {serviceOutlook} from '../src/auckland/architecture-service-far.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'

const pages=[
  '-14_12','-15_-4','-16_17','-1_-2','-1_0','-2_0','-2_32','-3_0','-3_6','-4_0',
  '-5_-7','-6_-8','-8_0','0_-1','0_-2','0_-4','11_13','12_1','14_22','1_-1',
  '1_-10','1_1','2_3','34_8','3_-3','6_12','6_8','7_3','8_11','9_1'
]
const raw=(dir,key)=>gunzipSync(Buffer.from(readFileSync(new URL(
  '../Auckland-data/'+dir+'/'+key+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
function tag(p,k,x=0,z=0,scale=1){
  const a=p.position,j=k*3
  return [Math.round((a[j]-x)*scale),Math.round(a[j+1]*scale),Math.round((a[j+2]-z)*scale),
    p.owner[k*2],p.owner[k*2+1],p.colour[k*4+3]].join()
}
const ids=new Set()
let checked=0
for(const key of pages){
  const [i,j]=key.split('_').map(Number)
  const v=raw('outlook',key),offset=16+14*v.readUInt32LE(8)
  const n=v.readUInt32LE(offset),len=v.readUInt32LE(offset+4),p=v.subarray(offset+8)
  const rows=serviceOutlook(i,j,p,n,len,null)
  assert(rows?.length,key+' has no historic service roofs')
  assert.equal(serviceOutlook(i,j,p,n,len+1,null),null)
  const src=raw('sheets',key),records=JSON.parse(src.subarray(-src.readUInt32LE(16))).b
  const city=outlook(v,false).city,used=new Uint8Array(n),appended=new Set()
  for(const k of city.index){
    if(k<n)used[k]=1
    else appended.add(tag(city,k))
  }
  for(const {first,end,r} of rows){
    const id=r[0],record=records.find(q=>q[0]===id)
    assert(!ids.has(id))
    ids.add(id)
    applyOutbuilding(record)
    assert.deepEqual(r.slice(2,5),record.slice(2,5))
    assert.equal(r[8],record[8])
    const ring=record[1],rev=[]
    for(let k=ring.length-2;k>=0;k-=2)rev.push(ring[k],ring[k+1])
    assert(r[1].join()===ring.join()||r[1].join()===rev.join(),id+' wrong perimeter')
    for(let k=first;k<end;k++)assert(!used[k],id+' retired vertex '+k)
    const changed=Buffer.from(p)
    changed[first]^=1
    assert(!serviceOutlook(i,j,changed,n,len,null)?.some(q=>q.first===first))
    const test=blocks([[i,j,[r]]])
    let peak=-Infinity
    for(const k of new Set(test.index)){
      assert(appended.has(tag(test,k,i*1200+600,j*1200+600,32)),id+' missing vertex '+k)
      peak=Math.max(peak,test.position[k*3+1])
      checked++
    }
    assert(Math.abs(peak-(r[2]+r[4])*.1)<.016,id+' incorrect ridge '+peak+' vs '+(r[2]+r[4])*.1)
  }
}
assert.equal(ids.size,35)
console.log({pages:pages.length,roofs:ids.size,checked})
