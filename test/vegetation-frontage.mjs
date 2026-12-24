// node test/vegetation-frontage.mjs [--all | --laser | i_j ...]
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
import {treeAxes} from '../src/auckland/vegetation-packet.js'
import {nearFixture,hedgeFaces} from '../src/auckland/vegetation-hedgerows.js'
import measured from '../src/auckland/streetscape-edge-data.js'
import rows from '../src/auckland/vegetation-frontage-data.js'
import screens from '../src/auckland/vegetation-screen-data.js'

// A clipped span exchanges width and depth when the next face is
// exposed. Its axes must remain inside the same clearance rectangle.
for(let seed=0;seed<128;seed++){
  const next=hedgeFaces(seed),yaw=.0831*seed,c=Math.cos(yaw),s=Math.sin(yaw)
  const m=new Float32Array(12)
  let last,older
  for(let i=0;i<24;i++){
    const face=next()
    assert.ok(face!==last&&face!==older)
    const q={yaw,face,key:seed,h:2,rx:.89,rz:.37,dx:0,dz:0}
    treeAxes(m,0,q,'hedge')
    assert.ok(Math.abs(m[0]*c-m[2]*s-.259*q.rx*Math.cos(face*Math.PI*.5))<1e-6)
    const span=Math.abs(m[0]*c-m[2]*s)+Math.abs(m[8]*c-m[10]*s)
    const depth=Math.abs(m[0]*s+m[2]*c)+Math.abs(m[8]*s+m[10]*c)
    assert.ok(Math.abs(span-.259*q.rx)<1e-6&&Math.abs(depth-.259*q.rz)<1e-6)
    older=last
    last=face
  }
}

const args=process.argv.slice(2)
const sample=['-1_-1','-1_2','0_1','4_3','1_-6','8_-1','9_3','-13_0']
const laserOnly=args.includes('--laser')
const keys=[...new Set([...Object.keys(rows),...Object.keys(screens),...Object.keys(measured)])]
const chosen=new Set(laserOnly?Object.keys(screens):args.includes('--all')?keys:args.length?args:sample)
const stats={sheets:keys.length,laser:0,returns:0,strips:0,uneven:0,screened:0,seams:0,metres:0,blocks:0,trees:0,active:0,leaves:0}
const cells=new Map()
for(const key of keys){
  const url=new URL('../Auckland-data/parcels/'+key+'.js',import.meta.url)
  const bytes=readFileSync(url,'utf8').split('"')[3]
  const parcels=gunzipSync(Buffer.from(bytes,'base64'))
  const [i,j]=key.split('_').map(Number)
  const s={parcels,i,j,x:i*1200,z:j*1200}
  const records=roadsideHedges(s)
  const count=records.filter(r=>r.laser).length
  const added=records.filter(r=>r.edge).length
  assert.equal(count*5,atob(screens[key]||'').length,key+' mismatched low return inventory')
  assert.equal((records.length-count-added)*5,atob(rows[key]||'').length,key+' mismatched parcel inventory')
  stats.laser+=count
  assert.equal(roadsideHedges(s),records)
  for(const {x,z,tx,tz,length,depth,height,shift,natural,screen,laser,edge} of records){
    assert.ok(length>(edge?4.4:5.24)&&length<51)
    assert.ok(depth>=1&&depth<2.3&&height>.95&&height<3.17&&Math.abs(shift)<=1.051)
    assert.ok(Math.abs(Math.hypot(tx,tz)-1)<1e-9)
    if(screen){
      assert.ok(height>screen+.25&&depth>1.59&&Math.abs(shift)>.299)
      stats.screened++
    }
    if(natural)stats.uneven++
    stats.strips++
    stats.metres+=length
    if(!chosen.has(key)||laserOnly&&!laser)continue
    const half=length*.5,dx=1.39+half*Math.abs(tx),dz=1.39+half*Math.abs(tz)
    for(let a=Math.floor((x-dx)/60);a<=Math.floor((x+dx)/60);a++)
      for(let c=Math.floor((z-dz)/60);c<=Math.floor((z+dz)/60);c++)
        cells.set(a*65536+c,[a*60,c*60])
  }
}
stats.metres=Math.round(stats.metres)
assert.ok(stats.sheets>850&&stats.strips>13000&&stats.metres>120000)
assert.ok(stats.uneven>6000&&stats.screened>90)

// Include the extremal leaf edges on all levels in the route test.
// Hedge instances allow quarter turns, requiring bounds for both axes.
const bounds=new Map()
for(const [form,max] of [['hedge',1.107],['karamu',.947],['hebe',1.107],['griselinia',1.163]]){
  let extent=0
  for(let lod=0;lod<3;lod++)for(const [g,id] of plant(form,lod)){
    if(lod)assert.match(id,/^tree(?:Flax|Garden)[12]$/,'Bank material required')
    const p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const x=Math.abs(p.getX(i)),z=Math.abs(p.getZ(i))
      extent=Math.max(extent,.259*(form==='hedge'?Math.max(x,z):Math.hypot(x,z)))
      stats.leaves++
    }
  }
  assert.ok(extent<max&&extent>(form==='hedge'?.995:.89),form+' footprint changed')
  bounds.set(form,extent)
}
const {world,area}=district()
const names=new Set(),seen=new Set()
let tile
for(const [a,c] of cells.values()){
  const i=Math.floor(a/1200),j=Math.floor(c/1200),id=i+'_'+j
  if(tile!==id){area(i*1200+600,j*1200+600,809);tile=id}
  const b=new District(world,a,c,60,0,1)
  treesIn(b)
  stats.blocks++
  const hedge=b.crowns.filter(t=>t.frontage&&(!laserOnly||t.screenReturn))
  if(!hedge.length)continue
  stats.active++
  const site=new PlantingSite(b)
  const present=new Set(b.crowns.filter(t=>!t.frontage).map(t=>t.key))
  for(const t of resolvedTrees(site)){
    if(t.mast)continue
    assert.ok(present.has(t.key),'Lost measured tree '+[t.x,t.z,t.key])
    stats.trees++
  }
  let seamChecked=false
  for(const t of hedge){
    const x=t.x+a,z=t.z+c
    const pos=x.toFixed(3)+','+z.toFixed(3)
    assert.ok(!seen.has(pos),'Duplicate position '+pos)
    seen.add(pos)
    if(t.screenReturn){
      stats.returns++
      // No inferred low plant centred inside a measured hedge.
      const tx=Math.cos(t.yaw),tz=-Math.sin(t.yaw)
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
        const u=1.107*i*t.rx,v=1.107*j*t.rz
        assert.ok(!site.paved(x+u*tx-v*tz,z+u*tz+v*tx),'Hedge on forecourt '+pos)
      }
      for(const q of b.crowns){
        if(q===t||q.balcony||q.h>3.5)continue
        const u=q.x-t.x,v=q.z-t.z
        assert.ok(Math.abs(u*tx+v*tz)>t.rx||Math.abs(v*tx-u*tz)>t.rz,'Overlap at '+pos)
      }
    }
    names.add(world.roadAt(x,z,19,r=>r.k>=3&&r.k<=8)?.road.name)
    assert.ok(bounds.has(t.form),'Unknown frontage form '+t.form)
    const limit=bounds.get(t.form)*(t.form==='hedge'?Math.hypot(t.rx,t.rz):Math.max(t.rx,t.rz))
    assert.ok(site.clear(x,z,limit,limit+.07),'Path, approach or wall conflict '+pos)
    assert.ok(site.vacant(x,z,Math.max(t.rx,t.rz)-1e-5),'Measured stem conflict '+pos)
    assert.ok(!nearFixture(site,x,z,limit),'Bin or letterbox '+pos)
    assert.ok(!site.paved(x,z),'On paving '+pos)
    assert.ok(Math.abs(site.elevation(x,z)-t.y)<.01,'Detached from terrain '+pos)
    // Put a near-edge shrub into the middle of a distant block.
    // Its measured centre and height must survive both changes.
    if(!seamChecked&&stats.seams<16&&Math.max(Math.abs(t.x-30),Math.abs(t.z-30))>28.5){
      const dx=t.x<1.5?-30:t.x>58.5?30:0
      const dz=t.z<1.5?-30:t.z>58.5?30:0
      const other=new District(world,a+dx,c+dz,60,2,1)
      treesIn(other)
      const same=other.crowns.find(u=>u.frontage&&u.key===t.key&&u.form===t.form)
      assert.ok(same&&Math.hypot(same.x+dx-t.x,same.z+dz-t.z,same.h-t.h)<1e-5,
        'Shifted across a tile or distance boundary '+pos)
      assert.equal(same.face,t.face,'Face changed across a seam '+pos)
      stats.seams++
      seamChecked=true
    }
  }
}
if(laserOnly)assert.ok(stats.laser>100&&stats.returns>100&&stats.active>20&&stats.seams>0)
if(!args.length)assert.ok(stats.active>28&&seen.size>201&&stats.trees>110&&stats.seams>0)
console.log('Street-facing hedges',stats,seen.size,'plants on',names.size,'roads')
