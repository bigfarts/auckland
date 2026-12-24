import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {fitTurnKerbs} from '../src/auckland/streetscape-road-fit.js'
import survey from '../src/auckland/streetscape-turn-data.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {roadLayers} from '../src/auckland/paving.js'
import {createKerbs} from '../src/auckland/streetscape-curbs.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {turnPaint,observedYield} from '../src/auckland/streetscape-turn-paint.js'
import {markings,approaches} from '../src/auckland/streetscape-markings.js'
import {junctions,survey as surveyRoads} from '../src/auckland/streetscape-survey.js'
import {ringSigns,roundaboutIslands} from '../src/auckland/streetscape-islands.js'

const {world,area,get}=district()
const ref=JSON.parse(readFileSync(new URL('../scripts/auckland/turning-heads.json',import.meta.url)))
const stats={turns:0,samples:0,shared:0,walks:0,centres:0,drains:0}

function mesh(x,z){
  const b=new District(world,Math.floor(x/120)*120,Math.floor(z/120)*120,120,0,1)
  const {items,kerbs}=roadLayers(b)
  const drains=[]
  createKerbs(b,kerbs,new Uint8Array(512*512*4),512,items,accessPaths(b,3.76),
    markings(b).cuts,(u,v)=>groundAt(b,u,v),drains)
  assert(b.batches.get('kerb').p.every(Number.isFinite))
  for(const p of drains){
    assert(Math.abs(sealDistance(world,p.x,p.z))<.05)
    stats.drains++
  }
  return b
}

// Collect the near and distant ground masks in the same metric frame.
function strokes(sheet,b){
  let dx=b?0:sheet.x,dz=b?0:sheet.z,lines,active,dash
  const result=[]
  const g={
    save(){},restore(){},closePath(){},beginPath(){lines=[]},
    translate(x,z){dx+=x;dz+=z},
    setLineDash(p){dash=p.join()},
    moveTo(x,z){lines.push(active=[]);this.lineTo(x,z)},
    lineTo(x,z){active.push([x+dx,z+dz])},
    stroke(){result.push([dash,lines])},
    fill(){result.push(['triangle',lines])}
  }
  turnPaint(g,sheet,b)
  return result
}

function controls(s,b){
  const near=strokes(s,b)
  assert.equal(near.length,6)
  assert.deepEqual(near,strokes(s))
  assert.deepEqual(strokes({...s,pavedCentres:[]},b),[])
  const {posts}=surveyRoads(b,66)
  const arms=approaches(posts,junctions(b,47))
  assert.equal(arms.filter(a=>a.e.circle&&observedYield(world,a.e)).length,3)
  const [u,v]=s.pavedCentres[0]
  const cuts=markings(b).cuts.filter(p=>Math.hypot(p.x-u,p.z-v)<20)
  assert.equal(cuts.length,6)
  const tactile=b.batches.get('tactile').p
  for(const {x,z} of cuts){
    assert(Math.abs(sealDistance(world,x,z))<.01)
    let best=Infinity
    for(let i=0;i<tactile.length;i+=3){
      best=Math.min(best,Math.hypot(tactile[i]+b.ox-x,tactile[i+2]+b.oz-z))
    }
    assert(best<.65,[x,z,best])
  }
  for(const [kind,paths] of near){
    for(const path of paths)for(let k=1;k<path.length;k++){
      const [x,z]=path[k-1],[u,v]=path[k]
      const steps=Math.ceil(Math.hypot(u-x,v-z)/.18)
      for(let i=0;i<=steps;i++){
        const d=-sealDistance(world,x+(u-x)*i/steps,z+(v-z)*i/steps)
        assert(d>.17,[kind,x,z,d])
        if(kind==='1,1')assert(d>.35&&d<.65,d)
      }
    }
  }
}

function graph(roads){
  const nodes=new Map()
  for(const [id,,,,,,,p] of roads)for(let k=0;k<p.length;k+=2){
    const key=p[k]+','+p[k+1]
    if(!nodes.has(key))nodes.set(key,new Set())
    nodes.get(key).add(id)
  }
  return [...nodes.values()].filter(a=>a.size>1).map(a=>[...a].sort().join('/')).sort()
}

for(const [key,[roads,rings,markers,centres]] of Object.entries(survey)){
  const s=get(key),{x,z,i,j}=s
  area(x+600,z+600,600)
  const raw=()=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/sheets/'+key+'.js',import.meta.url),'ascii').split('"')[3],'base64'))
  const source=raw()
  const {r,c,p}=JSON.parse(source.subarray(-source.readUInt32LE(16)))
  const [a,b]=rings.at(-1),[id]=roads.at(-1)
  const [u,v]=markers.at(-1)
  for(const corrupt of [
    t=>t.c[a][b][0]++,
    t=>t.r.find(q=>q[0]===id)[7][0]++,
    t=>t.p.find(q=>q[0]===8&&q[1]===u&&q[2]===v)[1]++,
    t=>t.r.push(t.r.find(q=>q[0]===id))
  ]){
    const stale=structuredClone({r,c,p})
    corrupt(stale)
    const expected=structuredClone(stale)
    assert.equal(fitTurnKerbs(stale,i,j),false)
    assert.deepEqual(stale,expected)
  }
  const applied=structuredClone({r,c,p})
  assert(fitTurnKerbs(applied,i,j))
  assert(!fitTurnKerbs(applied,i,j))
  assert.deepEqual(graph(applied.r),graph(r))
  stats.shared+=graph(r).length
  assert.deepEqual(applied.p,p)
  const far=unpackSheet(raw()),worker=unpackSheet(raw(),true,null,s.mesh)
  for(const t of [s,worker,far]){
    assert.deepEqual(t.c,applied.c)
    for(const [id] of roads){
      const row=t.r.find(q=>q[0]===id)
      assert.deepEqual(row,applied.r.find(q=>q[0]===id))
    }
    if(centres.length)assert.deepEqual(t.pavedCentres,centres)
  }
  for(let k=0;k<r.length;k++){
    const old=r[k],now=applied.r[k]
    if(old[1]!==12){assert.deepEqual(old,now);continue}
    assert.deepEqual(old.slice(0,7),now.slice(0,7))
    if(old[7].join()!==now[7].join())stats.walks++
  }
  for(const [a,b,,,edits] of rings){
    const path=s.c[a][b]
    assert.deepEqual(path.slice(0,2),path.slice(-2))
    let previous=Infinity
    for(const [at,n,patch] of edits){
      assert(at>=0&&n>0&&at+n<=previous&&patch.every(v=>v>850&&v<59150))
      previous=at
    }
  }
  for(const {way,circle:[cx,cz,radius]} of ref[key].heads){
    const road=s.r.find(q=>q[0]===way)
    let p=road[7].slice()
    const dist=k=>Math.hypot(x+p[k]*.05-cx,z+p[k+1]*.05-cz)
    if(dist(0)>dist(p.length-2))p=p.slice(-4).slice(2).concat(p.slice(-4,-2))
    const angle=Math.atan2(p[1]-p[3],p[0]-p[2])
    // Snap the radial fit to a 2 cm polygon. Probe the physical channel
    // across the exposed back, independently of the painted road mask.
    for(let k=0;k<59;k++){
      const t=angle+1.965*(k/29-1),nx=Math.cos(t),nz=Math.sin(t)
      const seal=d=>sealDistance(world,cx+nx*d,cz+nz*d)
      assert(Math.abs(seal(radius))<.038)
      assert(seal(radius-.36)<-.31&&seal(radius+.36)>.31)
      assert(!world.blocked(cx+nx*radius,cz+nz*radius,.2))
      stats.samples++
    }
    mesh(cx,cz)
    stats.turns++
  }
  for(const [x,z,r] of centres){
    assert(sealDistance(world,x,z,5)>r-.03)
    const b=mesh(x,z)
    const a=roundaboutIslands(b).find(q=>q.surface)
    assert(a?.brick&&!a.planting)
    ringSigns({b,all:{posts:[],nodes:junctions(b,48)}})
    const points=b.batches.get('brick').p
    assert(points.every(Number.isFinite))
    let extent=0
    for(let k=0;k<points.length;k+=3){
      extent=Math.max(extent,Math.hypot(points[k]+b.ox-x,points[k+2]+b.oz-z))
    }
    assert(Math.abs(extent-r+.23)<.01)
    controls(s,b)
    stats.centres++
  }
}
assert(stats.turns>=5&&stats.walks>=5&&stats.centres>=1)
console.log('Surveyed turning heads',stats)
