// The private apron turns behind another house. Its vehicle and
// pedestrian entries have to reach the same kerb on the named street.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {surveyedYard} from '../src/auckland/streetscape-yard-survey.js'
import {clearShutter} from '../scripts/auckland/driveway-shutter.mjs'
import {walking} from '../scripts/auckland/inner-step-walk.mjs'
import {probeRamps} from './apron-kerb.mjs'

const {world,area}=district()
const x=-13838,z=-346
area(x,z,178)
const m=[...world.houses(x,z,52)].find(q=>q.id===-698191194445)
const q=frontagePlan(new District(world,x-36,z-36,72,0,1),m)
const {f,drive:d}=q
const {garage:g}=f.wing
assert.deepEqual([f.number,f.street,q.road.id],['6','Patrick Rice Drive',636497176])
assert(f.courtDrive&&q.yard&&!f.garage&&g.w===4.71)
assert.equal(q.paths.filter(p=>!p.joined).length,1)
assert(!surveyedYard(world,m,{...f,wing:null}))
assert(!surveyedYard(world,m,{...f,door:{...f.door,x:f.door.x+.27}}))
const r=structuredClone(m.r)
r[1][0]++
assert(!surveyedYard(world,{...m,r},f))
assert(!surveyedYard(world,{...m,s:{...m.s,r:m.s.r.filter(a=>a[0]!==q.road.id)}},f))

let rays=0
for(const level of [0,1]){
  const home=new District(world,m.x-.02,m.z-.02,.04,level,1)
  homes(home)
  const pack=home.finish()
  assert(clearShutter(pack,m,g))
  assert(pack.gardenSteps?.some(a=>a.lip&&Math.hypot(a.x-g.x,a.z-g.z)<.55))
  const road=new District(world,d.bx-30,d.bz-30,60,level,1)
  rays+=probeRamps(road,q.paths,[d])
}

const walk=walking(world)
let probes=0,worst=0
const [a,b,c,s]=q.yard.base
const pt=(u,v)=>[a+c*u-s*v,b+s*u+c*v]
const tail=door=>[door.x+door.nx*.37,door.z+door.nz*.37]
function route(points){
  const legs=[0]
  for(const [i,p] of points.slice(1).entries()){
    legs.push(legs[i]+Math.hypot(p[0]-points[i][0],p[1]-points[i][1]))
  }
  const path=(_,d)=>{
    const j=legs.findIndex(v=>v>=d-.0001)
    const t=(d-legs[j-1])/(legs[j]-legs[j-1])
    return points[j].map((v,k)=>points[j-1][k]*(1-t)+v*t)
  }
  const w=walk(path,legs.at(-1))
  assert(!w.blocked&&w.worst<.211,JSON.stringify(w))
  worst=Math.max(worst,w.worst)
  probes+=w.probes
}
const turn=pt(11.43,10.88)
for(const shift of [-.42,0,.42]){
  const entry=[[d.bx,d.bz],pt(-12.8,9.92+shift),pt(4,9.92+shift),turn]
  route([...entry,pt(18.42,13.92),tail(f.door)])
  route([...entry,pt(13.82,12.04),tail(g)])
}
console.log({rays,probes,worst})
