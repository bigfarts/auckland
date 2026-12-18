// Walk the new openings, verify the true rear kerb, and fit parked
// vehicles against both worker levels and the existing survey.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {hash} from '../src/auckland/world.js'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {fitRecesses,recessSpace,recessAt,backOfBay,recessMarks} from '../src/auckland/parking-recesses.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {streetParking} from '../src/auckland/parking.js'
import {bayPose} from '../src/auckland/parking-bay.js'
import {body,common,conflict,contacts,inSpace,overlaps} from '../scripts/auckland/parking_rules.mjs'
import data from '../src/auckland/parking-recess-data.js'

const {world,get,area}=district()
const stream=Object.assign(Object.create(Stream.prototype),{
  world,groups:new Map(),traffic:{used:false},trains:{},marina:{},mat:{},
  gardenSteps:{at:()=>-Infinity},obstacles:new Map()
})
const stats={bays:0,walk:0,spaces:0,cars:0,sidewalk:0,white:0,backed:0,grade:0,contact:0,kerb:1}
const errors=[]
const close=(x,z)=>Math.abs(stream.floor(...toVilla(x,z).slice(0,2))+home.alt-world.terrain(x,z))
for(const key in data){
  const s=get(key),rows=s.recesses
  assert.equal(rows?.length,data[key].reduce((sum,a)=>sum+a[4].length,0),key)
  // The original digest is no longer valid, including when lengths
  // happen to match. Reapplying the postprocess must be a no-op.
  fitRecesses(s,s.i,s.j)
  assert.equal(rows.length,data[key].reduce((sum,a)=>sum+a[4].length,0))
  for(const p of rows){
    stats.bays++
    const at=(u,v)=>[p.x+p.tx*u+p.nx*v,p.z+p.tz*u+p.nz*v]
    const [cx,cz]=at(p.length*.5,0)
    area(cx,cz,215)
    const start=Math.max(0,p.left)+1.37,end=Math.min(p.right,p.length)-1.37
    for(let u=start;u<=end;u+=.619){
      const back=backOfBay(p,u)
      const d=sealDistance(world,...at(u,back))
      if(Math.abs(d)>.04)errors.push(['edge',key,cx,cz,u,d])
      if(sealDistance(world,...at(u,back+.42))<.369)errors.push(['lip',key,cx,cz,u])
      let last
      for(let v=back-.46;v>=-4.24;v-=.243){
        const [x,z]=at(u,v)
        if(sealDistance(world,x,z,.59)>-.27)break
        const h=stream.floor(...toVilla(x,z).slice(0,2),last)
        if(Math.abs(h+home.alt-world.terrain(x,z))>.013)errors.push(['bed',key,x,z,h+home.alt-world.terrain(x,z)])
        if(last!=null)stats.grade=Math.max(stats.grade,Math.abs(h-last))
        last=h
        if(!recessAt(world,x,z))errors.push(['missed',key,x,z])
        stats.walk++
      }
    }
    if(!p.slots)continue
    stats.spaces+=p.slots
    const markings=[]
    recessMarks({save(){},restore(){},setLineDash(){},transform(){},stroke(){},beginPath(){},
      moveTo(u,v){markings.push(at(u,v))},lineTo(u,v){markings.push(at(u,v))}},{recesses:[p]},'white',{cx,cz,size:120})
    assert.equal(markings.length,2*p.slots+2)
    for(const q of markings)assert(sealDistance(world,...q)<-.224,'Paint crossed '+q)
    const cars=[]
    for(const [index,code] of p.occupied){
      const ring=recessSpace(s,p,index),q=bayPose(s,ring,code)
      assert(inSpace(s,ring,q))
      const swatch=hash(q.id,q.kind,64985)%27
      if(swatch<8||swatch===25)stats.white++
      if(q.tx*p.nx+q.tz*p.nz<0)stats.backed++
      if(cars.length){
        assert.notEqual(q.kind,cars.at(-1).kind)
        assert.notEqual(q.id&63,cars.at(-1).id&63)
      }
      let high
      for(const level of [0,1]){
        const b=new District(world,Math.floor(q.x/60)*60,Math.floor(q.z/60)*60,60,level,1)
        streetParking(b)
        const hits=b.cars.filter(c=>c[0]===q.id)
        assert.equal(hits.length,1,q.id)
        const car=body(hits[0])
        if(level)assert(Math.abs(car.y-high)<.09)
        else{
          high=car.y
          cars.push(car)
          assert(!conflict(common(b),car),'Obstructed bay '+q.id)
          for(const c of b.cars)if(c[0]!==q.id)assert(!overlaps(car,body(c),.1))
        }
        for(const a of [-car.d,car.d])for(const u of [-car.w,car.w]){
          const x=car.x+a*car.tx+u*car.tz,z=car.z+a*car.tz-u*car.tx
          stats.kerb=Math.min(stats.kerb,-sealDistance(world,x,z,1))
        }
        stats.contact=Math.max(stats.contact,contacts(b,{...car,y:car.y+.132},false))
      }
      stats.cars++
    }
    for(const a of cars)for(const b of cars)if(a!==b)assert(!overlaps(a,b,.153))
  }
}

// Regression for the mapped shop footway and the approach through
// the gap between long, independently surveyed parking polygons.
area(-6440,8090,270)
for(const a of world.segments(-6440,8090,85)){
  if(a.id!==1213500854&&a.id!==1213500855||Math.abs(a.ax+6440)>47)continue
  for(let t=0;t<=a.len;t+=.1){
    const x=a.ax+t*a.tx,z=a.az+t*a.tz
    assert(!stream.blocked(...toVilla(x,z).slice(0,2)),[a.id,x,z].join(' '))
    if(a.id===1213500854)assert(Math.abs(close(x,z)-.132)<.002)
    stats.sidewalk++
  }
}

// Look out through the back of the eave over the recessed footway.
// Its opening below the soffit must still be unobstructed.
for(const level of [0,1]){
  const b=new District(world,-6420,8100,60,level,1)
  homes(b)
  const {i,p}=b.batches.get('paint')
  const verts=Array.from({length:p.length/3},(_,k)=>new Vector3().fromArray(p,k*3))
  const ray=new Ray(new Vector3(),new Vector3(0,0,-1)),hit=new Vector3()
  function faceInOpening(x,y,z){
    ray.origin.set(x-b.ox,y,z-b.oz+.08)
    for(let j=0;j<i.length;j+=3){
      if(ray.intersectTriangle(verts[i[j]],verts[i[j+1]],verts[i[j+2]],true,hit)
         &&hit.z>ray.origin.z-.14)return true
    }
    return false
  }
  for(const t of [.12,.36,.65,.79,.94]){
    const x=-6414.019-3.141*t,z=8094.914+.864*t
    assert(faceInOpening(x,36.297,z),'Missing return at '+x)
    assert(!faceInOpening(x,35.484,z),'Blocked opening at '+x)
  }
}

assert(stats.backed>0&&stats.backed<stats.cars/2)
assert(stats.white>0&&stats.white<stats.cars*.67)
console.log(stats,errors.length,errors.slice(0,4))
assert(!errors.length)
assert(stats.bays>30&&stats.walk>5000&&stats.grade<.087&&stats.contact<.03651)
assert(stats.sidewalk>1000&&stats.cars>=10&&stats.kerb>.135)
