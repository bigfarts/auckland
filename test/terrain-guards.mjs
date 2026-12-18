// A road width can include the sidewalk. A broad proximity search
// can then suppress the outer guard as though it were the inner one.
// Query the actual upper handrail, including the clipping at Mt Albert.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {District} from '../src/auckland/batch.js'
import {bridgeMeshes} from '../src/auckland/bridges.js'
import {landingRail} from '../src/auckland/terrain-landings.js'
const {world,area}=district()
const {bridges}=world
const ways=new Map()
const cases=new Map([
  [1122814565,1], // Ōrere Point
  [1561483506,1],[1510372592,1], // Massey Road
  [964808199,-1],[964808200,-1], // Northcote Road
  [1222393465,1],[1225302220,1],[1225302221,1], // Carrington Road
  [717822410,1], // Symonds Street
  [1211359732,1] // Alderman Drive
])
for(const list of bridges.owners.values())for(const s of list){
  if(!cases.has(s.route.id))continue
  if(!ways.has(s.route.id))ways.set(s.route.id,[])
  ways.get(s.route.id).push(s)
}
assert.equal(ways.size,cases.size)
let outside=0,inside=0,open=0,length=0
for(const [id,segments] of ways){
  const side=cases.get(id)
  const blocks=new Map()
  for(const s of segments){
    const i=Math.floor(s.x/60),j=Math.floor(s.z/60),key=i*32768+j
    if(blocks.has(key))continue
    area(s.x,s.z,130)
    const b=new District(world,i*60,j*60,60,0,1)
    bridgeMeshes(b)
    blocks.set(key,b)
  }
  const hit=districtHeights([...blocks.values()])
  for(const s of segments){
    const {a,b,route}=s
    const rim=landingRail(s,side)
    for(const t of [.21,.49,.77])for(const sign of [1,-1]){
      const d=side*sign*(route.half+.04-.069)
      const x=a.x+(b.x-a.x)*t+(a.nx+(b.nx-a.nx)*t)*d
      const z=a.z+(b.z-a.z)*t+(a.nz+(b.nz-a.nz)*t)*d
      const top=a.y+(b.y-a.y)*t+.052+1.183
      let rail=false
      hit(x,z,(name,y)=>{if(name==='metal'&&Math.abs(y-top)<.05)rail=true})
      const u=a.len+s.d*t
      const cut=!rim||u<1.88&&id===1225302220||u>6.17&&u<9&&id===1225302221
      // At-grade lead-ins have no exposed drop. The detached ends
      // can have two rails until the path actually meets the roadway.
      if(top-1.235-world.terrain(x,z)<.736||sign<0&&
        (side>0?!s.sharedRight:!s.sharedLeft))continue
      const expected=sign>0&&id!==964808200&&!cut
      assert.equal(rail,expected,'Railing at '+[id,u,x,z,sign])
      if(expected){outside++;length+=s.d/3}
      else if(sign<0)inside++
      else open++
    }
  }
}
assert.ok(outside>=265&&inside>=287&&open>=26&&length>432)
console.log({outside,inside,open,length})
