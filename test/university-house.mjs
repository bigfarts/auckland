// Check the walkable entrance against the rendered triangles, including
// the changes from the street mesh through to the skyline envelope.
import assert from 'node:assert/strict'
import {Vector3,Ray} from '../vendor/three/three.module.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {blocks} from '../src/auckland/outlook-build.js'
import {houseBuilding,houseMaterials,houseFloor,houseBlocked,houseArcade} from '../src/auckland/university-house.js'
import {houseID,housePoint,level,stairStart,tread,tables} from '../src/auckland/university-house-plan.js'
import {campusVolumes} from '../src/auckland/university-volumes.js'
import {lightGrid} from '../src/auckland/light-grid.js'

const {area,world}=district()
area(1840,-714,246)
const building=world.houses(1840,-714,81,true).find(m=>m.id===houseID)
assert.ok(building)
const material={}
houseMaterials(material)
assert.ok(material.governmentBoards?.isMaterial)
const sky=blocks([[1,-1,[building.r]]])
assert(sky.position.every(Number.isFinite))
const pole=(positions)=>{
  let top=0
  for(let i=1;i<positions.length;i+=3)top=Math.max(top,positions[i])
  return top
}
assert.ok(Math.abs(pole(sky.position)-57.823)<.095)
const position=(u,v)=>{
  const [x,,z]=housePoint(u,0,v)
  return [x,z]
}
const tests=[[0,-4.904],[0,-.971],[-1.818,-2.175],[1.74,-2.69],[-4,-1.9],[12.445,-1.242]]
for(let i=0;i<3;i++)tests.push([0,stairStart+tread*(i+.5)])
const counts=[]
for(const stage of [0,1,2]){
  const b=new District(world,1800,-720,60,stage,1)
  assert(houseBuilding(b,building))
  assert(!houseBuilding(b,{id:0}))
  const parts=b.finish().parts
  let high=0,total=0
  const floorTests=tests.map(([u,v])=>{
    const [x,z]=position(u,v)
    assert(houseArcade(houseID,x,z))
    assert(!houseBlocked(x,z))
    const y=houseFloor(x,z)
    assert(y!=null)
    return {u,v,y,top:-Infinity,ray:new Ray(new Vector3(x-b.ox,y+.066,z-b.oz),new Vector3(0,-1,0))}
  })
  const hit=new Vector3(),a=new Vector3(),p=new Vector3(),q=new Vector3()
  for(const {id,i,u,p:positions} of parts){
    assert(positions.every(Number.isFinite)&&u.every(Number.isFinite),id)
    high=Math.max(high,pole(positions))
    total+=i.length/3
    for(let k=0;k<i.length;k+=3){
      a.fromArray(positions,i[k]*3)
      p.fromArray(positions,i[k+1]*3)
      q.fromArray(positions,i[k+2]*3)
      if(Math.min(a.y,p.y,q.y)>level+.07||Math.max(a.y,p.y,q.y)<level-.46)continue
      for(const t of floorTests)if(t.ray.intersectTriangle(a,p,q,true,hit))t.top=Math.max(t.top,hit.y)
    }
  }
  for(const {u,v,y,top} of floorTests){
    assert(Math.abs(top-y)<.018,`Missing walking surface at ${u},${v} in stage ${stage}, ${top} vs ${y}`)
  }
  assert(Math.abs(high-57.902)<.09)
  counts.push(total)
}
for(const [x,z] of tables)assert(houseBlocked(...position(x,z)))
assert(!houseArcade(houseID,...position(0,-.36)))
assert(houseBlocked(...position(0,-.36)))
assert.equal(houseFloor(...position(0,-5),level-3),null)
assert.equal(campusVolumes(-1),undefined)
for(const id of [3972960,3972964]){
  assert(houseArcade(id,...position(0,-26)))
  assert.deepEqual(campusVolumes(id),[])
}
for(const quality of [0,1]){
  const [x,z]=position(0,-3.47),y=level+1.67
  const options=quality?{n:96,h:48,spacing:.68,ratio:6,below:14}:{n:64,h:36,spacing:1,ratio:6,below:11}
  const {n,h}=options
  const g=new Uint32Array(n*n*h)
  const {x0,z0,y0,step}=lightGrid(world,g,{...options,quality},false,{x,y,z})
  const cell=(u,v,height)=>{
    const [p,q]=position(u,v)
    return g[Math.floor((p-x0)/step)+Math.floor((q-z0)/step)*n+Math.floor((height-y0)/step)*n*n]
  }
  assert.equal(cell(0,-3.47,y),0,'porch must be open at eye level')
  assert(cell(0,-3.47,42.19),'porch missing from the light grid')
  assert(cell(0,1.98,y),'closed door must lead to the house')
}
console.log('Old Government House triangles',counts,sky.index.length/3,'skyline, all porch and terrace surfaces supported')
