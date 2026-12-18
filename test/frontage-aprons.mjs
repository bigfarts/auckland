// Validate every surveyed vehicle strip and representative full-depth
// drives at street and medium detail. No source imagery required.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {nearSegment} from '../src/auckland/world.js'
import {lotLines} from '../src/auckland/streetscape-lot-lines.js'
import {frontageFences,boundaries} from '../src/auckland/streetscape-fronts.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {accessPaths,frontagePlan,surveyedApron,vehicleAccess} from '../src/auckland/streetscape-access.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import aprons from '../src/auckland/streetscape-apron-data.js'

let strips=0,broad=0,limits=0
for(const key of Object.keys(aprons)){
  const [i,j]=key.split('_').map(Number)
  const parcels=gunzipSync(Buffer.from(readFileSync('Auckland-data/parcels/'+key+'.js','utf8').split('"')[3],'base64'))
  const s={i,j,x:i*1200,z:j*1200,parcels}
  for(const p of lotLines({near:()=>[s]},s.x+600,s.z+600,601,0)){
    if(!p.apron)continue
    assert.equal(p.k,1)
    assert(!p.join&&!p.height)
    const u=(p.apron&127)*.25
    assert(u>=1.114&&u<=p.length-1.114)
    if(p.apron&128)broad++
    if(p.apron>255){
      for(const e of [p.apron>>8&255,p.apron>>16]){
        assert(e===255||e>=26&&e<=109)
      }
      limits++
    }
    strips++
  }
}
console.log(Object.keys(aprons).length,'pages',strips,'aprons',broad,'wide',limits,'partial')
assert.equal(strips,15327)
assert.equal(broad,9467)
assert.equal(limits,6267)

const examples=[
  [5181.45,10657.27,4123458,9.377],
  [13768.28,38673.88,1197196,-11.054],
  [-9734.09,1871.1,3671309,-9.055],
  [10341.86,12379.55,4156586,-8.315],
  [-90.55,2882.29,4024000,8.959],
  [-14211.82,1227.15,2567444,-7.13],
  [-12491.66,-480.47,3755066,10.063],
  [10187.3,6811.33,4076443,7.35],
  [14982.51,9969.39,4054948,-10.66],
  [-3055.31,7742.71,3654938,1.533,true],
  [-10753.85,-517.54,3730684,-2.558,true],
  [-5584.92,-11651.13,3876331,-4.225,true],
  [11506.1,6728.85,4039755,1.676,true],
  [12235,13305.66,4162758,-7.772],
  [13223.2,37129.51,4190165,-7.56],
  [-9663.71,-5899.7,3660635,-7.612],
  [12060.76,20172.88,4170029,-11.839],
  [-2745.83,-8870.53,3911338,7.002],
  [-747.46,-733.49,3961715,-7.824],
  [-677.48,-37.55,3978934,-5.131]
]

const {world,area}=district()
// Existing connections stay on ambiguous wide titles and where the
// green return behind the opening contradicts a full side driveway.
for(const [x,z,id,prior] of [
  [10366.67,13086.87,4061453,-2.905],
  [-1964.68,7583.67,3662595],
  [225.76,4375.24,3946076],
  [-12506.29,-3283.98,2723605,-5.609],
  [-5065.44,-9379.47,3789716,8.936],
  [-3366.04,8053.55,3655551]
]){
  area(x,z,350)
  const b=new District(world,x-30,z-30,60,0,1)
  const m=[...world.houses(x,z,36)].find(m=>m.id===id)
  const q=frontagePlan(b,m)
  assert(q.lot.guide.apron)
  assert(!surveyedApron(world,q))
  if(prior)assert(Math.abs(q.drive.t-prior)<.002)
  else assert(!q.drive)
}
let count=0
for(const [x,z,id,station,garage] of examples){
  area(x,z,350)
  const m=[...world.houses(x,z,36)].find(m=>m.id===id)
  assert(m,'Missing owner '+id)
  for(const level of [0,1]){
    const b=new District(world,x-30,z-30,60,level,1)
    const q=frontagePlan(b,m),g=q?.drive
    assert(g&&!g.joined&&q.foot&&q.lot?.guide.apron,'Detached approach '+id)
    assert.equal(!!q.f.garage,!!garage)
    const strip=surveyedApron(world,q)
    assert(strip&&Math.abs(strip.t-g.t)<.69&&Math.abs(station-g.t)<.002,'Wrong strip '+id)
    assert.equal(!!g.side,!garage)
    assert(q.paths.includes(g)&&q.paths.includes(q.foot)&&accessPaths(b,4).includes(g))
    assert(g.t-q.lot.left>=g.half+.12&&q.lot.right-g.t>=g.half+.12)
    if(garage){
      assert(Math.hypot(g.ax-q.f.garage.x,g.az-q.f.garage.z)<.002)
    }
    assert(!world.roadAt(x,z,3.68,vehicleAccess,true),'Mapped vehicle crossing '+id)
    assert(!trunkInPath(g.ax,g.az,g.bx,g.bz,g.half,world),'Tree on drive '+id)
    const fence=frontageFences(b,6)
    for(let j=1;j<=34;j++){
      const u=j/34,a=g.ax+u*(g.bx-g.ax),c=g.az+u*(g.bz-g.az)
      assert(!world.blocked(a,c,g.half,m=>g.side||m.id!==id),'Building conflict '+id)
      assert(!fence.some(e=>nearSegment(a,c,e.ax,e.az,e.bx,e.bz)<.818**2),'Fence on drive '+id)
    }
    boundaries(b,survey(b,31))
    const px=q.x+q.tx*g.t+q.nx*strip.d,pz=q.z+q.tz*g.t+q.nz*strip.d
    for(const [a,c,w,d,r] of b.obstacles){
      const along=(px-a)*Math.cos(r)-(pz-c)*Math.sin(r)
      const across=(px-a)*Math.sin(r)+(pz-c)*Math.cos(r)
      assert(Math.abs(along)>w+.413||Math.abs(across)>d+.413,'Blocked entrance '+id)
    }
    for(const mesh of b.finish().parts){
      assert(mesh.p.every(Number.isFinite)&&mesh.u.every(Number.isFinite))
      assert(mesh.i.every(v=>v>=0&&v<mesh.p.length/3))
    }
    count++
  }
}
console.log(count,'detached drive approaches')
