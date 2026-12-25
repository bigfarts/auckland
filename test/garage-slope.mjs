// The paved ground must stay below the concrete between the seal
// and the driveway. Compare the controller with the emitted triangles.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {garageApron} from '../src/auckland/architecture-joinery.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'

const close=(a,b)=>assert(Math.abs(a-b)<.00002,a+' vs '+b)
const {world,get}=district(),stairs=new GardenSteps()
const sites=[
  ['11_15',4194088], // Secretariat Place, narrow lock-up
  ['12_7',4079789],  // Moycullien Lane, projecting wing
  ['12_6',4107239],  // Keswick Close, crossfall
  ['-2_-14',3896114], // Marbella Crescent
  ['11_8',4043755], // Zara Court
  ['-6_-23',3835070,true] // Manuel Road, already supported
]
let samples=0,oldIntersections=0
for(const [key,id,control]of sites){
  const s=get(key)
  world.tiles.clear()
  world.tiles.set(key,s)
  const m=[...world.houses(s.x+600,s.z+600,600)].find(m=>m.id===id)
  for(const level of [0,1]){
    const b=new District(world,m.x-.01,m.z-.01,.02,level,1)
    const f=frontage(b,m),g=f.garage||f.wing.garage
    homes(b)
    const probe=districtHeights([{ox:b.ox,oz:b.oz,batches:new Map([['plaster',b.batch('plaster')]])}])
    const packet=b.finish()
    stairs.rebuild([packet])
    const slab=packet.gardenSteps.find(q=>q.lip)
    const {x,z,tx,tz,half,steps:[run,y]}=slab
    const lift=y-(m.r[2]*.1+g.y+.043)
    assert(lift>=-.00001&&lift<=.02301)
    if(control)close(lift,0)
    let hits=0
    for(let i=1;i<32;i++){
      const side=half*(i/16-1)
      for(let j=1;j<20;j++){
        const t=j/20
        const a=x+tx*run*t+tz*side,c=z+tz*run*t-tx*side
        const paving=groundAt(b,a,c)+.132
        const actual=stairs.at(a,c)
        let residual=Infinity
        probe(a,c,(_,h)=>residual=Math.min(residual,Math.abs(h-actual)))
        assert(residual<.00002,'Mismatch at '+id)
        assert(actual>paving,'Paving through apron '+id+' at tier '+level)
        if(actual-lift*(1-t)<paving)hits++
        samples++
      }
    }
    if(!level&&!control)assert(hits>0,'Missing control intersection at '+id)
    oldIntersections+=hits
    for(const side of [-half,half]){
      const a=x+tx*run+tz*side,c=z+tz*run-tx*side
      close(stairs.at(a,c),b.ground(a,c)+.148)
    }
  }
}

// Preserve a flat sill, continuous garage banks and the previous
// extreme slope. A controlled slope has a bounded 23 mm adjustment.
function sill(grade,bank=false){
  const b=new District({roadAt(){}},0,0,1,0,1)
  garageApron(b,0,.112,2.65,-.359,(x,z)=>grade*(.082-z)+.018*x*x*Math.max(0,z),bank)
  const top=b.batch('plaster')
  for(let k=4;k<top.p.length/3;k+=4){
    // Consecutive strips share the two vertices at this station.
    for(const [data,size]of [[top.p,3],[top.n,3],[top.u,2],[top.c,3]]){
      for(let j=0;j<size;j++){
        close(data[k*size+j],data[(k-3)*size+j])
        close(data[(k+3)*size+j],data[(k-2)*size+j])
      }
    }
  }
  return b.gardenSteps[0].steps[1]-.155
}
close(sill(0),0)
close(sill(.25,true),0)
close(sill(.25),.023)
close(sill(.52),0)
console.log({sites:sites.length,samples,oldIntersections})
