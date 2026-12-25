// Driveway crests. Replay full building batches in both detailed tiers,
// then walk each fitted slab in both directions including the transition
// onto the approach. The original sill and toe must stay where they were.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {District} from '../src/auckland/batch.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {homes} from '../src/auckland/homes.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {Stream} from '../src/auckland/stream.js'

const {get,world}=district(),steps=new GardenSteps()
const stream=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),gardenSteps:steps
})
const sites=[
  ['1_-8',3797327],     // Dodson Avenue
  ['2_1',3953183],      // Dilworth Avenue
  ['17_3',4046979],     // Pine Harbour Parade
  ['-20_-7',3666525],   // School Road
  ['-20_-14',2674646],  // Old North Road
  ['-7_-16',3800432],   // Kennedy Road
  ['-6_-23',3835070,true], // Clear before fitting
  ['-6_-14',3782988,true]  // Drop too steep for this correction
]
let samples=0,oldIntersections=0,walked=0,highest=0
const close=(a,b)=>assert(Math.abs(a-b)<.00002,a+' vs '+b)
for(const [key,id,control] of sites){
  const s=get(key)
  world.tiles.clear()
  world.tiles.set(key,s)
  const m=[...world.houses(s.x+600,s.z+600,600)].find(q=>q.id===id)
  for(const level of [0,1]){
    const b=new District(world,m.x-.01,m.z-.01,.02,level,1)
    const f=frontage(b,m),g=f.garage||f.wing.garage
    homes(b)
    const probe=districtHeights([{ox:b.ox,oz:b.oz,batches:new Map([['plaster',b.batch('plaster')]])}])
    const packet=b.finish()
    steps.rebuild([packet])
    const p=packet.gardenSteps.find(q=>q.lip)
    const {x,z,tx,tz,half,steps:[run,y],lip,crown=0}=p,n=lip.length-1
    close(run,1.307)
    if(!level)assert.equal(!!crown,!control,'Wrong eligibility at '+id)
    if(crown){
      assert(crown>0&&crown<=.058)
      assert(lip.every(h=>Math.abs(h)+2*crown<=.420001))
      const back=lip[Math.floor(n/2)],front=lip[Math.ceil(n/2)]
      assert(back*(back+2*crown)>=0&&front*(front-2*crown)>=0)
    }
    close(x,g.x-tx*.214)
    close(z,g.z-tz*.214)
    const point=(side,t)=>[x+tx*run*t+tz*side,z+tz*run*t-tx*side]
    for(let k=0;k<=n;k++){
      const side=half*(2*k/n-1)
      close(steps.at(...point(side,0)),y)
      const toe=point(side,1)
      close(steps.at(...toe),b.ground(...toe)+.148)
    }
    let hits=0
    for(let i=-15;i<=15;i++)for(let j=1;j<20;j++){
      const side=(half-.11)*i/15,t=j/20
      const [a,c]=point(side,t),height=steps.at(a,c)
      let error=Infinity
      probe(a,c,(_,h)=>error=Math.min(error,Math.abs(h-height)))
      assert(error<.00002,'Unmatched slab triangle at '+id)
      if(!level&&!control){
        const bed=groundAt(b,a,c)+.132
        if(bed>height-2*crown*Math.min(t,1-t))hits++
        assert(bed-height<.0005,'Paving through slab at '+id)
      }
      samples++
    }
    if(!level&&!control)assert(hits>0)
    oldIntersections+=hits
    if(control)continue
    for(const direction of [-1,1])for(const side of [-.6,0,.6]){
      let prior
      for(let j=0;j<=21;j++){
        const t=.2+.04*(direction>0?j:21-j),at=point(side*half,t)
        const h=stream.floor(...toVilla(...at),prior)
        if(t<=1)assert(h+home.alt>=steps.at(...at)-.0001)
        if(prior!=null)highest=Math.max(highest,Math.abs(h-prior))
        walked++
        prior=h
      }
    }
  }
}
assert(highest<.09)
console.log({sites:sites.length,samples,oldIntersections,walked,highest})
