// Exercise the full museum routes after the worker's ground and the
// architectural meshes have both resolved the local survey.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {museum} from '../src/auckland/architecture-museum.js'
import {court,blockedCourt} from '../src/auckland/architecture-signature.js'
import {memorialPoint as at,memorialLocal,monumentV} from '../src/auckland/architecture-memorial-plan.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {meshVertex,groundStep} from '../src/auckland/streetscape-height.js'
import {homes} from '../src/auckland/homes.js'
import {streetscape} from '../src/auckland/streetscape.js'

const {world,area}=district()
area(2479,405,255)
const sites=[...world.houses(2479,405,140,true)].filter(m=>[4014975,4014979,4015017].includes(m.id))
assert.equal(sites.length,3)

let steps=0,walk=0,samples=0
function route(points,max){
  let prev=null
  for(let j=1;j<points.length;j++){
    const [u,v]=points[j-1],[x,z]=points[j],n=Math.ceil(Math.hypot(x-u,z-v)/.073)
    for(let i=0;i<=n;i++){
      const a=u+(x-u)*i/n,c=v+(z-v)*i/n
      const p=at(a,c)
      const h=court(...p)
      assert(Number.isFinite(h)&&!blockedCourt(...p)&&!world.blocked(...p,.22),'blocked '+[a,c])
      if(prev!==null){
        assert(Math.abs(h-prev)<max,'rise '+[a,c,h,prev])
        if(Math.abs(h-prev)>.1)steps++
      }
      prev=h
      walk++
    }
  }
}
for(const sign of [-1,1]){
  route([[sign*10,.49],[sign*10,68.83]],.195)
  route([[sign*12,11],[sign*20,11],[sign*20,14.3],[sign*41.27,15.85],
    [sign*41.27,18.52],[sign*20,20.55],[sign*20,63.3],[sign*20,65.6]],.051)
}
assert.equal(steps,62)
for(const [u,v] of [[0,35.41],[0,58.7],[18.12,22.2],[18.33,50.2],[16.57,54.1],[4,64.9],[42.3,35]])
  assert(blockedCourt(...at(u,v)))
for(const p of [[2472.55,379.3],[2471.19,387.43],[2479.6,367.8]])
  assert(!world.blocked(...p,.22)&&!blockedCourt(...p)&&Number.isFinite(court(...p)))

// Independent ground medians from BA32 3806. Allow for the upper
// surface of the fitted stone finish above the bare-ground grid.
for(const [u,v,y] of [[9,6,76.74],[5,14,76.62],[4,19,75.59],[6,23,74.57],[8,35,74.24],
  [23,42,74.04],[14,48,73.88],[7,53,73],[9,60,72.92],[9,65,72.76],[41,17,75.59]]){
  for(const sign of [-1,1]){
    const h=court(...at(u*sign,v))
    assert(Math.abs(h-y)<.12,[u,v,h,y].join(' '))
  }
}

for(const level of [0,1,2]){
  const b=new District(world,2400,360,120,level,1)
  const grid=groundStep(b),heights=new Map()
  function sample(x,z){
    const key=x*10000+z
    if(!heights.has(key))heights.set(key,meshVertex(b,x,z,grid))
    return heights.get(key)
  }
  function height(x,z){
    const a=Math.floor(x/grid)*grid,c=Math.floor(z/grid)*grid
    const u=(x-a)/grid,v=(z-c)/grid
    const f=sample(a,c),r=sample(a+grid,c),s=sample(a,c+grid),t=sample(a+grid,c+grid)
    return .132+(u+v<1?f*(1-u-v)+r*u+s*v:t*(u+v-1)+s*(1-u)+r*(1-v))
  }
  for(let i=-424;i<425;i+=2)for(let j=1;j<=690;j+=2){
    const p=at(i*.1+.025,j*.1+.063)
    const h=court(...p)
    if(h==null||blockedCourt(...p))continue
    assert(height(...p)<h-.012,'ground through pavement at '+p)
    samples++
  }
  for(const m of sites){
    const outline=corners(m.r[1],m.s)
    museum(b,m,outline,edges(outline),m.r[2]*.1)
  }
  const mesh=b.finish()
  let top=0
  for(const part of mesh.parts){
    assert(part.p.every(Number.isFinite)&&part.u.every(Number.isFinite))
    assert(part.i.every(i=>i<part.p.length/3))
    for(let i=0;i<part.p.length;i+=3){
      const [u,v]=memorialLocal(part.p[i]+2400,part.p[i+2]+360)
      if(Math.abs(u)<1.4&&Math.abs(v-monumentV)<2)top=Math.max(top,part.p[i+1])
    }
  }
  assert(Math.abs(top-84.78)<.1)
  assert(mesh.parts.some(p=>p.id==='cityRill'))
  assert(mesh.parts.some(p=>p.id==='archLantern'))
  for(const [x,z] of mesh.solids)assert(blockedCourt(x,z))
}
// A lamp or street object on a ramp would stop a walker even if
// the plan itself had a continuous and unoccupied path.
for(let x=2400;x<2530;x+=60)for(let z=360;z<=480;z+=60){
  const b=new District(world,x,z,60,0,1)
  streetscape(b)
  homes(b)
  for(const [a,c] of b.obstacles)if(court(a,c)!=null)assert(blockedCourt(a,c),'unplanned obstruction '+[a,c])
}
console.log({walk,steps,samples})
