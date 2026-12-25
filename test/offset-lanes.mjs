// node test/offset-lanes.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {backLanes} from '../src/auckland/streetscape-back-lanes.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {nearSegment,within} from '../src/auckland/world-math.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {roadLayers} from '../src/auckland/paving.js'
import {kerbOutline} from '../src/auckland/streetscape-curbs.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {walking} from '../scripts/auckland/inner-step-walk.mjs'

const {world,area,get}=district(),walk=walking(world)
let probes=0,worst=0
const sites=[
  ['-7_6',3719386,3719387,1562120470,1213496292,-7778.35,7560.2,[
    [[-16.09,15.65],[-15.71,6.78],[-13.45,3.18],[-8.93,1.41],
      [-5.16,1.71],[-2.98,2.29],[-.61,4.47],[-.27,9.77],[2.65,9.83]],
    [[-3.584,-7.58],[-5.925,-5.846],[-6.167,1.58]],[[.04,.12],[-.162,4.703]]
  ]],
  ['3_9',4121023,4121025,150585351,1513924335,3658,11006.15,[
    [[-2.45,29.36],[-2.56,9.12],[-2.48,.23]],
    [[5.977,-1.28],[4.47,2.19],[.57,3.63],[-2.64,4.36]],[[0,.092],[0,3.86]]
  ]]
]
for(const [key,id,owner,street,path,x,z,courses] of sites){
  area(x,z,168)
  const s=get(key)
  const paths=q=>backLanes(world,q).filter(p=>p.backLane===id)
  const yard=paths(s),mouths=yard.filter(p=>!p.joined)
  assert.equal(mouths.length,1)
  assert.equal(paths({...s,parcels:null}).length,0)
  for(const i of [id,owner])assert(!paths({...s,b:s.b.filter(r=>r[0]!==i)}).length)
  for(const i of [street,path])assert(!paths({...s,r:s.r.filter(r=>r[0]!==i)}).length)
  const [road]=mouths
  assert(world.roadAt(road.bx,road.bz,1,r=>r.id===street))
  assert(sealDistance(world,road.bx,road.bz)<-.12)
  const m=[...world.houses(x,z,12,true)].find(o=>o.id===id)
  const g=frontage({region:world},m).garage
  assert(Math.hypot(g.x-x,g.z-z)<.001)
  const point=([u,t])=>[x+g.nz*u+g.nx*t,z-g.nx*u+g.nz*t]
  const walls=[]
  for(const level of [0,1]){
    const b=new District(world,x-39,z-39,78,level,1)
    const all=accessPaths(b)
    for(const p of yard)assert(all.includes(p)&&p.observed&&p.drive&&p.enclosed)
    const {kerbs}=roadLayers(b,3)
    const hits=kerbs.flatMap(({x,z,rings})=>rings.flatMap((ring,j)=>
      kerbOutline(b,x,z,ring,!!j,mouths,[]).events))
    assert.equal(hits.length,1)
    walls.push(...boundaryRuns(b))
  }
  const paved=(x,z)=>yard.some(p=>{
    const dx=p.bx-p.ax,dz=p.bz-p.az,u=x-p.ax,v=z-p.az,length=Math.hypot(dx,dz)
    const t=(u*dx+v*dz)/length
    return Math.abs(u*dz-v*dx)<=length*p.half&&t>=-(p.slab?p.half:.172)&&
      t<=length+(p.slab?p.half:p.joined?.056:.16)&&(!p.slab||within(p.slab.flat(),x,z))
  })
  if(id===3719386){
    assert(!paved(...point([-8,6])),'Grass island')
    assert(world.roadAt(...point([2.65,9.83]),.16,r=>r.id===1034316247))
  }else assert(!paved(...point([3,12])),'Lawn east of Hall Avenue drive')
  for(const course of courses){
    const lengths=[0]
    for(let i=1;i<course.length;i++){
      const [a,b]=point(course[i-1]),[c,d]=point(course[i])
      assert(!trunkInPath(a,b,c,d,.31,world))
      lengths.push(lengths.at(-1)+Math.hypot(a-c,b-d))
    }
    const span=lengths.at(-1)
    const at=(_,d)=>{
      let j=course.length-2
      while(j>0&&d<lengths[j])j--
      const t=(d-lengths[j])/(lengths[j+1]-lengths[j])
      return point(course[j].map((q,i)=>q*(1-t)+course[j+1][i]*t))
    }
    for(let d=.19;d<span;d+=.08){
      const [u,v]=at(null,d)
      assert(paved(u,v)||sealDistance(world,u,v)<0,'Unsealed gap '+[id,d])
      assert(!walls.some(e=>nearSegment(u,v,e.ax,e.az,e.bx,e.bz)<.34**2))
    }
    const r=walk(at,span)
    assert(!r.blocked&&r.worst<.18,JSON.stringify([id,course,r]))
    probes+=r.probes
    worst=Math.max(worst,r.worst)
  }
}
console.log({probes,worst})
