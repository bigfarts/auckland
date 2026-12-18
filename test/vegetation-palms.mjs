// node test/vegetation-palms.mjs
// Exercise every surveyed group through the same cell boundaries as the
// near renderer. The sparse skyline patch consumes correctedTrees too.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {registeredPalms,palmPeak} from '../src/auckland/vegetation-palms.js'
import {palmSites,superseded} from '../src/auckland/vegetation-palm-survey.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {candidates} from '../src/auckland/vegetation-species.js'

const {world,area}=district(),blocks=new Set(),seen=new Set(),tall=new Set()
const counts=[0,0,0,0]
const cover=(x,z)=>blocks.add(Math.floor(x/60)+','+Math.floor(z/60))
for(const [x,z,h,r,dx,dz,date,source,light] of palmSites){
  assert([x,z,h,r,dx,dz,date,source,light].every(Number.isInteger))
  assert(source>=1&&source<=3&&light>=0&&light<16&&(date===0||date===1))
  assert(h>=100&&h<=300&&r>=115&&r<=510&&Math.hypot(dx,dz)<404)
  counts[source]++
  cover(x*.01,z*.01)
}
for(const [x,z,h] of superseded){
  const t={x:x+.5,z:z+.5,h:h*.2}
  assert(palmPeak(t)&&!palmPeak({...t,h:t.h+.2})&&!palmPeak({...t,x:t.x+.5}))
  cover(t.x,t.z)
}
let planted=0,owned=0,peaks=0
for(const id of blocks){
  const [i,j]=id.split(',').map(Number)
  const x=i*60,z=j*60
  area(x+30,z+30,132)
  const b=new District(world,x,z,60,2,1)
  const local=new Map([...registeredPalms(b,30)].map(t=>[t.key,t]))
  const rendered=[...correctedTrees(b)]
  const parents=new Set([...candidates(b)].filter(t=>t.palmSource).map(t=>t.key))
  assert.deepEqual(parents,new Set(local.keys()),id+' lost a palm in the candidate stage')
  for(const key of local.keys()){
    assert(!seen.has(key),id+' duplicate palm or key')
    seen.add(key)
  }
  for(const t of world.trees(b.cx,b.cz,30))if(palmPeak(t))peaks++
  for(const t of rendered)if(t.palmSource){
    const q=local.get(t.key)
    assert(q,id+' shifted owner')
    const move=Math.hypot(t.x-q.x,t.z-q.z)
    assert(move<=2.841,id+' large placement shift')
    assert(!world.blocked(t.x,t.z,.27),id+' palm inside footprint')
    const road=world.roadAt(t.x,t.z,4,r=>r.k<8&&!(r.flags&6))
    assert(!road||road.d>=road.road.half-.15,id+' palm inside carriageway')
    assert(t.kind===4&&Number.isFinite(t.y)&&Math.hypot(t.dx,t.dz)<=t.h*.0681)
    tall.add(t.form)
    planted++
    if(move<.04)owned++
    for(const other of rendered)if(other!==t&&other.h>t.h*.69)
      assert(Math.hypot(other.x-t.x,other.z-t.z)>1.36,id+' duplicated high crown')
  }
}
assert.equal(seen.size,palmSites.length)
assert.equal(peaks,superseded.length)
assert(counts.slice(1).every(v=>v>20))
assert.deepEqual(tall,new Set(['palm','fan','fanTall']))
assert(planted>.95*palmSites.length&&owned>.61*planted)
console.log(planted,'palms after clearance,',owned,'at source position,',peaks,'former peaks,',blocks.size,'blocks')
