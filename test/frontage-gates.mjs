// Verify the registered photo positions through the complete street
// solver. The metre station refers to the cadastral chord, even if the
// walking approach crosses it at an angle.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {footStation} from '../src/auckland/streetscape-foot-gates.js'
import {nearSegment} from '../src/auckland/world.js'
import {boundaryRuns,frontageFixtures} from '../src/auckland/streetscape-fronts.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import data from '../src/auckland/streetscape-gate-data.js'

const observations=JSON.parse(readFileSync('scripts/auckland/gate-observations.json','utf8'))
assert.equal(atob(data).length,observations.length*5)
const {world,area}=district()
const names=new Set(),houses=new Set()
let checked=0,stepped=0
for(const [sheet,x,z] of observations){
  area(x,z,250)
  const b=new District(world,x-30,z-30,60,0,1)
  let matches=0
  for(const m of world.houses(x,z,68)){
    if(m.r[6]!==1&&m.r[6]!==2)continue
    const q=frontagePlan(b,m),station=q&&footStation(q)
    if(station===undefined)continue
    const g=q.lot.guide
    const a=g.ax+g.tx*station,c=g.az+g.tz*station
    if(Math.hypot(a-x,c-z)>.074)continue
    matches++
    assert.equal(footStation({...q,road:{...q.road,id:q.road.id+1}}),undefined,'stale approach')
    assert.equal(footStation({...q,unit:{}}),undefined,'shared court')
    assert.equal(q.foot.gateStation,station,m.id+' rejected')
    const p=q.foot
    const distance=(x,z)=>Math.sqrt(nearSegment(x,z,p.ax,p.az,p.bx,p.bz))
    assert(distance(a,c)<.002,m.id+' gate')
    assert(!trunkInPath(p.ax,p.az,p.bx,p.bz,p.half+.04,world),m.id+' trunk')
    if(q.entry){
      assert(distance(q.entry.x,q.entry.z)<.002,m.id+' entry')
      stepped++
    }
    if(q.drive){
      const d=q.drive
      for(let j=0;j<=100;j++){
        assert(distance(d.ax+(d.bx-d.ax)*j/100,d.az+(d.bz-d.az)*j/100)>=d.half+p.half-.041,m.id+' drive')
      }
    }
    for(const wall of boundaryRuns(b))
      assert(nearSegment(a,c,wall.ax,wall.az,wall.bx,wall.bz)>.54**2,m.id+' boundary')
    for(const f of frontageFixtures(b))
      assert(distance(f.x,f.z)>p.half+.7*f.r,m.id+' fixture')
    checked++
    names.add(q.road.name)
    houses.add(m.id)
  }
  assert.equal(matches,1,sheet+' unregistered at '+x+', '+z)
}
assert.equal(houses.size,observations.length)
console.log({checked,stepped,roads:names.size})
