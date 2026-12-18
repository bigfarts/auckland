// Run against the unmodified AKL2 and AKV2 archives. An index into a
// retired vertex would leave a visible ghost after a detail transition.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Region,pathBounds,within} from '../src/auckland/world.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {applyReconciliation} from '../src/auckland/architecture-reconcile.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {accessPlans,accessRanges} from '../src/auckland/architecture-access-data.js'
import {surveyedEaves} from '../src/auckland/architecture-eaves.js'
import {outlook} from '../src/auckland/outlook-build.js'

function read(name){
  const url=new URL('../Auckland-data/'+name+'.js',import.meta.url)
  if(existsSync(url))return gunzipSync(Buffer.from(readFileSync(url,'utf8').split('"')[3],'base64'))
}
function sheet(key){
  return unpackSheet(read('sheets/'+key),false,read('roofs/'+key))
}

const ids=new Set()
let probes=0,spans=0,plans=0
for(const [key,entries] of Object.entries(accessPlans)){
  const [i,j]=key.split('_').map(Number)
  const raw=read('sheets/'+key)
  const {b:base,r:roads}=JSON.parse(raw.subarray(-raw.readUInt32LE(16)))
  const s=sheet(key),world=new Region(new Map([[key,s]]))
  for(const [id,stamp,path] of entries){
    assert(id>0&&!ids.has(id))
    ids.add(id)
    assert.equal(path,null)
    const original=base.find(q=>q[0]===id)
    assert.equal(structureStamp(original),stamp)
    assert.equal(original[5],0)
    assert([1,9].includes(original[6])&&!original.slice(9).some(Boolean))
    assert.equal(surveyedEaves(s,original),original,'Double registration '+id)
    assert(!s.b.some(q=>q[0]===id),'Old footprint in current sheet '+id)
    const revised=structuredClone(original)
    revised[1][0]++
    const lone=[revised]
    applyReconciliation(i,j,lone,true)
    assert.deepEqual(lone,[revised],'A newer plan was removed')
    // Check the physical lane width, including former houses that now
    // overlap only the outer strip of a paved parking court.
    const {a,b,c,d}=pathBounds(original[1],.1,0,0)
    let hit=false
    for(const [,kind,width,,flags,,,line] of roads){
      if(![8,9,21].includes(kind)||flags&6)continue
      const half=width*.005
      for(let t=2;t<line.length;t+=2){
        const x=line[t-2]*.05,z=line[t-1]*.05,u=line[t]*.05,v=line[t+1]*.05
        if(Math.min(x,u)>c+half||Math.min(z,v)>d+half||Math.max(x,u)<a-half||Math.max(z,v)<b-half)continue
        const len=Math.hypot(u-x,v-z)
        if(!len)continue
        for(let h=0;h<len;h+=.38)for(let w=-half+.12;w<half;w+=.38){
          const px=x+((u-x)*h-(v-z)*w)/len,pz=z+((v-z)*h+(u-x)*w)/len
          if(!within(original[1],px,pz,.1))continue
          assert(!world.blocked(px+s.x,pz+s.z,.16,q=>q.id===id))
          probes++
          hit=true
        }
      }
    }
    assert(hit,'Lane has moved away from '+id)
    plans++
  }
  if(key==='-5_-5')for(const id of [3791277,3791278])assert(s.b.some(q=>q[0]===id))
  if(key==='-4_-6')assert(s.b.some(q=>q[0]===3777703))
  const page=accessRanges[key]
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
assert.equal(plans,104)
assert.equal(spans,plans-1,'One small shed has no distant mesh')
for(const id of [3791275,3791276,3791310,3777702])assert(ids.has(id))
console.log({plans,probes,spans})
