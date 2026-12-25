// Check the actual walking profiles, visible triangles, path clearance
// and post locations of steep and partly covered school entrances.
import assert from 'node:assert/strict'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {district} from './district.mjs'
import {home,toVilla} from '../src/auckland/archive.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {pathBounds} from '../src/auckland/world.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {campusStair} from '../src/auckland/architecture-campus-steps.js'
import {Stream} from '../src/auckland/stream.js'

const controls=[
  // Original rear centre, number of surfaces and nearby mapped way.
  ['-1_-1',3979412,-820.8346,-105.1782,4,1308666158],
  ['-6_6',3769046,-7007.6944,8212.4408,5,1458349274],
  ['14_5',4129697,17333.199,6015.9909,4],
  ['7_8',4087513,8572.8041,9915.3225,4],
  ['-10_-4',3699782,-11308.8054,-3899.5235,2],
  ['1_1',3924920,1590.2022,1823.4123,1],
  ['12_7',4079204,14635.9851,8792.4132,2],
  // Tighter fits against a return, a steep hillside, a walkway and
  // a low lintel. The old trial would reject all four flights.
  ['-19_-23',5200946,-22324.8662,-26886.0788,2],
  ['-10_9',3709881,-11051.3678,11495.1583,4],
  ['-1_-10',3797433,-374.705,-11559.6812,5],
  ['11_31',4224781,13741.1164,37951.1182,2]
]
const {world,area,get}=district(),stairs=new GardenSteps()
const A=new Vector3(),B=new Vector3(),C=new Vector3(),hit=new Vector3()
const eye={}
const app=Object.assign(Object.create(Stream.prototype),{
  world,view:{camera:{position:eye}},marina:{},traffic:{used:false},trains:{},gardenSteps:stairs,groups:new Map()
})
let surfaces=0,samples=0,triangles=0,clearance=Infinity,footfalls=0
for(const [tile,id,x,z,n,way] of controls){
  const s=get(tile),r=s.b.find(q=>q[0]===id),m=pathBounds(r[1],.1,s.x,s.z)
  area(m.x,m.z,135)
  const b=new District(world,m.x-.01,m.z-.01,.02,0,1)
  homes(b)
  const packet=b.finish(),steps=packet.gardenSteps
  stairs.rebuild([packet])
  const start=steps.findIndex(p=>!p.lip&&p.steps[0]===.384&&Math.hypot(p.x-x,p.z-z)<.001)
  assert(start>=0,'Relocated entrance at '+id)
  const top=steps[start],{tx,tz}=top,level=top.steps[1]
  if(way)assert(world.roadAt(x+tx*.64,z+tz*.64,4.1,r=>r.id===way),'Lost approach at '+id)
  const rays=[]
  for(let i=0;i<n;i++){
    const q=steps[start+i],{half,steps:[run,y]}=q
    assert(!q.lip&&q.tx===tx&&q.tz===tz&&Math.abs(level-.19*i-y)<.0001)
    assert(run<=1.45&&half>=top.half)
    surfaces++
    for(const [u,v,w,d] of b.obstacles){
      if(w!==.07||d!==.07)continue
      const a=u-q.x,c=v-q.z
      const along=a*tx+c*tz
      if(along>-.087&&along<run+.087)assert(Math.abs(a*tz-c*tx)>half+.087,'Post on flight at '+id)
    }
    for(let j=-12;j<=12;j++){
      const side=j*half/12
      for(const f of [.28,.55,.81,.99]){
        const depth=f*run
        const X=q.x+tz*side+tx*depth,Z=q.z-tx*side+tz*depth
        const floor=Math.max(groundAt(b,X,Z),b.ground(X,Z))+.132
        assert(!world.blocked(X,Z,.025),'Tread intersects wall at '+id)
        if(i===0){
          clearance=Math.min(clearance,y-floor)
          assert(y-floor>.012&&Math.abs(stairs.at(X,Z)-y)<.0001,'Buried sill at '+id)
        }
        samples++
      }
    }
    // The side extension can be wider on the downhill side. Test the
    // actual triangle at both ends of each tread, including hidden ones.
    for(const f of [-.948,-.351,.883]){
      const X=q.x+tz*f*half+tx*(run-.079),Z=q.z-tx*f*half+tz*(run-.079)
      rays.push(new Ray(new Vector3(X-b.ox,y+.01,Z-b.oz),new Vector3(0,-1,0)))
      triangles++
    }
  }
  for(const {p,i,id:key} of packet.parts)if(key==='plaster'){
    for(let k=0;k<i.length&&rays.length;k+=3){
      A.fromArray(p,i[k]*3)
      B.fromArray(p,i[k+1]*3)
      C.fromArray(p,i[k+2]*3)
      for(let j=rays.length-1;j>=0;j--){
        const ray=rays[j]
        if(ray.intersectTriangle(A,B,C,true,hit)&&Math.abs(hit.y-ray.origin.y+.01)<.00008)rays.splice(j,1)
      }
    }
  }
  assert.equal(rays.length,0,'Missing concrete at '+id)

  // Walk toward the door from just beyond the canopy, using both the
  // collision volumes and the floor selected by the camera controller.
  const solids=packet.solids.map(([x,z,w,d,a])=>({x,z,w,d,c:Math.cos(a),s:Math.sin(a)}))
  app.obstacles={get:()=>solids}
  for(const side of [-.271,0,.271]){
    let prior=null
    for(let j=0;j<=30;j++){
      const run=2.188-.064*j,X=top.x+tx*run+tz*side,Z=top.z+tz*run-tx*side
      const [u,v]=toVilla(X,Z),h=app.floor(u,v,prior)
      if(prior!=null){
        assert(!app.blocked(u,v,prior),'Blocked approach at '+id)
        assert(Math.abs(h-prior)<.218,'Abrupt camera step at '+id)
      }
      assert(h+home.alt>=stairs.at(X,Z)-.001,'Camera below tread at '+id)
      eye.x=u
      eye.z=v
      prior=h
      footfalls++
    }
  }

  if(id!==4129697)continue
  // Repeat one real crossfall with an obstructed head or approach.
  const X=top.x+tx*.024,Z=top.z+tz*.024
  const grade=(a,c)=>b.ground(X+tz*a+tx*c,Z-tx*a+tz*c)
  b.at(X,0,Z,Math.atan2(tx,tz),()=>{
    const trySeat=h=>campusStair(b,0,top.half*2-.23,grade,level+h,level-.056)
    assert.equal(trySeat(3).extra.length,n)
    assert.equal(trySeat(1.74),undefined)
    for(const block of [{blocked:()=>true},{trees:()=>[{x:X+tx*.4,z:Z+tz*.4}]},{roadAt:()=>true}]){
      b.region=Object.assign(Object.create(world),block)
      assert.equal(trySeat(3),undefined)
    }
    b.region=world
  })
}
console.log({surfaces,samples,triangles,clearance,footfalls})
