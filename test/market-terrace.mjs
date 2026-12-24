// Supplement public-pavilions' full worker walk with width, planting
// and furniture measurements tied to the actual rendered coordinates.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {marketTerrace} from '../src/auckland/architecture-market-terrace.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {terracePoint,terracePots,terracePalms,soil} from '../src/auckland/market-planters.js'

const {world,area,get}=district()
area(1128.3,-1480.8,235)
let feet=0,checks=0
class Probe extends District{
  pipe(a,c,r,...rest){
    if(r===.017&&c[1]===.438){
      const p=this.worldPoint(...a)
      assert(Math.abs(groundAt(this,p.x,p.z)-p.y-.014)<1e-6)
      feet++
    }
    super.pipe(a,c,r,...rest)
  }
}
const tile=level=>new Probe(world,1080,-1500,60,level,1)
const clearance=(a,x,z)=>{
  const [u,v,w,d,yaw]=a,c=Math.cos(yaw),s=Math.sin(yaw)
  const dx=Math.abs((x-u)*c-(z-v)*s)-w
  const dz=Math.abs((x-u)*s+(z-v)*c)-d
  return Math.hypot(Math.max(0,dx),Math.max(0,dz))
}
for(const level of [0,1]){
  const b=tile(level)
  marketTerrace(b)
  const solids=b.obstacles
  assert.equal(solids.length,27)
  assert.equal(solids.filter(q=>Math.abs(q[3]-.8775)<1e-7).length,9)
  for(const [u,v] of [[1.09,6.95],[3.51,6.95]])assert(solids.some(q=>!clearance(q,...terracePoint(u,v))))
  const stems=[...correctedTrees(b)]
  for(const [u,v] of terracePots){
    const [x,z]=terracePoint(u,v)
    assert(solids.some(q=>!clearance(q,x,z)))
    const nearby=stems.filter(t=>Math.hypot(t.x-x,t.z-z)<.52)
    assert.equal(nearby.length,1)
    const [palm]=nearby
    assert.equal(palm.form,'nikauYoung')
    assert(Math.abs(palm.y-groundAt(b,x,z)-soil+.031)<1e-5)
  }
  function clear(u,v){
    const [x,z]=terracePoint(u,v)
    for(const q of solids)assert(clearance(q,x,z)>.201)
    checks++
  }
  for(const u of [-1.75,6.42]){
    for(let v=3;v<13.4;v+=.125)for(let k=-8;k<=8;k++)clear(u+k*.125,v)
  }
  for(let u=-1.75;u<6.45;u+=.125)for(let k=-4;k<=4;k++)clear(u,9.99+k*.125)
}
assert.equal(feet,144)
for(const id of [4034183,4034185]){
  const s=get('0_-2')
  const site={block:tile(0),world:{at:()=>({...s,b:s.b.filter(q=>q[0]!==id)})}}
  assert.deepEqual([...terracePalms(site,30)],[])
}
console.log('Market Square terrace, feet, two-exit width probes',feet,checks)
