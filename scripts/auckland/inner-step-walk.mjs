// A step is useful only if the live pedestrian can reach the opposite
// edge. Load the same 60 m jobs and obstacle index as the viewer.
import {District} from '../../src/auckland/batch.js'
import {homes} from '../../src/auckland/homes.js'
import {streetscape} from '../../src/auckland/streetscape.js'
import {streetParking} from '../../src/auckland/parking.js'
import {treesIn} from '../../src/auckland/forest.js'
import {toVilla} from '../../src/auckland/archive.js'
import {Stream} from '../../src/auckland/stream.js'
import {GardenSteps} from '../../src/auckland/streetscape-stair-index.js'
export function walking(world){
  const eye={x:0,z:0}
  const app=Object.assign(Object.create(Stream.prototype),{
    world,groups:new Map(),marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
    gardenSteps:new GardenSteps(),view:{camera:{position:eye}},ready:[],stats:{compile:0}
  })
  return (point,end)=>{
    const n=Math.ceil((end-.39)/.096)
    const points=Array.from({length:n+1},(_,i)=>point(0,.39+(end-.39)*i/n))
    app.groups.clear()
    let worst=0
    for(const [x,z] of points){
      const left=Math.floor(x/60)*60,top=Math.floor(z/60)*60,key=left+'_'+top
      if(app.groups.has(key))continue
      const b=new District(world,left,top,60,0,1)
      for(const build of [homes,streetscape,streetParking])build(b)
      treesIn(b,true)
      app.groups.set(key,{solids:b.obstacles,gardenSteps:b.gardenSteps})
    }
    app.reindex=true
    app.apply(1)
    for(const course of [points,[...points].reverse()]){
      let prev
      for(const [x,z] of course){
        const [u,v]=toVilla(x,z)
        const y=app.floor(u,v,prev)
        if(prev!=null){
          if(app.blocked(u,v,prev))return {blocked:true}
          worst=Math.max(worst,Math.abs(y-prev))
        }
        prev=y
        eye.x=u
        eye.z=v
      }
    }
    return {worst,probes:2*points.length}
  }
}
