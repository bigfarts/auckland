// node test/architecture-crown-recovery.mjs
// Verify each measured crown, not just the absence of an old house.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {applyReconciliation} from '../src/auckland/architecture-reconcile.js'
import {crownPlans,crownRanges,canopyRows} from '../src/auckland/architecture-crown-data.js'
import {registeredBuildings,surveyBuildings} from '../src/auckland/architecture-registration.js'
import {shapeHash} from '../src/auckland/architecture-clearance.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {hash,within} from '../src/auckland/world.js'
import {forest,outlook} from '../src/auckland/outlook-build.js'
import {loadChanges} from '../scripts/auckland/canopy-tables.mjs'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {sidePath} from '../src/auckland/streetscape-verge.js'

const read=(folder,key)=>gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/'+folder+'/'+key+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const review=JSON.parse(readFileSync(new URL('../scripts/auckland/tree-recovery-reviewed.json',import.meta.url)))
const ids=new Set(review.map(q=>q[2]))
const {world,area,get}=district()
const changes=loadChanges(process.env.CANOPY_DIR)
const controls=new Set([-161248402408,-159307520195,-164268148763,-172259089719])
// A pale roof visible through foliage, an uncertain stem over a drive,
// and two conjoined crowns that could not be located independently.
for(const [key,id] of [['-12_-10',-152237000691],['-3_-5',-161247029581],
  ['12_4',-176264791776],['12_4',-176264260658]]){
  assert(!ids.has(id)&&get(key).b.some(r=>r[0]===id),'Unverified retirement '+id)
}
const matched=new Set()
const errors=[]
let offsets=0,removed=0,walked=0

for(const [key,plans] of Object.entries(crownPlans)){
  const [i,j]=key.split('_').map(Number)
  const raw=read('sheets',key)
  const original=JSON.parse(raw.subarray(-raw.readUInt32LE(16))).b
  const sheet=get(key)
  const cityPage=read('outlook',key)
  const view=new DataView(cityPage.buffer,cityPage.byteOffset,cityPage.byteLength)
  const count=view.getUint32(8,true),start=16+count*14
  const n=view.getUint32(start,true),len=view.getUint32(start+4,true)
  const p=cityPage.subarray(start+8,start+8+n*16+len)
  const ranges=crownRanges[key].slice(2)
  const edits=registeredBuildings(i,j,p,n,len)
  const {city,trees}=outlook(cityPage,false,changes)
  const archived=forest(i,j,count,view)
  const retired=new Uint8Array(n)
  assert.equal(ranges.length,Object.keys(plans).length)
  for(const [first,size,digest,owner] of ranges){
    const end=first+size
    assert.equal(owner,null)
    assert.equal(shapeHash(p,n,first,size),digest)
    assert.deepEqual(edits.filter(q=>q.first<end&&q.end>first),[{first,end,r:null}])
    p[first]^=1
    assert(!registeredBuildings(i,j,p,n,len)?.some(q=>q.first===first))
    p[first]^=1
    assert(!registeredBuildings(i,j,p,n,len+1)?.some(q=>q.first===first))
    retired.fill(1,first,end)
    removed+=size
  }
  assert(city.index.every(k=>k<city.position.length/3&&!retired[k]),'Historical triangles remain '+key)
  for(const address in plans){
    const id=Number(address)
    assert(id< -1e11&&ids.delete(id))
    const source=original.find(r=>r[0]===id)
    assert.equal(structureStamp(source),plans[id][0])
    assert(!sheet.b.some(r=>r[0]===id))
    assert.deepEqual(surveyBuildings(i,j,[structuredClone(source)]),[])
    for(const update of [r=>r[0]=100,r=>r[1][0]++,r=>r[2]++,r=>r[3]++,r=>r[4]++,r=>r[5]++,
      r=>r[6]++,r=>r[7]++,r=>r[8]++,r=>r[9]='New title',r=>r[10]=[[1]],r=>r[11]=[[2,3]],r=>r[13]=[1],r=>r[14]=[1]]){
      const probe=structuredClone(source)
      update(probe)
      const rows=[probe]
      applyReconciliation(i,j,rows)
      assert.equal(rows.length,1,'Removed a changed source '+id)
    }
    const measured=canopyRows.filter(([u,v])=>within(source[1],u-i*1200,v-j*1200,.1))
    assert.equal(measured.length,1,'Ambiguous centre '+id)
    const [row]=measured
    assert(!matched.has(row))
    matched.add(row)
    controls.delete(id)
    const [u,v,h,rx,rz,y,x=u,z=v]=row
    const issue=label=>errors.push([id,label])
    if(x!==u||z!==v)offsets++
    assert(Math.hypot(x-u,z-v)<1.39&&Math.min(rx,rz)>=1.8&&h>3)
    assert(within(source[1],x-1200*i,z-1200*j,.1),'Stem outside footprint '+id)
    area(x,z,158)
    for(const level of [0,1,2]){
      const b=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,level,1)
      const roots=[...correctedTrees(b)].filter(t=>t.key===hash(u,v,77671))
      if(roots.length!==1){issue('Street count '+level);continue}
      const [t]=roots
      const stem=Math.max(t.rx,t.rz)*.055
      if(Math.hypot(x-t.x,z-t.z)>.008)issue('Root shifted '+level)
      if(Math.abs(t.h-h)>.001||Math.abs(t.y-y)>.012)issue('Grade '+level)
      if(Math.hypot(t.x+t.dx-u,t.z+t.dz-v)>.033)issue('Crown shifted '+level)
      if(world.blocked(t.x,t.z,stem))issue('Wall')
      if(sealDistance(world,t.x,t.z,2)<=stem+.139)issue('Kerb')
      const path=world.roadAt(t.x,t.z,2,sidePath)
      if(path&&path.d-path.road.half<=stem+.039)issue('Footpath')
      walked++
    }
    // Both the shipping delta and its unmodified AKV2 fallback must give
    // the same single rooted crown. Rebuilt records must not double up.
    for(const model of [archived,trees]){
      const {stem,spread}=model
      let matches=0
      for(let o=0;o<stem.length;o+=4)if(Math.hypot(stem[o]-x,stem[o+2]-z)<.032){
        matches++
        if(Math.abs(stem[o+1]-y)>.025||Math.abs(stem[o+3]-h)>.13)issue('Skyline grade')
        const tipX=stem[o]+(spread[o+2]-128)/12,tipZ=stem[o+2]+(spread[o+3]-128)/12
        if(Math.hypot(tipX-u,tipZ-v)>.076)issue('Skyline offset')
      }
      if(matches!==1)issue('Skyline count')
    }
  }
}
assert.deepEqual(errors,[])
assert(!ids.size&&!controls.size)
assert.equal(matched.size,canopyRows.length)
console.log({crowns:matched.size,pages:Object.keys(crownPlans).length,removed,walked,offsets})
