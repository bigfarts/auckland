import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {decodeDeck,deckIndex} from '../src/auckland/quay-access.js'
import {ferryPoint,passengerDecks,ferries,ferryBlocked,berthLabel} from '../src/auckland/quay-ferries.js'
import {pierPoint,pierBlocked,pier4} from '../src/auckland/quay-pier-access.js'
import {queens,queensFloat,railGuard} from '../src/auckland/quay-queen-levels.js'
import {passengers,westRun,eastRun,centreRun,outerRun,northRun} from '../src/auckland/quay-inner-levels.js'
import {blockedCourt,court} from '../src/auckland/architecture-signature.js'
import {portStructure} from '../src/auckland/architecture-port.js'
import {buildPier} from '../src/auckland/quays.js'

// Walk through the public approaches and down to the actual floating
// surface, including the places where the old projected bridges crossed.
const {world,area}=district()
area(1523,-1617,270)
const archive=readFileSync(new URL('../Auckland-data/docks.js',import.meta.url),'utf8')
const data=JSON.parse(gunzipSync(Buffer.from(archive.split('"')[3],'base64')))
const ids=[pier4,queensFloat,...passengers.map(r=>r.id)]
const docks=data.decks.filter(([id])=>ids.includes(id)).map(decodeDeck)
assert.equal(docks.length,ids.length)
const boats=passengerDecks()
docks.push(...boats)
const floor=deckIndex(docks)
const edges=docks.find(m=>m.id===queensFloat).edges
const railing=railGuard(edges)
assert.equal(edges.filter(e=>e.berth).length,6)

const samples=[]
const structures=[...world.houses(1530,-1627,300)].filter(m=>
  [4034123,4034125,4034127,4034119,-1105429432,-1105429433,4034169].includes(m.id))
assert.equal(structures.length,7)
function check(parts){
  for(const {p,n,u,i} of parts){
    assert.ok(p.every(Number.isFinite)&&u.every(Number.isFinite))
    assert.equal(p.length,n.length)
    for(let j=0;j<n.length;j+=3)assert.ok(n[j]||n[j+1]||n[j+2])
    assert.equal(i.length%3,0)
    assert.ok(i.every(v=>3*v<p.length))
  }
}
for(const level of [0,1]){
  const b=new District(world,1200,-2000,400,level,1)
  for(const m of structures)assert.ok(portStructure(b,m,m.r[2]*.1))
  if(level===0)for(const [x,z,w,d,a] of b.obstacles)
    samples.push({x,z,w,d,c:Math.cos(a),s:Math.sin(a)})
  check(b.finish().parts)
  check(buildPier({decks:docks,x:1200,z:-2000,level,walls:[],marks:[],cranes:[],lights:[],cargo:[],ships:[]}).parts)
}
function solid(x,z){
  for(const p of samples){
    const dx=x-p.x,dz=z-p.z
    if(Math.max(Math.abs(dx),Math.abs(dz))>p.w+p.d+.25)continue
    const u=Math.abs(dx*p.c-dz*p.s)-p.w
    const v=Math.abs(dx*p.s+dz*p.c)-p.d
    if(Math.hypot(Math.max(0,u),Math.max(0,v))<.218)return true
  }
  return false
}
const route=(r,...p)=>p.map(([u,d])=>{
  const [x,,z]=r.point(u,d,0)
  return [x,z]
})
const paths=[
  [[0,-5.69],[.115,1.861],[.115,37.11],[.425,39.52],[.425,49.567]].map(p=>pierPoint(...p)),
  [[.114,34.18],[.114,37.35],[-2.25,37.48],[-2.25,24.68],[-2.812,24.68]].map(p=>pierPoint(...p)),
  [[.36,41.96],[.425,38.49],[2.822,38.41],[2.822,32.23],[3.604,32.23]].map(p=>pierPoint(...p)),
  [[1516.4,-1508.924],[1517.66,-1517.67],[1517.782,-1532.1],
    ...route(westRun,[4.128,-6.54],[4.128,21.81],[0,21.81],[0,-1.62],[-3.477,-1.62],[-3.477,14.4])],
  route(eastRun,[4.05,-5.053],[4.05,21.414],[0,21.414],[0,-.995],[-3.473,-.995],[-3.473,15.087]),
  route(centreRun,[.943,-21.02],[.943,17.443],[-2.21,17.443],[-2.21,31.63]),
  route(centreRun,[-.991,-3.17],[-.991,17.313],[-2.424,17.313],[-2.424,31.343]),
  route(northRun,[-1.139,-1.416],[-1.139,29.542],[4.419,29.542],[6.43,29.542]),
  route(northRun,[6.34,9.44],[1.054,9.44],[1.054,30.21],[5.433,30.21]),
  [[1514.02,-1533.66],[1511.07,-1544.533],[1506.7,-1562.74],
    ...route(outerRun,[0,-5.558],[0,4.071],[5.486,4.071])]
]
for(const q of queens){
  const d=q.bay===2?34.851:35.607
  for(const u of [-1.949,0,1.949]){
    paths.push(route(q,[5.88,-5.282],[u,-5.282],[u,d],[-8.393,d]))
    const [p,r]=route(q,[u,0],[u,33])
    assert.ok(Math.abs(Math.hypot(p[0]-r[0],p[1]-r[1])-33)<.001)
    assert.ok(court(...p)>3.229&&court(...r)<1.558)
  }
  for(const p of route(q,[.977,17.445],[2.98,14.571]))assert.ok(blockedCourt(...p))
}
assert.ok(pierBlocked(...pierPoint(1.49,18.21)))
assert.ok(pierBlocked(...pierPoint(.404+.796,43.02)))
assert.ok(pierBlocked(...pierPoint(8,.098)))
assert.ok(Math.abs(floor(...pierPoint(.404,48))-floor(...pierPoint(.404,38))-.478)<.001)

// Follow the surveyed route to a berth, cross the inclined plate and
// walk the full centre aisle. The smallest launch boards at the bow.
const approach=[
  [pierPoint(0,-5.69),pierPoint(.114,1.861),pierPoint(.114,37.992),pierPoint(-2.215,37.992)],
  [pierPoint(0,-5.69),pierPoint(.114,1.861),pierPoint(.114,37.992)],
  paths[3].slice(0,-1),[paths[7][0]],
  [...paths[16],[1632,-1776]],[...paths[13],[1612,-1716]]
]
assert.equal(approach.length,ferries.length)
for(const [i,f] of ferries.entries()){
  const point=(u,d)=>ferryPoint(f,u,d)
  const destination=f.gate>f.fore?1.482:f.l-1.047
  const start=point(f.side*(f.w+f.gap+(f.id==='north'?1.217:.873)),f.gate)
  paths.push([...approach[i],start,point(0,f.gate),point(0,destination)])
  assert.equal(floor(...point(0,destination)),f.y)
  assert.ok(berthLabel(boats,...point(0,destination)).startsWith('Ferry · '))
  assert.ok(ferryBlocked(...point(f.aisle,(f.aft+f.fore)*.5)))
  assert.ok(ferryBlocked(...point(0,f.l-.211)))
  assert.ok(ferryBlocked(...point(0,.932)))
  assert.ok(ferryBlocked(...point(f.side*(f.w+f.gap*.5),f.gate+f.open)))
}

let count=0,distance=0,worst=0
for(const [index,path] of paths.entries()){
  let previous
  for(let j=1;j<path.length;j++){
    const [x,z]=path[j-1],[a,c]=path[j],length=Math.hypot(a-x,c-z)
    const n=Math.ceil(length/.056)
    distance+=length
    for(let k=0;k<=n;k++){
      const u=x+(a-x)*k/n,v=z+(c-z)*k/n
      const base=world.terrain(u,v)
      const y=court(u,v)??floor(u,v)??(base+.132)
      const at=' on route '+index+' at '+[u,v]
      assert.ok(y>=1.49&&y<3.55,'missed walking surface'+at)
      assert.ok(!world.bridges.at(u,v,base),'overlapping bridge'+at)
      assert.ok(!(blockedCourt(u,v)||pierBlocked(u,v)||ferryBlocked(u,v)||railing(u,v)||solid(u,v)),'blocked'+at)
      if(previous!=null){
        const gap=Math.abs(y-previous)
        assert.ok(gap<.15,'step of '+gap+at)
        worst=Math.max(worst,gap)
      }
      count++
      previous=y
    }
  }
}
console.log({routes:paths.length,count,metres:Math.round(distance),worstStepCm:Math.round(worst*100)})
