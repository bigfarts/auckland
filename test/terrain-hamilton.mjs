// Hamilton Road sidewalk, two return landings, final descent to sand.
// Include the raised skin of the coarser terrain triangles and test the
// actual stream collision index instead of the centre line alone.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {District} from '../src/auckland/batch.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {walkFloor,promenadeName} from '../src/auckland/coastal-boardwalk-level.js'
import {hamiltonSteps} from '../src/auckland/coastal-hamilton.js'
import {beachStairs,beachCorners} from '../src/auckland/coastal-hamilton-level.js'

const {world,area}=district()
area(-1132,-1811,245)
const eye={x:0,y:0,z:0}
const path=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),view:{camera:{position:eye}},
  gardenSteps:{at:()=>-Infinity,rebuild(){}},stats:{compile:0},ready:[],reindex:true,groups:new Map()
})
assert.equal(promenadeName(-1131.89,-1811),'Hamilton Beach Reserve')
assert.equal(beachStairs.reduce((n,s)=>n+s.n,0),44)
let tested=0,minimum=Infinity,peak=0,walked=0
for(const level of [0,1,2]){
  const b=new District(world,-1140,-1860,60,level,1)
  hamiltonSteps(b)
  const sample=districtHeights([b])
  if(!level){
    path.groups.set(0,{solids:b.obstacles})
    path.apply(1)
    assert(path.obstacles.size>0)
  }
  function test(x,z){
    const deck=walkFloor(x,z)
    const clearance=deck-groundAt(b,x,z)-.132
    assert(clearance>.025,'Terrain covers tread '+[x,z,level,clearance])
    minimum=Math.min(minimum,clearance)
    let supported=false
    sample(x,z,(name,y)=>{
      if(Math.abs(y-deck)<.008)supported=true
      assert(y-deck<.192||y-deck>2.07,'Obstruction '+[x,z,y,level,name])
    })
    assert(supported,'No supporting tread at '+[x,z,level])
    tested++
  }
  for(const s of beachStairs)for(const v of [-.69,-.33,0,.33,.69]){
    const n=Math.ceil(s.len*19)
    for(let j=0;j<n;j++)test(...s.at((j+.5)/n,v))
  }
  for(const [x,z] of beachCorners)
    for(const u of [-.64,0,.64])for(const v of [-.64,0,.64])test(x+u,z+v)
}

for(const lane of [-.28,0,.28]){
  const points=[[-1119.7,-1807.5],[-1120.35,-1807.5],[-1131.89,-1808.5],[-1131.89,-1816.49],[-1134.981,-1816.49],[-1137.5,-1816.49]]
    .map(([x,z],i)=>[x+(i===2||i===3?lane:0),z+lane])
  for(const chain of [points,[...points].reverse()]){
    let previous=null
    for(let i=1;i<chain.length;i++){
      const [x,z]=chain[i-1],[u,v]=chain[i]
      const n=Math.ceil(Math.hypot(u-x,v-z)*14)
      for(let j=0;j<=n;j++){
        const [a,c]=toVilla(x+(u-x)*j/n,z+(v-z)*j/n)
        const floor=path.floor(a,c,previous)
        if(previous!=null){
          assert(!path.blocked(a,c,previous),'Barred step at '+[a,c,lane])
          peak=Math.max(peak,Math.abs(floor-previous))
        }
        eye.x=a;eye.z=c;eye.y=floor+1.67
        previous=floor
        walked++
      }
    }
    assert(chain===points?previous+home.alt<1.66:previous+home.alt>9.72)
  }
}
assert(peak<.196)
console.log({tested,walked,minimum:+minimum.toFixed(3),peak:+peak.toFixed(3)})
