// Regressions at the join between 1,200 m survey sheets and 60 m
// street blocks. Run scripts/auckland/footprint-audit.mjs for all pages.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {corners} from '../src/auckland/roofs.js'

const {world,area}=district()
const owners=(id,x,z,r)=>[...world.houses(x,z,r)].filter(m=>m.id===id)
for(const [id,x,z,key] of [
  [4034104,-1200,3647.9,'-2_3'], // Sandringham, east boundary
  [4043139,14400,10697.1,'11_8'], // Flat Bush, east boundary
  [3782134,937.55,-10800,'0_-10'], // Castor Bay, south boundary
  [3706265,-7104.05,6000,'-6_4'] // New Lynn, south boundary
]){
  area(x,z,510)
  const ox=60*Math.floor(x/60),oz=60*Math.floor(z/60)
  const matches=owners(id,ox+30,oz+30,30)
  assert.equal(matches.length,1,'Lost building '+id)
  const {s,r}=matches[0]
  assert.equal(s,world.tiles.get(key))
  assert.equal(owners(id,ox-30,oz+30,30).length,0,'Duplicate west of '+id)
  assert.equal(owners(id,ox+30,oz-30,30).length,0,'Duplicate north of '+id)

  // The active street mesh must contain wall/roof vertices, even when
  // the centre sits on the half-open west or north limit of its block.
  const b=new District(world,ox,oz,60,1,1)
  homes(b)
  const {parts}=b.finish()
  for(const [u,v] of corners(r[1],s)){
    assert.ok(parts.some(({i,p})=>i.some(k=>p[3*k+1]>r[2]*.1+1.1&&
      Math.abs(p[3*k]+ox-u)<.01&&Math.abs(p[3*k+2]+oz-v)<.01)),'Missing corner of '+id+' at '+[u,v])
  }
}

// A revised centre may lie west of its original page altogether.
area(1191.05,-589.2)
assert.equal(owners(-397298809,1191.05,-589.2,.05).length,1)

// The most distant Botany and airport vertices are both outside the
// former blanket 156 m search. Exercise lot and band query paths.
for(const [id,x,z] of [[4678834,14562.7,8709],[4139491,2041.8,16484]]){
  area(x,z,510)
  for(const r of [.18,2.4]){
    const matches=[...world.houses(x,z,r,true)].filter(q=>q.id===id)
    assert.equal(matches.length,1,'Missing overlap '+id)
  }
  assert.ok(world.blocked(x,z,.18,q=>q.id===id),'Walk-through wall '+id)
}
console.log('Street block ownership, mesh corners and collision lookups agree across survey seams')
