// Replay actual garage approaches. Compare the controller with the
// worker's projected slab, including both sides of each panel diagonal.
import assert from 'node:assert/strict'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {district} from './district.mjs'
import {home,toVilla} from '../src/auckland/archive.js'
import {Stream} from '../src/auckland/stream.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {sealDistance} from '../src/auckland/road-footprint.js'

const {world,area}=district(),steps=new GardenSteps()
const app=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),gardenSteps:steps
})
const A=new Vector3(),B=new Vector3(),C=new Vector3(),hit=new Vector3()
const stats={surfaces:0,rays:0,walked:0,clipped:0,maxStep:0,adjusted:0}
for(const [id,x,z,max=1.093] of [
  [3871712,-2048.35,-5385.6],   // Birkenhead Avenue
  [3872952,-1842.15,-10646.4],  // Tesla Place
  [3920624,2017.5,-832],        // Eden Crescent
  [4156232,9432.25,12671.25],   // Richards Avenue
  [4242000,16828.1,29203.7],    // Double bay
  [3870929,-2215.35,-5303.95],  // Projecting roller, no recess
  [3927240,1158,728.9,.78],     // Greenwich Place, angled kerb
  [3998480,4618.35,2791.55,.95],// Remuera Road
  [3926448,1171,658.15,0],      // No setback
  [3972462,1330.3,-512.95,0]    // Lorne Street shared plaza
]){
  area(x,z,195)
  const m=[...world.houses(x,z,.7)].find(q=>q.id===id)
  assert(m,'missing garage '+id)
  for(const level of [0,1]){
    const b=new District(world,x-.01,z-.01,.02,level,1)
    const {garage:g,front:e}=frontage(b,m)
    const point=(side,d)=>[e.cx+(g.t+side)*e.nz+d*e.nx,e.cz-(g.t+side)*e.nx+d*e.nz]
    homes(b)
    const data=b.finish()
    steps.rebuild([data])
    const slab=data.gardenSteps?.find(q=>q.lip)
    if(!max||level&&id===3870929){
      assert(!slab,id+' phantom apron')
      assert.equal(steps.at(...point(0,.417)),-Infinity)
      continue
    }
    assert(slab,id+' missing surface')
    const {steps:[length],half,tx,tz}=slab
    const end=length+(slab.x-g.x)*tx+(slab.z-g.z)*tz
    assert(end<=max+.0001&&end>.4,id+' bad setback '+end)
    if(max<1){
      stats.clipped++
      for(let i=0;i<=16;i++){
        const [a,c]=point(half*(i/8-1),end)
        assert(sealDistance(world,a,c,.2)>.01,id+' in public carriageway')
      }
    }else assert(Math.abs(end-1.093)<.0001,id+' lost driveway')
    stats.surfaces++
    const rays=[],n=slab.lip.length-1
    for(let k=0;k<n;k++)for(const lateral of [.21,.75])for(const d of [.229,.59,.921]){
      const [a,c]=point(half*(2*(k+lateral)/n-1),end-length*(1-d))
      const y=steps.at(a,c)
      assert(Number.isFinite(y))
      rays.push(new Ray(new Vector3(a-b.ox,y+.003,c-b.oz),new Vector3(0,-1,0)))
      stats.rays++
    }
    for(const {id:name,p,i} of data.parts){
      if(name!=='plaster')continue
      for(let j=0;j<i.length&&rays.length;j+=3){
        A.fromArray(p,i[j]*3)
        B.fromArray(p,i[j+1]*3)
        C.fromArray(p,i[j+2]*3)
        for(let k=rays.length-1;k>=0;k--){
          const ray=rays[k]
          if(ray.intersectTriangle(A,B,C,true,hit)&&Math.abs(ray.origin.y-hit.y-.003)<.0001)rays.splice(k,1)
        }
      }
    }
    assert(!rays.length,id+' incorrect interpolation at '+rays.length+' rays')
    for(const dir of [-1,1])for(const side of [-.7,0,.7]){
      let prior=null
      for(let i=0;i<=18;i++){
        const d=.264+(end+.012-.264)*(dir>0?i:18-i)/18
        const [a,c]=point(half*side,d),[u,v]=toVilla(a,c)
        const y=app.floor(u,v,prior),surface=steps.at(a,c)
        if(d>end)assert.equal(surface,-Infinity)
        else{
          assert(y+home.alt>=surface-.0001,id+' below slab')
          if(surface>world.terrain(a,c)+.232)stats.adjusted++
        }
        if(prior!=null){
          const rise=Math.abs(y-prior)
          assert(rise<.16,id+' abrupt change '+rise)
          stats.maxStep=Math.max(stats.maxStep,rise)
        }
        stats.walked++
        prior=y
      }
    }
    // The lip meets the pavement with a 16 mm concrete edge. Check
    // the actual endpoints too, where round-off can put a point a
    // fraction of a millimetre outside the mathematical rectangle.
    for(const fraction of [-1,1]){
      const [a,c]=point(half*fraction,end)
      const y=steps.at(a,c)
      assert(Number.isFinite(y),id+' missing lip')
      assert(Math.abs(y-(b.ground(a,c)+.148))<.001,id+' missed paving')
    }
    steps.rebuild([])
    assert.equal(steps.at(...point(0,.3)),-Infinity)
  }
}
assert(stats.clipped===4&&stats.adjusted>100)
console.log('Garage thresholds',stats)
