// node test/court-facing.mjs
// A court establishes the accessible wall. The position on that wall
// is still a prediction. Exercise both walking directions and actual
// room glass after the inferred door has moved.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {walking} from '../scripts/auckland/inner-step-walk.mjs'
import {District} from '../src/auckland/batch.js'
import {bandSurvey} from '../src/auckland/architecture-band-plan.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {hash,pathBounds} from '../src/auckland/world.js'
import {homes} from '../src/auckland/homes.js'

const {area,world,get}=district(),walk=walking(world)
let portals=0,triangles=0,probes=0,worst=0
function checkPanes(b,d,threshold,owner,twoStoreys=false){
  const privacy=2*(1+(hash(0,1.47,owner+364)&1023)+3*1024+8192)
  homes(b)
  let seen=0,upper=0
  for(const {id,p,u,i} of b.finish().parts){
    if(id!=='housePane')continue
    for(let k=0;k<i.length;k+=3){
      if(u[2*i[k]+1]<2)continue // Ignore unregistered small door lights.
      const v=[]
      for(const index of i.subarray(k,k+3)){
        const x=p[3*index]+b.ox-d.x,z=p[3*index+2]+b.oz-d.z
        v.push([x*d.nz-z*d.nx,p[3*index+1]-threshold,x*d.nx+z*d.nz])
      }
      assert(v.every(a=>a.every(Number.isFinite)))
      if((Math.floor(u[2*i[k]])&65534)===privacy&&v.every(a=>Math.abs(a[0])<.48))continue
      seen++
      if(v.some(q=>Math.abs(q[2])>.28))continue
      if(v.every(q=>q[1]>2.75)&&v.some(q=>q[1]>4.2))upper++
      assert(v.every(a=>a[0]<-.55)||v.every(a=>a[0]>.55)||
        v.every(a=>a[1]<0)||v.every(a=>a[1]>1.94),'Room glass crosses door')
    }
  }
  assert(seen>0)
  if(twoStoreys)assert(upper>=2,'No upper room light at '+owner)
  triangles+=seen
}
for(const [key,way,ids] of [
  ['-8_0',1424760524,[-1424760513,-1424760514,-1424760515,-1424760516,
    -1424760517,-1424760519,-1424760520,-1424760521]],
  ['9_5',1452998584,[-1452998574]],
  ['10_15',1567833441,[-709215321840,-709215330238,-709215339834,-709215348232,-709215357829]]
]){
  const s=get(key)
  for(const id of ids){
    const r=s.b.find(q=>q[0]===id)
    const {x,z}=pathBounds(r[1],.1,s.x,s.z)
    area(x,z,140)
    const m=[...world.houses(x,z,.1)].find(q=>q.id===id)
    const b=new District(world,x-.01,z-.01,.02,0,1)
    const f=frontage(b,m),d=f.door,q=stepPlan(world,m,f)
    assert(d&&q&&!f.garage&&!d.observed&&!q.turn&&q.room>2.2)
    assert(!frontagePlan(b,m)?.paths?.length)
    const lane=world.roadAt(d.x,d.z,12,r=>r.id===way,true)
    if(way===1567833441){
      assert.equal(f.courtLane?.road.id,way)
      assert.equal(f.street,'Rogers Road')
      assert.equal(f.number,'16'+'ABCDE'[ids.indexOf(id)])
      assert(bandSurvey(r)?.volumes)
      for(const edit of [q=>q[1][3]++,q=>q[2]++,q=>q[4]++,q=>q[12][1]++]){
        const altered=structuredClone(r)
        edit(altered)
        assert(!bandSurvey(altered),'Changed sources must lose the surveyed roof')
      }
    }
    const distance=lane.d-lane.road.half
    assert((lane.x-d.x)*d.nx+(lane.z-d.z)*d.nz>lane.d*.98)
    assert(q.depth+q.count*q.run<distance-.21)
    const point=(u,t)=>[d.x+d.nx*t+u*d.nz,d.z+d.nz*t-u*d.nx]
    const result=walk(point,distance+.25)
    assert(!result.blocked&&result.worst<.2,'Obstructed doorstep '+id)
    probes+=result.probes
    worst=Math.max(worst,result.worst)
    checkPanes(b,d,q.base+q.y,id,way===1567833441)
    portals++
  }
}
// Side clearances between separate rows are narrow. Test against
// every building along the centre, including both passage openings.
area(-9560,71,120)
for(const [x,z,u,v] of [[34.9,77.3,42.5,74],[29,63.35,36.55,59.9]]){
  for(let i=0;i<=80;i++)
    assert(!world.blocked(x-9600+(u-x)*i/80,z+(v-z)*i/80,.31))
}
// Two uninterrupted pitched roofs. Require the eight address points to
// resolve to independent approaches without subdividing the roof planes.
area(11058,6414,170)
const u=.97211573,v=.2345016,x0=11058.4125,z0=6415.4125
const spine=t=>[x0-8.37*u-v*t,z0-8.37*v+u*t]
function route(a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz)
  const result=walk((_,q)=>[a[0]+dx*(q-.39)/d,a[1]+dz*(q-.39)/d],d+.39)
  assert(!result.blocked&&result.worst<.2,'Obstructed shared access')
  probes+=result.probes
  worst=Math.max(worst,result.worst)
}
const end=spine(-35.5),street=world.roadAt(...end,8,r=>r.id===7636149,true)
assert(street&&street.d<=street.road.half)
route(spine(25.1),end)
const rows=[...world.houses(11058,6414,45)].filter(m=>[-708699813603,-708699806428].includes(m.id))
assert.equal(rows.length,2)
for(const m of rows){
  const batch=()=>new District(world,m.x-.01,m.z-.01,.02,0,1)
  const b=batch(),f=frontage(b,m)
  assert(m.r[8]===3&&f.period==='terrace'&&f.street==='Ayr Road'&&!f.garage)
  assert(!frontagePlan(b,m)?.paths?.length)
  assert.equal(f.units?.length,4)
  assert.deepEqual(f.units.map(q=>q.number).filter(Boolean).map(String),['5'])
  for(const [index,{door:d,steps:q,l,r}] of f.units.entries()){
    assert(!d.observed&&q.l>=l&&q.r<=r&&!q.turn)
    assert(d.nx*u+d.nz*v<-.999)
    const along=(d.z-z0)*u-(d.x-x0)*v
    assert(along> -35.5&&along<25.1)
    route([d.x+.39*d.nx,d.z+.39*d.nz],spine(along))
    checkPanes(batch(),d,q.base+q.y,m.id+(index+1)*2741)
    portals++
  }
}
// Both retired wall lines used to occupy this drive. Check through
// the full length in each direction, from Rogers Road to its head.
area(12698,19035,165)
route([12672.8,19054.1],[12719.65,19035.4])
assert.equal(portals,22)
console.log({portals,probes,worst,triangles})
