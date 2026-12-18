import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {toRegion,toVilla} from '../src/auckland/archive.js'
import {viewpoints} from '../src/auckland/viewpoints.js'
import {roadLevel} from '../src/auckland/junctions.js'
import {sealDistance} from '../src/auckland/road-footprint.js'

const {world,area}=district()
// Positions include terraces, cul-de-sacs, nearby hills, a named private
// access, coastal and rural streets, and an island address.
const starts=[
  [-276,2873,"Saint Albans Avenue"],
  [-2757,-4609,"Porritt Avenue"],
  [-56,-3542,"Alma Street"],
  [-6436,8103,"Godley Road"],
  [8134,12653,"Swaffield Road"],
  [6560,1906,"Meadowbank Road"],
  [4698,-3177,"Church Street"],
  [-1410,1091,"Shirley Road"],
  [13495,37874,"Prospect Terrace"],
  [-6939,5485,"Wattle Street"],
  [16483,4551,"Selwyn Road"],
  [22972,-8092,"Tiri Road"],
  [-2188,-1170,"Marine Parade"],
  [12745,15663,"Everglade Drive"],
  [297,-17319,"Deep Creek Road"],
  [-6433,-50850,"Warkworth Street"],
  [5249,3359,"Ladies Mile"],
  [-11103,-7514,"Arawa Street"],
  [2034,-24747,"Tiri Road"],
  [2805,133,"Parnell Road"],
  [8997,12806,"Shirley Road"],
  [-1133,3270,"Sandringham Road"],
  [-412,-523,"Ponsonby Road"],
  [9516,15524,"Onslow Avenue"]
]
let samples=0,ways=0
for(const [x,z,name] of starts){
  area(x,z,625)
  const pose=world.spawn(x,z,false,name)
  const [u,v]=pose
  assert.ok(pose.every(Number.isFinite)&&world.terrain(u,v)>.06,name+' dry ground')
  assert.ok(!world.blocked(u,v,.47),name+' start too close to building')
  assert.ok(sealDistance(world,u,v,1.25)>=.245,name+' start inside road')
  const requested=r=>r.k<=9&&!(r.flags&6)&&r.name===name
  assert.ok(world.roadAt(x,z,325,requested,true),name+' missing from approach')
  assert.ok(world.roadAt(u,v,18,requested,true),name+' too far from requested street')
  // An obstacle at the selected point must cause a new arrival to be chosen.
  const clear=world.spawn(x,z,false,name,(a,b)=>Math.hypot(a-u,b-v)<.87)
  assert.ok(Math.hypot(clear[0]-u,clear[1]-v)>=.87,name+' fallback')
}
for(const {name,pose} of viewpoints){
  const [x,z]=pose
  const local=toVilla(...pose)
  assert.ok(toRegion(...local).every((v,i)=>Math.abs(v-pose[i])<1e-7),name+' camera round trip')
  area(x,z,561)
  const b=new District(world,Math.floor(x/120)*120,Math.floor(z/120)*120,120,0,1)
  // The same height source must be used at the kerbs, under tyres and
  // in the building and garden layout, regardless of camera position.
  for(const r of world.segments(x,z,211)){
    if(r.k<3||r.k>13||r.flags&6)continue
    ways++
    for(const offset of [-r.half-.78,0,r.half+.78]){
      const n=Math.max(2,Math.ceil(r.len/.43))
      let last
      for(let i=0;i<=n;i++){
        const u=r.ax+r.tx*r.len*i/n+r.tz*offset,v=r.az+r.tz*r.len*i/n-r.tx*offset
        if(!world.at(u,v))continue
        const h=world.terrain(u,v)
        assert.ok(Number.isFinite(h)&&Number.isFinite(b.ground(u,v)),name+' missing ground')
        if(!offset&&r.k<=9){
          const road=roadLevel(world,u,v,r)
          assert.ok(road>=h-.001&&road<=h+.401,name+' road level')
          if(last!=null&&Math.abs(road-last)>1.25)
            assert.ok(world.motorways?.near(u,v)?.length||world.bridges?.at(u,v,h),name+' ground discontinuity '+r.id)
          last=road
        }
        samples++
      }
    }
  }
}
assert.ok(samples>50000&&ways>500)
console.log('Walkable starts',starts.length,'views',viewpoints.length,'segments',ways,'ground samples',samples)
