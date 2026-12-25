// Replay every accepted centreline, ring splice and graph attachment.
// No imagery, network requests or browser required.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {measuredWalks} from '../src/auckland/streetscape-measured-walks.js'
import {fitLocalRoads,fitShoulderSections,fitCornerKerbs} from '../src/auckland/streetscape-road-fit.js'
import {streetAxes} from '../src/auckland/streetscape-axes.js'
import {fitSurveyRuns} from '../src/auckland/streetscape-path-fit.js'
import survey from '../src/auckland/streetscape-road-fit-data.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {roadLayers} from '../src/auckland/paving.js'
import {createKerbs} from '../src/auckland/streetscape-curbs.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {markings} from '../src/auckland/streetscape-markings.js'

const {world,get,area}=district()
const stats={ways:0,widths:0,pins:0,checks:0,drains:0}
const node=(p,i)=>p[i]+','+p[i+1]
const points=p=>Array.from({length:p.length/2},(_,i)=>node(p,i*2))
for(const [key,[roads,rings]] of Object.entries(survey)){
  const [i,j]=key.split('_').map(Number)
  const file=new URL('../Auckland-data/sheets/'+key+'.js',import.meta.url)
  const raw=gunzipSync(Buffer.from(readFileSync(file,'ascii').split('"')[3],'base64'))
  const original=JSON.parse(raw.subarray(-raw.readUInt32LE(16)))
  const load=()=>structuredClone({r:original.r,c:original.c})
  const [id]=roads.at(-1),[a,b]=rings.at(-1)
  const damaged=load()
  damaged.r.find(r=>r[0]===id)[7][0]++
  assert(!fitLocalRoads(damaged,i,j))
  assert.deepEqual(damaged.c,original.c)
  const stale=load()
  stale.c[a][b][0]++
  const expected=structuredClone(stale)
  assert(!fitLocalRoads(stale,i,j))
  assert.deepEqual(stale,expected)
  const applied=load()
  measuredWalks(applied.r)
  assert(fitLocalRoads(applied,i,j),key)
  assert(!fitLocalRoads(applied,i,j))
  // Later shoulder and corner surveys may share the same long ring.
  // Replay their guarded splices in archive order before comparing
  // every coordinate with the distant and walking pages.
  fitShoulderSections(applied,i,j)
  fitCornerKerbs({...applied,s:structuredClone(original.s)},i,j)
  // Later registered junctions replace the fixed-offset arcs with
  // measured corners. Exercise the original width on the original
  // arcs, then compare the combined survey with both current sheets.
  const prior=streetAxes[key]&&structuredClone(applied)
  if(prior)assert(fitSurveyRuns(applied,streetAxes[key]),key)
  const s=get(key)
  world.tiles.clear()
  world.tiles.set(key,prior?{...s,...prior,segments:null}:s)
  // The worker receives integrated heights. Distant road pages can
  // build from the raw sheet alone. Both must use identical polygons.
  const distant=unpackSheet(raw)
  const worker=unpackSheet(raw,true,null,s.mesh)
  const counts=new Map()
  for(const r of original.r)for(const v of points(r[7]))counts.set(v,(counts.get(v)||0)+1)
  for(const [a,b,,,edits] of rings){
    const p=applied.c[a][b]
    assert.deepEqual(p.slice(0,2),p.slice(-2))
    assert.deepEqual(s.c[a][b],p)
    assert.deepEqual(distant.c[a][b],p)
    assert.deepEqual(worker.c[a][b],p)
    let last=Infinity
    for(const [start,n,change] of edits){
      assert(start>=0&&n>=0&&start+n<last)
      last=start
      assert.equal(change.length%2,0)
      const old=original.c[a][b].slice(start*2,(start+n)*2)
      assert([...old,...change].every(v=>v>=900&&v<=59100))
    }
  }
  for(const [id,,width,path] of roads){
    const row=a=>a.r.find(q=>q[0]===id)
    const old=row(original),now=row(s)
    assert.deepEqual(row(applied),now)
    assert.deepEqual(row(distant),now)
    assert.deepEqual(row(worker),now)
    assert.equal(now[2],width)
    stats.ways++
    if(width!==old[2])stats.widths++
    assert.deepEqual(now,[...old.slice(0,2),width,...old.slice(3,7),path||old[7]])
    const before=points(old[7]),after=points(now[7])
    assert.equal(new Set(after).size,after.length)
    assert.equal(before[0],after[0])
    assert.equal(before.at(-1),after.at(-1))
    for(const v of before)if(counts.get(v)>1){
      assert(after.includes(v),old[6]+' shared vertex '+v)
      stats.pins++
    }
    for(const r of world.segments(s.x+600,s.z+600,600)){
      if(r.id!==id)continue
      for(let t=.25;t<r.len;t+=.75)for(const sign of [-1,1]){
        const x=r.ax+r.tx*t+r.tz*r.half*sign,z=r.az+r.tz*t-r.tx*r.half*sign
        if(world.roadAt(x,z,2,q=>q.id!==id&&q.k<9))continue
        // At a vertex the circular return cuts inside the chord's
        // exact perpendicular. The channel still follows the ring.
        const limit=Math.min(t,r.len-t)<.2?.30:.25
        assert(Math.abs(sealDistance(world,x,z))<limit,[id,x,z].join(','))
        stats.checks++
      }
    }
  }
}
assert(stats.ways>=90&&stats.widths>=3&&stats.pins>=80&&stats.checks>50000)

// Build real gutter and storm drain meshes on fitted width, alignment
// and mixed cases. The original poses use projected metres, not pixels.
for(const [id,x,z] of [
  [813075259,-21961.5,-25869.9],[1298793176,-6411,-50803],
  [23973522,-1978.5,-14818.6],[61648262,16116.7,25266.2],
  [37097768,3086.8,11175.5],[31520667,-1964.2,-6529.2]
]){
  area(x,z,206)
  assert(world.roadAt(x,z,.08,r=>r.id===id,true))
  const b=new District(world,Math.floor(x/120)*120,Math.floor(z/120)*120,120,0,1)
  const {items,kerbs}=roadLayers(b)
  assert(items.some(a=>a.id===id))
  const drains=[]
  createKerbs(b,kerbs,new Uint8Array(512*512*4),512,items,accessPaths(b,3.76),
    markings(b).cuts,(u,v)=>groundAt(b,u,v),drains)
  assert(b.batches.get('kerb').p.every(Number.isFinite))
  for(const {x,z} of drains){
    assert(Math.abs(sealDistance(world,x,z))<.05)
    stats.drains++
  }
}
assert(stats.drains>6)
console.log('Fitted local roads',stats)
