// node test/shop-fences.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {propertySpans,boundaries} from '../src/auckland/streetscape-fronts.js'
import {lotLines} from '../src/auckland/streetscape-lot-lines.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {shopGaps} from '../src/auckland/streetscape-shop-gaps.js'

const {world,area}=district()
const stats={keys:0,openings:0,clipped:0,tails:0,measured:0}
function source(x,z,size,level){
  area(x,z,281)
  const b=new District(world,Math.floor(x/size)*size,Math.floor(z/size)*size,size,level,1)
  const all=survey(b,31),paths=accessPaths(b,15)
  const spans=()=>[...propertySpans(b,all,paths)]
  return {b,all,spans}
}
const entries=[...shopGaps]
for(const [key,row] of entries){
  const ix=Math.round(key/8388608)
  const x=ix/40,z=(key-ix*8388608)/40
  const {b,spans}=source(x,z,60,0)
  const lines=[...lotLines(world,b.cx,b.cz,30,1)]
  const p=lines.find(p=>Math.abs(p.x-x)+Math.abs(p.z-z)<.001)
  assert(p&&p.k===2&&!p.height)
  assert.equal(row[0],Math.round((p.bx-p.ax)*20))
  assert.equal(row[1],Math.round((p.bz-p.az)*20))
  assert(!(row.length%2)&&row.length>=4)
  const after=spans()
  shopGaps.delete(key)
  const before=spans()
  shopGaps.set(key,row)
  const other=({p:q})=>q!==p
  assert.deepEqual(after.filter(other),before.filter(other))
  stats.measured+=after.filter(s=>s.p.k===3).length
  const older=before.filter(s=>s.p===p),kept=after.filter(s=>s.p===p)
  for(const s of kept){
    assert(older.some(a=>s.l>=a.l-.001&&s.r<=a.r+.001),'new disconnected panel')
    stats.tails++
  }
  for(let i=2;i<row.length;i+=2){
    const l=row[i]*.01,r=row[i+1]*.01
    assert(r>l&&l>=-p.length*.5-.006&&r<=p.length*.5+.006)
    const crosses=s=>s.l<r-.001&&s.r>l+.001
    assert(!kept.some(crosses))
    if(older.some(crosses))stats.clipped++
    stats.openings++
  }
  stats.keys++
}

// Recesses on the two Eden View wings are a continuous shopfront at
// street level. Check the collision volumes as well as the generator.
for(const [x,z] of [[-125.4,2860.475],[-120.825,2838.95]]){
  for(const [size,level] of [[60,0],[120,1],[120,2]]){
    const {b,all,spans}=source(x,z,size,level)
    const p=[...lotLines(world,b.cx,b.cz,size*.5,1)].find(p=>Math.hypot(x-p.x,z-p.z)<.001)
    assert(p&&!spans().some(s=>s.p===p))
    if(level===2)continue
    boundaries(b,all)
    for(let a=.2;a<p.length;a+=.175){
      const u=p.ax+p.tx*a,v=p.az+p.tz*a
      for(const [cx,cz,w,d,yaw] of b.obstacles){
        const dx=u-cx,dz=v-cz,h=Math.sin(yaw),k=Math.cos(yaw)
        assert(Math.abs(dx*k-dz*h)>w+.09||Math.abs(dx*h+dz*k)>d+.09,
          'panel remains at '+[u,v])
      }
    }
    // A measured replacement at identical coordinates takes priority.
    p.k=3
    p.height=1.61
    assert(spans().some(s=>s.p===p))
    p.k=2
    p.height=0
    // A line sharing a midpoint but not both endpoints also survives.
    p.ax+=.05
    p.bx-=.05
    assert(spans().some(s=>s.p===p))
    p.ax-=.05
    p.bx+=.05
  }
}
assert(stats.measured>0&&stats.clipped>0&&stats.tails>0)
console.log(stats)
