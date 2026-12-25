// Trace the actual near and middle forest jobs on registered lawns.
// Keep the gate and the path clearances active during both builds.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {treesIn} from '../src/auckland/forest.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'

const {world,area}=district()
const examples=[
  [3762896,-8344,4473],   // Blythe Place
  [3851759,2411,-26267],  // Tindalls Bay Road
  [4235736,11932,18476],  // Jutland Road
  [1019041,-2978,43489],  // Churchill Terrace
  [4084476,8279,10998]    // Beatty Street, no path border
]
let checked=0,removed=0
for(const [id,x,z] of examples){
  area(x,z,205)
  const m=[...world.houses(x,z,48)].find(m=>m.id===id)
  const p=frontagePlan(new District(world,x-17,z-17,34,0,1),m).foot
  assert(p.lawnStart!=null)
  const {ax,az,bx,bz,lawnStart}=p
  const ox=(ax+bx)*.5-14,oz=(az+bz)*.5-14
  const len=Math.hypot(bx-ax,bz-az),tx=(bx-ax)/len,tz=(bz-az)/len
  function pathBorder(t){
    const u=t.x+ox-ax,v=t.z+oz-az
    const station=tx*u+tz*v,gap=Math.abs(tz*u-tx*v)-p.half
    return ['flax','iris','sedge'].includes(t.form)&&station>=2.829&&
      station<Math.min(len-1.52,8.6)&&Math.abs(gap-.53)<.00001
  }
  for(const level of [0,1]){
    const before=new District(world,ox,oz,28,level,1)
    const now=new District(world,ox,oz,28,level,1)
    delete p.lawnStart
    try{treesIn(before)}finally{p.lawnStart=lawnStart}
    treesIn(now)
    const row=before.crowns.filter(pathBorder)
    if(id===4084476)assert.deepEqual(now.crowns,before.crowns)
    else assert(row.length>=3)
    assert(!now.crowns.some(pathBorder))
    // A separate corner or window bed can occupy a newly free spot.
    // Unrelated plants, measured crowns and collision solids must stay.
    const active=new Set(now.crowns.map(t=>t.key))
    for(const t of before.crowns)if(!pathBorder(t))assert(active.has(t.key))
    assert.deepEqual(now.obstacles,before.obstacles)
    checked++
    removed+=row.length
  }
}
console.log({checked,removed})
