// node test/corner-returns.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {fitCornerKerbs} from '../src/auckland/streetscape-road-fit.js'
import corners from '../src/auckland/streetscape-corner-data.js'
import {footwayOffset,footwayWidth,vergeLanes} from '../src/auckland/streetscape-verge.js'
import {walkLines} from '../src/auckland/streetscape-sections.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {roadLayers} from '../src/auckland/paving.js'
import {createKerbs} from '../src/auckland/streetscape-curbs.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {markings} from '../src/auckland/streetscape-markings.js'
import {survey,junctions} from '../src/auckland/streetscape-survey.js'
import {signposts} from '../src/auckland/streetscape-signs.js'

const {world,area,get}=district()
let arcs=0,links=0,samples=0
for(const [key,[roads,rings]] of Object.entries(corners)){
  const s=get(key)
  const file=new URL('../Auckland-data/sheets/'+key+'.js',import.meta.url)
  const raw=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
  const original=JSON.parse(raw.subarray(-raw.readUInt32LE(16)).toString())
  const distant=unpackSheet(raw)
  const worker=unpackSheet(raw,true)
  // Reapplying a return to an edited ring must leave every vertex intact.
  assert(!fitCornerKerbs(s,...key.split('_')))
  for(const [a,b,,,edits] of rings){
    const ring=s.c[a][b]
    assert.deepEqual(ring,distant.c[a][b])
    assert.deepEqual(ring,worker.c[a][b])
    assert.deepEqual(ring.slice(0,2),ring.slice(-2))
    for(const [,,path] of edits){
      if(path.length===2)continue // duplicate closing vertex
      arcs++
      const m=2*Math.floor(path.length/4)
      const x=s.x+path[m]*.02,z=s.z+path[m+1]*.02
      area(x,z,175)
      const b=new District(world,Math.floor(x/120)*120,Math.floor(z/120)*120,120,0,1)
      const {items,kerbs}=roadLayers(b),drains=[]
      createKerbs(b,kerbs,new Uint8Array(512*512*4),512,items,accessPaths(b,3.76),
        markings(b).cuts,(u,v)=>groundAt(b,u,v),drains)
      assert(b.batches.get('kerb').p.every(Number.isFinite))
      const all=survey(b,31)
      all.nodes=junctions(b)
      signposts(b,all)
      for(let k=0;k<path.length;k+=2){
        const u=s.x+path[k]*.02,v=s.z+path[k+1]*.02
        assert(Math.abs(sealDistance(world,u,v))<.001)
        for(const post of all.signs||[])if(Math.hypot(u-post.x,v-post.z)<2.3)
          assert(sealDistance(world,post.x,post.z)>.23)
      }
    }
  }
  const ends=new Set(),targets=[]
  const mapped=new Set()
  for(const [id,,walks] of roads)if(!walks){
    const r=s.r.find(a=>a[0]===id)
    assert.equal(r[1],12)
    const p=r[7]
    for(let i=0;i<p.length;i+=2)mapped.add(p.slice(i,i+2).join())
  }
  for(const [id,,walks] of roads){
    const r=s.r.find(a=>a[0]===id)
    assert.deepEqual(r,original.r.find(a=>a[0]===id))
    if(!walks)continue
    for(const [vertex,start,width,path] of walks){
      const side=Math.sign(vertex),i=Math.abs(vertex)
      const d=side*(r[2]*.005+footwayOffset(r,side))
      assert(Math.abs(width*.01-footwayWidth(r,side))<.001)
      const lines=tile=>walkLines(id,tile.r.find(a=>a[0]===id)[7],tile.x,tile.z,d).get(i).lines
      const part=lines(s)
      assert.deepEqual(part,lines(distant))
      assert.deepEqual(part,lines(worker))
      const t=part[0],x=s.x+path[0]*.05,z=s.z+path[1]*.05
      assert.deepEqual(start?[t.ax,t.az]:[t.bx,t.bz],[x,z])
      if(path.length===2){
        if(!mapped.has(path.join()))ends.add(path.join())
        continue
      }
      links++
      targets.push(path.slice(-2).join())
      area(x,z,160)
      const arm=[...world.segments(x,z,18)].find(a=>a.id===id&&a.vertex===i)
      const verge=vergeLanes(arm)
      const b=new District(world,Math.floor(x/120)*120,Math.floor(z/120)*120,120,0,1)
      let u=x,v=z,prev=groundAt(b,x,z)
      for(let k=2;k<path.length;k+=2){
        const a=s.x+path[k]*.05,c=s.z+path[k+1]*.05
        assert(verge.some(p=>Math.hypot(p.ax-u,p.az-v,p.bx-a,p.bz-c)<.001))
        const n=Math.ceil(Math.hypot(a-u,c-v)*8)
        for(let j=1;j<=n;j++){
          const x=u+(a-u)*j/n,z=v+(c-v)*j/n,y=groundAt(b,x,z)
          assert(!world.blocked(x,z,.55))
          assert(Math.abs(y-prev)<.045)
          assert(sealDistance(world,x,z)>1.02)
          prev=y
          samples++
        }
        u=a;v=c
      }
    }
  }
  assert.deepEqual(new Set(targets),ends)
}

// 2024 class 2 height steps, independent of the aerial radius search.
// Compare the actual polygon at each position, including quantisation.
for(const [x,z] of [
  [14615.178,12971.469],[14655.036,12663.412],[14571.814,24886.986],
  [14579.52,24898.394],[14621.705,24853.849],[7039.073,13435.363],
  [6920.272,13274.487]
]){
  area(x,z,24)
  assert(Math.abs(sealDistance(world,x,z))<.5)
}
// Two Gidran Street bends already have a continuous mapped path.
area(14598,24870,185)
const path=get('12_20').r.find(r=>r[0]===857057482)[7]
for(const [lo,hi] of [[11,17],[19,24]]){
  for(let i=2*lo;i<2*hi;i+=2){
    const n=Math.ceil(Math.hypot(path[i+2]-path[i],path[i+3]-path[i+1])*.4)
    for(let j=0;j<=n;j++){
      const x=14400+.05*(path[i]+(path[i+2]-path[i])*j/n)
      const z=24000+.05*(path[i+1]+(path[i+3]-path[i+1])*j/n)
      assert(!world.blocked(x,z,.55)&&sealDistance(world,x,z)>1)
      samples++
    }
  }
  links++
}

// The junction-centre name blades belong to the support across the road.
area(14659,12670,180)
const b=new District(world,14640,12600,120,0,1)
const signs=survey(b,31)
signs.nodes=junctions(b)
signposts(b,signs)
const post=signs.signs.find(a=>a.blades.some(n=>n.key==='gilstonave'))
assert(post?.blades.some(n=>n.key==='collierdr'))
assert(Math.hypot(post.x-14663.5,post.z-12671.4)<.5)
assert(sealDistance(world,post.x,post.z)>.3)

assert(arcs>=27&&arcs===links&&samples>2300)
console.log('Measured T junctions',arcs,'kerbs,',samples,'walk samples')
