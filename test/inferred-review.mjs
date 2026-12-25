// node test/inferred-review.mjs
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {retireInference} from '../src/auckland/architecture-inferred-review.js'
import {retiredInferences,inferenceRanges} from '../src/auckland/architecture-inferred-data.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {Region,within,pathBounds} from '../src/auckland/world.js'

const read=(name,key)=>{
  const path=new URL('../Auckland-data/'+name+'/'+key+'.js',import.meta.url)
  if(existsSync(path))return gunzipSync(Buffer.from(readFileSync(path,'ascii').split('"')[3],'base64'))
}
let probes=0,vertices=0
for(const [key,[id]] of Object.entries(retiredInferences)){
  const [i,j]=key.split('_').map(Number)
  const source=read('sheets',key),survey=read('roofs',key)
  const rows=JSON.parse(source.subarray(-source.readUInt32LE(16))).b
  const r=rows.find(q=>q[0]===id)
  assert(r&&r.length===9&&id< -1e11)
  for(const data of [null,survey]){
    const sheet=unpackSheet(source,false,data)
    assert(!sheet.b.some(q=>q[0]===id))
    const region=new Region(new Map([[key,sheet]]))
    const {a,b,c,d}=pathBounds(r[1],.1)
    const start=probes
    for(let x=a+.234;x<c;x+=.68)for(let z=b+.513;z<d;z+=.68){
      if(!within(r[1],x,z,.1))continue
      assert(!region.blocked(sheet.x+x,sheet.z+z,0,q=>q.id===id))
      probes++
    }
    assert(probes>start)
    // Test both decoders against a changed record and a later address.
    const plan=structuredClone(r)
    if(data){
      const roof=JSON.parse(data)
      if(roof[id]||roof.plant?.[id]){
        plan.push('',[],[],roof[id])
        if(roof.plant?.[id])plan.push(roof.plant[id])
      }
    }
    for(const adjust of [
      q=>q[1][0]++,q=>q[2]++,q=>q[3]++,q=>q[4]++,q=>q[5]++,q=>q[6]++,
      q=>q[9]='New survey',q=>q[12]=[90,99,20,0,90,80],q=>q[13]=[0,22,21,12,35,17]
    ]){
      const q=structuredClone(plan)
      adjust(q)
      const obj={...sheet,b:[...sheet.b,q]}
      retireInference(i,j,obj,!!data)
      assert(obj.b.includes(q))
    }
    const obj={...sheet,b:[...sheet.b,plan],d:[...sheet.d,[a,b,'changed']]}
    retireInference(i,j,obj,!!data)
    assert(obj.b.includes(plan))
  }
  const packed=read('outlook',key)
  const [n,size,[first,count]]=inferenceRanges[key],end=first+count
  const offset=16+14*packed.readUInt32LE(8)
  const p=packed.subarray(offset+8)
  assert.equal(n,packed.readUInt32LE(offset))
  assert.equal(size,packed.readUInt32LE(offset+4))
  const range=()=>registeredBuildings(i,j,p,n,size)?.find(q=>q.first===first)
  assert.deepEqual(range(),{first,end,r:null})
  p[first]^=1
  assert(!range())
  p[first]^=1
  const other={first,end,r:[1]}
  assert(registeredBuildings(i,j,p,n,size,[other]).includes(other))
  const {city}=outlook(packed)
  assert(!city.index.some(k=>k>=first&&k<end))
  vertices+=count
}
console.log({removed:Object.keys(retiredInferences).length,probes,vertices})
