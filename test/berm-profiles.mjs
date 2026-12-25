// node test/berm-profiles.mjs
import assert from 'node:assert/strict'
import {raw} from './terrace-rays.mjs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {bermProfiles} from '../src/auckland/streetscape-berm-survey.js'
import {fitTurnKerbs,fitLaneKerbs} from '../src/auckland/streetscape-road-fit.js'
import {forest} from '../src/auckland/outlook-build.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {correctedTrees,PlantingSite} from '../src/auckland/vegetation-sites.js'
import {missingCanopies} from '../src/auckland/vegetation-recovery.js'
import {roadLayers} from '../src/auckland/paving.js'
import {createKerbs} from '../src/auckland/streetscape-curbs.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {markings} from '../src/auckland/streetscape-markings.js'
import {groundAt} from '../src/auckland/streetscape-height.js'

function shared(roads){
  const nodes=new Map()
  for(const [id,,,,,,,p] of roads)for(let i=0;i<p.length;i+=2){
    const key=p[i]+','+p[i+1]
    if(!nodes.has(key))nodes.set(key,new Set())
    nodes.get(key).add(id)
  }
  return [...nodes].filter(([,a])=>a.size>1).map(([k,a])=>k+'='+[...a].join('/')).sort()
}

const {world,get,area}=district()
const stats={guarded:0,crowns:0,road:Infinity,walk:Infinity,samples:0,rise:0}
for(const [key,plan] of Object.entries(bermProfiles)){
  const [roads,rings,,,{stems,width,span}]=plan
  const source=raw('sheets',key),s=get(key)
  const {i,j}=s
  const {r,c,p}=JSON.parse(source.subarray(-source.readUInt32LE(16)))
  const id=roads[0][0]
  for(const change of [
    ...rings.map(([a,b])=>t=>t.c[a][b][0]++),
    ...roads.map(([id])=>t=>t.r.find(row=>row[0]===id)[7][0]++),
    t=>t.r.push(t.r.find(row=>row[0]===id))
  ]){
    const input=structuredClone({r,c,p})
    change(input)
    const copy=structuredClone(input)
    assert.equal(fitTurnKerbs(input,i,j),false)
    assert.deepEqual(input,copy)
    stats.guarded++
  }
  const q=structuredClone({r,c,p})
  assert(fitTurnKerbs(q,i,j))
  assert(!fitTurnKerbs(q,i,j))
  assert.equal(q.bermWay,id)
  fitLaneKerbs(q,i,j)
  assert.equal(q.r.find(row=>row[0]===id)[2],width)
  assert.deepEqual(shared(q.r),shared(r))
  assert.deepEqual(q.p,p)
  for(const page of [s,unpackSheet(raw('sheets',key)),unpackSheet(raw('sheets',key),true,null,s.mesh)]){
    assert.deepEqual(page.c,q.c)
    assert.equal(page.bermWay,id)
    for(const [way] of roads)assert.deepEqual(page.r.find(p=>p[0]===way),q.r.find(p=>p[0]===way))
  }
  const packet=raw('outlook',key)
  const view=new DataView(packet.buffer,packet.byteOffset,packet.byteLength)
  const count=view.getUint32(8,true)
  const {stem,kind}=forest(i,j,count,view)
  const copied=Uint8Array.from(packet)
  copied[16+count*14+8+span[2]]^=1
  assert(!missingCanopies(i,j,count,new DataView(copied.buffer))?.some(t=>t.bermWay===id))
  const [x,z]=stems[0]
  area(x,z,255)
  const b=new District(world,x-81,z-81,162,0,1)
  const site=new PlantingSite(b,0)
  const trees=Array.from(correctedTrees(b)).filter(t=>t.bermWay===id)
  assert.equal(trees.length,stems.length)
  for(const [u,v,y,h,r,type] of stems){
    const t=trees.find(q=>Math.hypot(u-q.x,v-q.z)<.003)
    assert(t&&Math.abs(t.y+t.h-y-h)<.004&&Math.abs(t.rx-r)<.004&&t.kind===type)
    assert(site.clear(u,v,.48,.56)&&!site.paved(u,v))
    const walk=world.roadAt(u,v,10,p=>p.k===12,true)
    stats.road=Math.min(stats.road,sealDistance(world,u,v))
    stats.walk=Math.min(stats.walk,walk.d-walk.road.half)
    let hits=0
    for(let k=0;k<stem.length;k+=4)if(Math.hypot(stem[k]-u,stem[k+2]-v)<.027){
      assert(Math.abs(stem[k+1]+stem[k+3]-h-y)<.142)
      assert.equal(kind[k],type)
      hits++
    }
    assert.equal(hits,1)
    stats.crowns++
  }
  const {items,kerbs}=roadLayers(b)
  const drains=[]
  createKerbs(b,kerbs,new Uint8Array(512*512*4),512,items,accessPaths(b,3.76),
    markings(b).cuts,(u,v)=>groundAt(b,u,v),drains)
  assert(b.batches.get('kerb').p.every(Number.isFinite))
  for(const {x,z} of drains)assert(Math.abs(sealDistance(world,x,z))<.05)
  const walk=q.r.find(row=>row[0]===roads[1][0])[7]
  for(const [start,,points] of roads[1][2]){
    let prior
    for(let k=2*start;k<2*start+points.length+2;k+=2){
      const dx=(walk[k]-walk[k-2])*.05,dz=(walk[k+1]-walk[k-1])*.05
      const n=Math.ceil(Math.hypot(dx,dz)/.05)
      for(let l=0;l<=n;l++){
        const u=s.x+walk[k-2]*.05+dx*l/n,v=s.z+walk[k-1]*.05+dz*l/n
        assert(sealDistance(world,u,v)>1.06)
        const y=groundAt(b,u,v)
        if(prior!==undefined)stats.rise=Math.max(stats.rise,Math.abs(y-prior))
        stats.samples++
        prior=y
      }
    }
  }
}
console.log('Kerb and path cross sections',stats)
assert(stats.samples>480&&stats.road>.54&&stats.walk>.46&&stats.rise<.074)
