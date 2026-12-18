// Verify the accepted crossings with real plans, joins, ground and masks.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontagePlan,surveyedApron,accessPaths} from '../src/auckland/streetscape-access.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {nearSegment} from '../src/auckland/world.js'
import {homes} from '../src/auckland/homes.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import garageSides from '../src/auckland/architecture-garage-data.js'

// Easting and southing of the measured crossing and the previous inferred
// garage station. Keep these independent of the runtime table.
const samples=[
  [-25815.08,-20329.22,1.365],
  [-18656.6,-10011.34,-4.031],
  [-13733.26,1011.21,2.219],
  [-12436.55,2537.15,-5.749],
  [-10387.67,-4602.18,5.012],
  [-6999.2,-51185.53,-3.1],
  [-6468.37,-27750.52,3.4],
  [-7148.65,-26179.79,-1.185],
  [-5529.49,-29622.55,2.088],
  [-4266.22,-27462.47,3.621],
  [-3315.69,5712.5,1.759],
  [-212.93,-12805.62,-3.089],
  [4557.48,4316.08,-4.007],
  [4683.67,13702.54,4.889],
  [6284.7,-62462.1,1.949],
  [8370.45,2080.71,-2.978],
  [11410.31,6414.24,2.73],
  [11772.49,39991.09,1.804],
  [11969.73,39850.95,5.239],
  [12402.17,38503.02,-3.274],
  [13723.45,2934.18,2.093],
  [14217.47,9406.21,-4.641],
  [14062.35,9819.59,-2.602],
  [13853.3,11282.46,-4.296],
  [14290.34,36918.64,-2.248],
  [14789.2,37616.96,-1.913],
  [16280.81,23912.12,1.545],
  [16457.6,24948.18,-1.409],
  [16643.01,26396.56,-2.321],
  [22783.32,4818.43,-4.562],
  [22960.58,4578.4,-3.922],
  [23057.92,3938.96,2.895]
]
const {world,area}=district()
const seen=new Set()
let previous=0,current=0,triangles=0
for(const [x,z,old] of samples){
  area(x,z,370)
  const m=[...world.houses(x,z,37)].find(m=>garageSides.has(m.id))
  assert(m,'Missing measured frontage at '+[x,z])
  const code=garageSides.get(m.id)
  assert.equal(structureStamp(m.r),Math.abs(code))
  assert(!seen.has(m.id))
  seen.add(m.id)
  for(const level of [0,1]){
    const b=new District(world,x-30,z-30,60,level,1)
    const q=frontagePlan(b,m)
    assert(!q.unit&&!q.lane&&!q.shared&&!q.observed&&!q.terraces)
    assert(q.lot.guide.apron&128)
    const strip=surveyedApron(world,q)
    const f=q.f,g=q.drive,p=q.foot
    assert(f.garage&&f.door&&g&&!g.side&&!g.joined&&p&&!p.joined)
    assert.equal(Math.sign(f.garage.t),Math.sign(code))
    assert(nearSegment(f.garage.x,f.garage.z,g.ax,g.az,g.bx,g.bz)<.04**2)
    assert(Math.abs(f.door.t-f.garage.t)>f.garage.w*.5+.825)
    assert(strip&&strip.t*old<0&&Math.abs(g.t-strip.t)<.694,'Wrong side at '+m.id)
    const paths=accessPaths(b,4),fences=boundaryRuns(b,6)
    for(const link of [g,p]){
      assert(paths.includes(link))
      const {ax,az,bx,bz,half}=link
      assert(!trunkInPath(ax,az,bx,bz,half,world))
      for(let i=1;i<=23;i++){
        const u=ax+(bx-ax)*i/23,v=az+(bz-az)*i/23
        assert(!world.blocked(u,v,half,q=>q.id!==m.id),'Building in access at '+m.id)
        assert(!fences.some(e=>nearSegment(u,v,e.ax,e.az,e.bx,e.bz)<.36**2),'Barrier at '+m.id)
      }
    }
    if(level===0){
      previous+=Math.abs(strip.t-old)
      current+=Math.abs(strip.t-g.t)
    }
    const house=new District(world,m.x-.05,m.z-.05,.1,level,1)
    homes(house)
    const parts=house.finish().parts
    assert(parts.length>0,'No building at '+m.id)
    for(const mesh of parts){
      assert(mesh.p.every(Number.isFinite)&&mesh.u.every(Number.isFinite))
      assert(mesh.i.every(v=>v>=0&&v<mesh.p.length/3))
      triangles+=mesh.i.length/3
    }
  }
}
assert.equal(seen.size,garageSides.size)
assert(current<previous*.15)
console.log(seen.size,'surveyed garage approaches, mean entry error',previous/seen.size,'to',current/seen.size,
  'metres,',triangles,'triangles')
