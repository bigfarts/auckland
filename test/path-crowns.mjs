// Check the walking page, the fallback crown and the rebaked skyline.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {walkingProbe,verifyRanges} from './open-paving-probes.mjs'
import {District} from '../src/auckland/batch.js'
import {pathCrownPlans,pathCrownRanges} from '../src/auckland/architecture-path-crown-data.js'
import {pathCrownSpan,restorePathCrowns} from '../src/auckland/architecture-path-crowns.js'
import {laneStamp,structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {surveyBuildings} from '../src/auckland/architecture-registration.js'
import {forest,outlook} from '../src/auckland/outlook-build.js'
import {loadChanges} from '../scripts/auckland/canopy-tables.mjs'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {sidePath} from '../src/auckland/streetscape-verge.js'
import {within,hash} from '../src/auckland/world.js'
import review from '../scripts/auckland/path-crowns.json' with {type:'json'}

const changes=loadChanges(process.env.CANOPY_DIR)
const {world,area,get}=district()
const read=(folder,key)=>gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/'+folder+'/'+key+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const records=new Map(review.map(q=>[q[1],q]))
assert.equal(records.size,review.length)
const probe=walkingProbe(world,area)
let spans=0,walked=0,offsets=0,reopened=0

function guards(key,s,r,route,prior,planes){
  const id=r[0]
  function check(edit,keep=true){
    const q=structuredClone(r)
    const b={b:prior.map(v=>v===r?q:v),r:s.r.slice(),d:s.d.slice()}
    edit?.(q,b)
    restorePathCrowns(key,b.b,b)
    assert.equal(b.b.includes(q),keep,'Changed site '+id)
    assert.equal(!!b.pathCrowns?.includes(id),!keep,'Orphan crown '+id)
  }
  check(null,false)
  for(const k of [0,1,2,3,4,5,6,7,8])check(q=>{
    if(k===1)q[1][0]++
    else q[k]++
  })
  check(q=>q[9]='New building')
  for(const k of [10,11,12,13,14])check(q=>q[k]=[2,3,4])
  if(planes)check(q=>q[12]=planes,false)
  check((q,b)=>b.r=b.r.filter(t=>t!==route))
  check((q,b)=>b.r=b.r.map(t=>t===route?[...t.slice(0,2),t[2]+1,...t.slice(3)]:t))
  check((q,b)=>b.d.push([q[1][0]*.1,q[1][1]*.1,'1','New']))
  check((q,b)=>b.b.push([1,q[1],q[2],32,50,0,1,1,1]))
}

for(const [key,rows] of Object.entries(pathCrownPlans)){
  const s=get(key),i=s.i,j=s.j
  const raw=read('sheets',key)
  const before=JSON.parse(raw.subarray(-raw.readUInt32LE(16))).b
  const rank=new Map(before.map((q,k)=>[q[0],k]))
  const prior=[...s.b]
  for(const [id] of rows){
    const at=prior.findIndex(q=>rank.get(q[0])>rank.get(id))
    prior.splice(at<0?prior.length:at,0,before[rank.get(id)])
  }
  const city=read('outlook',key),ranges=pathCrownRanges[key]
  const view=new DataView(city.buffer,city.byteOffset,city.byteLength)
  spans+=verifyRanges(city,key,i,j,ranges,rows.length)
  const count=view.getUint32(8,true)
  const old=forest(i,j,count,view)
  const after=outlook(city,false,changes).trees
  for(const [index,row] of rows.entries()){
    const [id,stamp,info,planes,way,digest,,crown]=row
    const source=records.get(id)
    assert(source&&records.delete(id)&&source[0]===key&&source[2]===way)
    const r=before[rank.get(id)]
    const route=s.r.find(q=>q[0]===way&&laneStamp(q)===digest)
    assert(id< -1e11&&r[6]===1&&r.length===9&&route&&!(route[4]&14))
    assert.deepEqual(r.slice(3),info)
    assert.equal(stamp,structureStamp(r))
    assert(!s.b.some(q=>q[0]===id)&&s.pathCrowns.includes(id))
    assert.deepEqual(surveyBuildings(i,j,[structuredClone(r)]),[])
    guards(key,s,r,route,prior,planes)
    assert(pathCrownSpan(i,j,id,count,view))
    const changed=24+count*14+ranges[index+2][0]
    city[changed]^=1
    assert(!pathCrownSpan(i,j,id,count,view))
    city[changed]^=1

    const [u,v,h,rx,rz,g,x,z]=crown
    assert(Math.hypot(x-u,z-v)<1.39&&Math.min(rx,rz)>=1.8&&h>4)
    if(u!==x||v!==z)offsets++
    area(x,z,182)
    assert(within(r[1],x-s.x,z-s.z,.1)&&!world.blocked(x,z,.19))
    const previous=Object.assign(Object.create(world),{tiles:new Map(world.tiles)})
    previous.tiles.set(key,{...s,b:prior,houses:null,houseMasks:null,lots:null})
    assert(previous.blocked(x,z,0))
    // Measure the old solid on the centreline itself. Some measured
    // crowns have offset trunks well outside the walking surface.
    const path=route[7],start=reopened
    for(let j=2;j<path.length;j+=2){
      const ax=path[j-2],az=path[j-1],dx=path[j]-ax,dz=path[j+1]-az
      const n=Math.ceil(Math.hypot(dx,dz)*.25)
      for(let k=0;k<n;k++){
        const px=(ax+k*dx/n)*.05,pz=(az+k*dz/n)*.05
        if(!within(r[1],px,pz,.1))continue
        assert(previous.blocked(s.x+px,s.z+pz,0)&&!world.blocked(s.x+px,s.z+pz,.18))
        reopened++
      }
    }
    assert(reopened>start)
    for(const level of [0,1,2]){
      const b=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,level,1)
      const roots=[...correctedTrees(b)].filter(q=>q.key===hash(u,v,77671))
      assert.equal(roots.length,1,'Missing or multiple stems '+id)
      const [t]=roots,stem=Math.max(t.rx,t.rz)*.055
      assert(Math.hypot(x-t.x,z-t.z)<.008&&Math.hypot(t.x+t.dx-u,t.z+t.dz-v)<.033)
      assert(Math.abs(t.h-h)<.001&&Math.abs(t.y-g)<.012&&!world.blocked(x,z,stem))
      assert(sealDistance(world,x,z,2)>stem+.139)
      const path=world.roadAt(x,z,2,sidePath)
      assert(!path||path.d-path.road.half>stem+.039)
      walked++
    }
    for(const model of [old,after]){
      const {stem,spread}=model
      let matches=0
      for(let o=0;o<stem.length;o+=4)if(Math.hypot(stem[o]-x,stem[o+2]-z)<.032){
        matches++
        assert(Math.abs(stem[o+1]-g)<.025&&Math.abs(stem[o+3]-h)<.13)
        assert(Math.hypot(stem[o]+(spread[o+2]-128)/12-u,stem[o+2]+(spread[o+3]-128)/12-v)<.077)
      }
      assert.equal(matches,1,'Missing or duplicate skyline crown '+id)
    }
    probe.walk(s,r,route,1.02,.25)
  }
}
// A marked road, a roof in shadow, two unresolved crossings and an
// unmatched historical volume are deliberately outside the reviewed set.
for(const [key,id] of [['-7_-42',-157173583574],['0_-11',-164234942383],['5_1',-169258428596],
  ['-3_2',-161261494118],['3_13',-167282418917]])assert(get(key).b.some(q=>q[0]===id))
const {probes,metres,maxStep}=probe.stats()
assert(!records.size&&spans===review.length&&walked===3*review.length)
assert(probes>10000&&metres>236&&maxStep<.05)
console.log({spans,walked,offsets,reopened,probes,metres,maxStep})
