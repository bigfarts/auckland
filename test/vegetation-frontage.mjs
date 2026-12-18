// node test/vegetation-frontage.mjs [--all | i_j ...]
// Check the complete index, then exercise the street, fence, path and
// tree placement solvers together on representative or all city blocks.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {treesIn} from '../src/auckland/forest.js'
import {PlantingSite,resolvedTrees} from '../src/auckland/vegetation-sites.js'
import {plant} from '../src/auckland/vegetation-flora.js'
import {roadsideHedges} from '../src/auckland/vegetation-frontage.js'
import {nearFixture} from '../src/auckland/vegetation-hedgerows.js'
import rows from '../src/auckland/vegetation-frontage-data.js'

const args=process.argv.slice(2)
const sample=['-1_-1','-1_2','0_1','4_3','1_-6','8_-1','9_3','-13_0']
const keys=Object.keys(rows)
const chosen=new Set(args.includes('--all')?keys:args.length?args:sample)
const stats={sheets:keys.length,strips:0,metres:0,blocks:0,trees:0,active:0,leaves:0}
const cells=new Map()
for(const key of keys){
  const url=new URL('../Auckland-data/parcels/'+key+'.js',import.meta.url)
  const bytes=readFileSync(url,'utf8').split('"')[3]
  const parcels=gunzipSync(Buffer.from(bytes,'base64'))
  const [i,j]=key.split('_').map(Number)
  const s={parcels,i,j,x:i*1200,z:j*1200}
  const records=roadsideHedges(s)
  assert.equal(records.length*5,atob(rows[key]).length,key+' mismatched parcel inventory')
  assert.equal(roadsideHedges(s),records)
  for(const {x,z,tx,tz,length,depth,height,shift} of records){
    assert.ok(length>5.24&&length<51)
    assert.ok(depth>=1&&depth<2.3&&height>.95&&height<3.17&&Math.abs(shift)<=1.051)
    assert.ok(Math.abs(Math.hypot(tx,tz)-1)<1e-9)
    stats.strips++
    stats.metres+=length
    if(!chosen.has(key))continue
    const half=length*.5,dx=1.39+half*Math.abs(tx),dz=1.39+half*Math.abs(tz)
    for(let a=Math.floor((x-dx)/60);a<=Math.floor((x+dx)/60);a++)
      for(let c=Math.floor((z-dz)/60);c<=Math.floor((z+dz)/60);c++)
        cells.set(a*65536+c,[a*60,c*60])
  }
}
stats.metres=Math.round(stats.metres)
assert.ok(stats.sheets>690&&stats.strips>4300&&stats.metres>39000)

// Include the extremal leaf edges on all levels in the route test.
// Hedge instances allow quarter turns, requiring bounds for both axes.
let extent=0
for(let lod=0;lod<3;lod++)for(const [g] of plant('hedge',lod)){
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    extent=Math.max(extent,.259*Math.max(Math.abs(p.getX(i)),Math.abs(p.getZ(i))))
    stats.leaves++
  }
}
assert.ok(extent<1.107&&extent>.995)
const {world,area}=district()
const names=new Set(),seen=new Set()
let tile
for(const [a,c] of cells.values()){
  const i=Math.floor(a/1200),j=Math.floor(c/1200),id=i+'_'+j
  if(tile!==id){area(i*1200+600,j*1200+600,809);tile=id}
  const b=new District(world,a,c,60,0,1)
  treesIn(b)
  stats.blocks++
  const hedge=b.crowns.filter(t=>t.frontage)
  if(!hedge.length)continue
  stats.active++
  const site=new PlantingSite(b)
  const present=new Set(b.crowns.filter(t=>!t.frontage).map(t=>t.key))
  for(const t of resolvedTrees(site)){
    if(t.mast)continue
    assert.ok(present.has(t.key),'Lost measured tree '+[t.x,t.z,t.key])
    stats.trees++
  }
  for(const t of hedge){
    const x=t.x+a,z=t.z+c
    const pos=x.toFixed(3)+','+z.toFixed(3)
    assert.ok(!seen.has(pos),'Duplicate position '+pos)
    seen.add(pos)
    names.add(world.roadAt(x,z,19,r=>r.k>=3&&r.k<=8)?.road.name)
    const limit=extent*Math.hypot(t.rx,t.rz)
    assert.ok(site.clear(x,z,limit,limit+.07),'Path, approach or wall conflict '+pos)
    assert.ok(site.vacant(x,z,Math.max(t.rx,t.rz)-1e-5),'Measured stem conflict '+pos)
    assert.ok(!nearFixture(site,x,z,limit),'Bin or letterbox '+pos)
    assert.ok(!site.paved(x,z),'On paving '+pos)
    assert.ok(Math.abs(site.elevation(x,z)-t.y)<.01,'Detached from terrain '+pos)
  }
}
if(!args.length)assert.ok(stats.active>28&&seen.size>201&&stats.trees>110)
console.log('Street-facing hedges',stats,seen.size,'plants on',names.size,'roads')
