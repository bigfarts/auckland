// node test/byron-house.mjs [byron.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {byron,byronOffice,byronEntry,byronFloor,byronBeds,run,origin,postDepth} from '../src/auckland/architecture-byron-plan.js'
import {byronPlants} from '../src/auckland/architecture-byron-arcade.js'
import {byronVolumes} from '../src/auckland/architecture-byron-light.js'
import {byronHouse} from '../src/auckland/architecture-byron.js'
import {checkedPlant} from '../src/auckland/architecture-plant-check.js'
import {laneStamp} from '../src/auckland/architecture-plan-stamp.js'
import {insideArcade} from '../src/auckland/architecture-walk.js'
import {publicFloor} from '../src/auckland/architecture-public-walk.js'
import {blocks,outlook} from '../src/auckland/outlook-build.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {lightGrid} from '../src/auckland/light-grid.js'
import {footprint} from '../src/survey/geometry.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'

const {world,area}=district()
area(2085,-7311,390)
const m=[...world.houses(2085,-7311,30)].find(m=>m.id===3788511)
const {r,s,id}=m
const {point}=byron
const raw=gunzipSync(Buffer.from(readFileSync('Auckland-data/skyline.js','utf8').split('"')[3],'base64'))
const high=JSON.parse(raw).skyline.find(([i,j])=>i===1&&j===-7)[2].find(q=>q[0]===id)
const controls=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):null
assert(byronOffice(r)&&byronOffice(high))
assert.deepEqual(checkedPlant(r),[3346293537,[4,46,13817300]])
const f=footprint(r,s)
assert.equal(f.name,'PD Insurance House')
assert.equal(f.stamp,3888412673)
assert(Math.abs(f.base+f.height-78.986)<.001&&Math.abs(f.base+f.lower-26.107)<.001)
for(const index of [0,1,2,3,4,6,7,8,9,10,11,12,13,14]){
  const stale=structuredClone(r)
  if(Array.isArray(stale[index]))stale[index].push(1)
  else stale[index]=(stale[index]??0)+1
  assert(!byronOffice(stale)&&!byronVolumes(stale)&&!byronHouse({},stale))
  assert(!byronEntry({r:stale},...point(10,4),.22))
}
const route=s.r.find(q=>q[0]===1257632208)
assert.equal(laneStamp(route),1436407726)
const blocked=(x,z,radius=.21)=>world.blocked(x,z,radius,q=>!insideArcade(q,x,z,radius,world))
const pavement=[]
for(let k=0;k<4;k++){
  const u=origin+(k+.5)*run
  for(let j=1;j<=80;j++){
    const [x,z]=point(u,.265+.1312*j)
    assert(!blocked(x,z))
    const level=publicFloor(x,z,world)
    assert.equal(level,byronFloor(x,z,world))
    assert(level>19.35&&level<19.56)
    pavement.push([x,z,level])
  }
  assert(blocked(...point(u,-.2)))
}
for(let k=0;k<=4;k++)assert(blocked(...point(origin+k*run,postDepth)))
for(const [u,v] of byronBeds)assert(blocked(...point(u,v)))
const plants=[]
byronPlants(new District(world,m.x-58,m.z-58,116,0,2),(_,p,h)=>{
  const level=byronFloor(...p,world)
  plants.push(p)
  assert(blocked(...p)&&h>level+.346&&h<level+.788)
})
assert(plants.length>36&&plants.length<61)
const travel=[]
for(let i=16;i<20;i+=2){
  const p=route[7]
  for(let step=0;step<=400;step++){
    const u=(p[i]+(p[i+2]-p[i])*step/400)*.05+s.x
    const v=(p[i+1]+(p[i+3]-p[i+1])*step/400)*.05+s.z
    const [x]=byron.local(u,v)
    if(x<.36||x>39.51)continue
    assert(!blocked(u,v,.451))
    travel.push([u,v])
  }
}
assert(travel.length>260)

// The roof shades the arcade. Its glazed hips admit skylight and the
// light transport cells below them must remain open on both grids.
for(const quality of [0,1]){
  const [x,z]=point(20,6),y=21.1
  const options=quality?{n:96,h:48,spacing:.68,ratio:6,below:14}:{n:64,h:36,spacing:1,ratio:6,below:11}
  const {n,h}=options
  const g=new Uint32Array(n*n*h)
  const {x0,z0,y0,step}=lightGrid(world,g,{...options,quality},false,{x,y,z})
  const cell=(u,v,height)=>{
    const [p,q]=point(u,v)
    return g[Math.floor((p-x0)/step)+Math.floor((q-z0)/step)*n+Math.floor((height-y0)/step)*n*n]
  }
  for(let u=1;u<39;u++)for(let v=1;v<13;v++)assert.equal(cell(u,v,y),0)
  for(const u of [5.2,15.02,24.83,34.63]){
    assert(cell(u,-1,y))
    assert(cell(u,4,25.35))
    assert.equal(cell(u,8.28,24.4),0)
  }
  // The inner valley rises over the arcade. Check both the clear gap
  // and the solid plane on each side of its measured fall.
  for(let i=1;i<4;i++){
    const u=origin+i*run
    assert.equal(cell(u,1.22,23.61),0)
    assert(cell(u,1.22,25.21))
    assert(cell(u,3.952,23.61))
  }
}

const probes=[[31,-3,33.209],[33,-12,43.032],[31,-21,47.468],
  [14,-6,71.993],[19,-22,74.673],[16,-14,78.593]]
for(const x of [5.246,14.992,24.787,34.632]){
  for(const d of [-3,-1.5,0,1.5,3])probes.push([x+d,5.13,25.82-Math.abs(d)*.588])
  probes.push([x,8.6,24.062])
}
const checks=probes.map(([x,z,h])=>[...point(x,z),h])
function errors(mesh,data){
  const ray=rays(data,true)
  for(const q of mesh)ray.mesh(...q)
  return ray.error()
}
function summary(mesh){
  const e=errors(mesh,controls).sort((a,b)=>a-b)
  return [.5,.9,.95].map(f=>+e[Math.floor(e.length*f)].toFixed(3))
}
function districtMesh(level){
  const d=new District(world,m.x-.05,m.z-.05,.1,level,1)
  homes(d)
  return d
}
const count=[],laser=[]
for(let level=0;level<=4;level++){
  const mesh=[]
  if(level<=2){
    const d=districtMesh(level),hit=districtHeights([d])
    for(const [x,z,y] of pavement){
      let supported=false
      hit(x,z,(mat,h)=>{
        if(mat==='archBlock'&&Math.abs(h-y)<.003)supported=true
        assert(h<=y+.085||h>=y+2.294)
      })
      assert(supported)
    }
    for(const [x,z]of travel){
      let cover=false
      hit(x,z,(_,h)=>{
        assert(h>world.terrain(x,z)+2.178)
        cover=true
      })
      assert(cover)
    }
    for(const [x,z] of plants){
      const [u,v]=byron.local(x,z)
      const soil=byronBeds.find(([a,b,w,h])=>Math.abs(u-a)<w*.5&&Math.abs(v-b)<h*.5)?.[4]
      let filled=false
      hit(x,z,(mat,y)=>{if(mat==='paint'&&Math.abs(y-soil)<.003)filled=true})
      assert(filled)
    }
    const glass=d.batches.get('urbanGlass')
    assert(glass)
    const keys=new Set()
    for(let i=0;i<glass.u.length;i+=2){
      if(Math.floor(glass.u[i]/512)===1){
        const tag=Math.floor(glass.u[i+1]/128)
        assert(tag<0)
        keys.add(-1-tag)
      }
    }
    assert(keys.size>=15)
    const {parts,solids}=d.finish()
    assert.equal(solids.length,5+byronBeds.length)
    for(const [u,v,w,d,a] of solids)for(const [x,z] of travel.concat(pavement)){
      const dx=x-u,dz=z-v,c=Math.cos(a),s=Math.sin(a)
      assert(Math.abs(dx*c-dz*s)>w+.214||Math.abs(dx*s+dz*c)>d+.214)
    }
    for(const q of parts)mesh.push([q.p,q.i,d.ox,d.oz])
    count.push(mesh.reduce((a,q)=>a+q[1].length/3,0))
  }else{
    const far=level===3?blocks([[1,-7,[high]]]):outlook(raw,true).city
    mesh.push([far.position,far.index,0,0])
    if(level===3)count.push(far.index.length/3)
  }
  const e=errors(mesh,checks)
  assert(Math.max(...e)<.154,[level,...e.map(v=>v.toFixed(2))])
  if(controls&&level<4)laser.push(summary(mesh))
}
assert(count.every((n,i)=>n>0&&n<[5600,4600,2800,650][i]))
if(controls){
  // Invalidating only the name restores the previous office mesh and
  // retains the plate and cabinet signatures on every surveyed roof.
  const old=r[9]
  try{
    r[9]+=' '
    assert(!byronOffice(r)&&checkedPlant(r))
    const b=districtMesh(0)
    const prior=summary(b.finish().parts.map(q=>[q.p,q.i,b.ox,b.oz]))
    console.log({prior,laser})
    assert(laser.every(([median,p90])=>median<.17&&p90<prior[1]))
  }finally{r[9]=old}
}
console.log({rays:controls?.length,count,travel:travel.length,approach:pavement.length})
