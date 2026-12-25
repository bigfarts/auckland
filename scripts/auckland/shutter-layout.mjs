// Compare the finished geometry independently of the aperture rays.
// A change to an inferred bay window can create a fresh collision
// volume even when the door and its landing remain exactly in place.
import assert from 'node:assert/strict'
import {District} from '../../src/auckland/batch.js'
import {homes} from '../../src/auckland/homes.js'
import {pathBounds} from '../../src/auckland/world.js'
import {frontageFixtures} from '../../src/auckland/streetscape-fronts.js'

export function shutterSite({area,get,world},key,id){
  const s=get(key)
  const r=s.b.find(row=>row[0]===id)
  assert(r,'Missing '+key+' '+id)
  const {x,z}=pathBounds(r[1],.1,s.x,s.z)
  area(x,z,108)
  const m=[...world.houses(x,z,1,true)].find(p=>p.id===id)
  assert(m,'Inactive '+key+' '+id)
  return {m,b:new District(world,x-.01,z-.01,.02,0,1)}
}

export function shutterLayout(world,m){
  const solids=[]
  let distant,fixtures
  for(const tier of [0,1,2]){
    const b=new District(world,m.x-.01,m.z-.01,.02,tier,1)
    if(!tier)fixtures=frontageFixtures(b,17)
    homes(b)
    const packet=b.finish()
    assert(packet.parts.length&&packet.parts.every(p=>p.p.every(Number.isFinite)))
    solids.push(packet.solids)
    if(tier===2)distant=packet.parts.map(({id,p,i})=>({id,p,i}))
  }
  return {solids,distant,fixtures}
}
