// node test/architecture-returns.mjs [--all]
// Compare public wall openings, actual cut planes and the old packed
// shells. Older AKV2 rings can be detected by metre UVs. Pages regenerated
// with the supplemental data already carry direction-encoded survey UVs.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet} from '../src/auckland/archive.js'
import {profiles} from '../src/auckland/architecture-returns-data.js'
import {addReturns,returns} from '../src/auckland/architecture-returns.js'
import {oldEnvelopes} from '../src/auckland/architecture-recovery-far.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {recoverRoof} from '../src/auckland/architecture-recovery.js'
import {corners,edges,openingHeight,houseWall,eaveDrop,roof} from '../src/auckland/roofs.js'
import {outlook} from '../src/auckland/outlook-build.js'

const read=(key,kind)=>{
  const path='Auckland-data/'+kind+'/'+key+'.js'
  return gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
}
const all=process.argv.includes('--all')
const pages=Object.keys(profiles)
// Always exercise retired rows and sheets with regenerated skyline geometry.
const controls=['-4_-11','8_3','9_1','2_5','5_-1','14_23']
const keys=all?pages:pages.filter((k,j)=>controls.includes(k)||j%Math.max(1,Math.floor(pages.length/17))===0)
const t=performance.now()
let checked=0,vertices=0,replaced=0,modern=0,triangles=0
// The obsolete plans still have measured return roofs in the archive.
// Check both meshes, including the signed removal of their old AKV2 spans.
const retired=new Map([[3788158,3707521292],[3927464,2692752509],[3932815,1944571975]])
const seen=new Set(),missing=[]
const cross=(a,b,c)=>(b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2])
for(const key of keys){
  const [i,j]=key.split('_').map(Number)
  const entries=returns(i,j)
  const sheet=read(key,'sheets')
  const s=unpackSheet(sheet,true,read(key,'roofs'))
  const current=new Map(s.b.map(r=>[r[0],r]))
  const packed=read(key,'outlook')
  const start=16+14*packed.readUInt32LE(8)
  const n=packed.readUInt32LE(start)
  const p=packed.subarray(start+8)
  const prior=oldEnvelopes(i,j,p,n)||[]
  const replacements=new Map(prior.map(q=>[q.r[0],q]))
  const city=outlook(packed).city
  assert(city.index.length%3===0)
  const used=new Uint8Array(city.position.length/3)
  for(const v of city.index){
    if(v>=used.length)assert.fail('Out-of-range index at '+key)
    used[v]=1
  }
  // A page freshly baked from measured data has no old ring. Locate
  // the corresponding new wall by its packed first corner and floor.
  let anchors
  function fresh(q){
    if(!anchors){
      anchors=new Set()
      const u=(k,a)=>(p[n*a+k]|p[n*(a+1)+k]<<8)<<16>>16
      const code=k=>p[11*n+k]
      for(let k=1;k<n;k++)if(code(k-1)===147&&code(k)!==147){
        const x=Math.round(6000+u(k,0)*.3125)
        const z=Math.round(6000+u(k,4)*.3125)
        const y=Math.round((u(k,2)/32+6.86)*10)
        anchors.add((x*32768+z)+'/'+y)
      }
    }
    return anchors.has(q.key+'/'+q.base)
  }
  for(const q of entries){
    const id=q.id
    assert(!seen.has(id))
    seen.add(id)
    let raw=current.get(id)
    if(retired.has(id)){
      assert(!raw,'Retired house reappeared '+id)
      raw=JSON.parse(sheet.subarray(-sheet.readUInt32LE(16))).b.find(r=>r[0]===id)
      assert.equal(structureStamp(raw),retired.get(id))
      addReturns(i,j,[raw])
      const {first,end}=replacements.get(id)
      const active=registeredBuildings(i,j,p,n,packed.readUInt32LE(start+4),prior)
      assert.deepEqual(active.filter(q=>q.first===first),[{first,end,r:null}])
    }
    assert(raw&&raw[14]&&!raw[12]?.length,'Missing worker record '+id)
    assert.deepEqual(raw[14],q.plan)
    const r=recoverRoof(raw)
    assert(r!==raw&&r[12].length>=6&&r[3]>=21&&r[4]>r[3],'Invalid pitched volume '+id+' '+key)
    const previous=replacements.get(id)
    if(previous){
      replaced++
      assert(!used.subarray(previous.first,previous.end).includes(1),'Duplicate roof '+id)
      const other=recoverRoof(previous.r)
      assert.deepEqual(other[12],r[12])
      assert(other[3]===r[3]&&other[4]===r[4]&&other[7]===r[7],'Changed wall '+id+' '+key)
      assert.deepEqual(corners(other[1],s),corners(r[1],s),'Inconsistent packed wall '+id)
    }else if(fresh(q))modern++
    else missing.push([id,key,q.key,q.base])
    const ring=corners(r[1],s),walls=edges(ring)
    const at=openingHeight({r:raw},walls)
    let area=0,faces=0
    const envelope={level:3,face(material,colour,a,b,c,d,uv){
      for(const v of d?[a,b,c,d]:[a,b,c]){
        assert(v.every(Number.isFinite))
        assert(Math.abs(v[1]-at(v[0],v[2]))<.001,'Measured height discrepancy '+id)
        vertices++
      }
      area+=Math.abs(cross(a,b,c))
      faces++
      if(d){area+=Math.abs(cross(a,c,d));faces++}
    }}
    const skin=roof(envelope,ring,[],walls,houseWall(r,ring,walls),r[4]*.1,
      r[8],r[5],false,'roof',r[12],ring,eaveDrop(r))
    const plan=Math.abs(walls.reduce((v,e)=>v+e.x*e.v-e.u*e.z,0))
    assert(faces&&Math.abs(area-plan)<.025,'Open or overlapping pitched mesh '+id)
    for(const e of walls)for(const f of [0,.19,.5,.81,1]){
      const x=e.x+f*(e.u-e.x),z=e.z+f*(e.v-e.z)
      assert(Math.abs(skin(x,z)-at(x,z))<.001,'Broken eave '+id)
    }
    checked++
    triangles+=faces
  }
}
for(const id of retired.keys())assert(seen.has(id))
console.log({pages:keys.length,checked,replaced,modern,vertices,triangles,
  missing:missing.length,seconds:Math.round(performance.now()-t)/1e3})
if(missing.length)console.warn(missing.slice(0,8))
assert(checked&&missing.length===0,'Missing distant corrections')
