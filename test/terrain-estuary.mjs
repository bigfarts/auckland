// The 2020 seaward walking bridge and the old Tāmaki Drive span sit
// side-by-side. Measure the real mesh at the walking, cycling, road and
// water heights, including the collision margin used by Region.blocked.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {District} from '../src/auckland/batch.js'
import {bridgeMeshes} from '../src/auckland/bridges.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {estuaryPoint as pt} from '../src/auckland/terrain-estuary.js'

const {world,area}=district()
area(3945,-681,230)
const ways=world.bridges
assert.deepEqual(ways.estuary.slice(1).map(r=>r.id),[15089904,294439938,1054981704,294269270])
let tested=0,barriers=0,maxStep=0,error=0,clearance=Infinity
for(const level of [0,1,2]){
  const b=new District(world,3900,-720,60,level,1)
  bridgeMeshes(b)
  const sample=districtHeights([b])
  const mesh=b.batches.get('bridgeRoad')
  assert.equal(mesh.lining.length,mesh.p.length*4/3)
  const ray=(u,v,low,high)=>{
    let found=false
    sample(...pt(u,v),(material,h)=>{if(h>low&&h<high)found=true})
    return found
  }
  for(const [v,id] of [[-9.023,2],[-8.1,2],[-7.184,2],[-5.1,1],[-2.103,1],[-.56,1],[1.22,1],
    [4.695,1],[5.955,3],[6.825,3],[7.943,3],[8.141,3],[10.091,4],[10.964,4],[11.912,4]]){
    const direction=id===2||id===4?1:-1
    let prior=null
    for(let i=0;i<=471;i++){
      const u=24+direction*(i*.163-38)
      const side=id===4?v+.112*Math.max(0,Math.abs(u-24)-30):v
      const [x,z]=pt(u,side),g=world.terrain(x,z)
      const deck=ways.at(x,z,g,prior)
      const street=world.roadAt(x,z,14,r=>r.k<=9&&!(r.flags&6))
      const y=deck?deck.height+.052:street&&street.d<street.road.half?g:g+.132
      if(prior!=null){
        const step=Math.abs(prior-y)
        maxStep=Math.max(maxStep,step)
        assert.ok(step<.127,'Step at '+[level,u,v,prior,y])
      }
      prior=y
      if(u< -4.29||u>53.69)continue
      assert.ok(deck&&deck.route.estuary===id,'Wrong span at '+[level,u,v])
      assert.ok(!deck.walk||Math.abs(deck.off)<=deck.radius-.224,'Guard blocks '+[u,v])
      const room=y-groundAt(b,x,z)
      clearance=Math.min(clearance,room)
      assert.ok(room>-.017,'Bank clipping through deck at '+[u,v,room,level])
      if(level||i%3)continue
      let nearest=Infinity
      sample(x,z,(material,h)=>{
        const rise=h-y
        assert.ok(rise<.045||rise>2.1,'Obstacle at '+[u,v,rise,material])
        nearest=Math.min(nearest,Math.abs(rise))
      })
      assert.ok(nearest<.013,'Unsupported '+[u,v,nearest])
      error=Math.max(error,nearest)
      tested++
    }
  }
  if(level)continue
  for(let u=1;u<47.8;u+=.771){
    const [x,z]=pt(u,9.096)
    assert.equal(ways.at(x,z,-1,3.7),null,'Filled the seaward gap')
    // The common abutment supports both slabs at each bank.
    assert.ok(!ray(u,9.096,u<2||u>47?2.6:1.87,4.95),'Seaward gap visually filled')
    assert.equal(ways.at(...pt(u,1.07),-1,.37),null,'Grabbed the main bridge from below')
    assert.equal(ways.at(...pt(u,10.71),-1,.37),null,'Grabbed the footbridge from below')
    for(const v of [-9.805,8.77,9.417,12.55]){
      const guard=ways.at(...pt(u,v),-1,3.7)
      assert.ok(guard.walk&&Math.abs(guard.off)>guard.radius-.224)
      assert.ok(ray(u,v,4.38,4.989),'Missing cap '+[u,v])
      barriers++
    }
  }
}
// Independent class 17 section medians, not centreline road guesses.
for(const [u,v,y] of [[9,-8.3,3.634],[12,-.51,3.61],[17,7.08,3.675],
  [25,10.96,3.754],[31,-4.08,3.534],[35,7.12,3.664],[39,11.08,3.687]]){
  const p=ways.at(...pt(u,v),-1)
  assert.ok(Math.abs(p.height+.052-y)<.041)
}
console.log('Point Resolution Estuary',{tested,barriers,maxStep,error,clearance})
