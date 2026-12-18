// Test the negative space behind the customer glass as well as the
// furniture. A crossed roof slab passes a vertex-finiteness test but
// obscures the entire store from the footpath.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {hallLayout} from '../src/auckland/architecture-hall-plan.js'
import {hallShell} from '../src/auckland/architecture-hall-shell.js'
import {localHall} from '../src/auckland/architecture-hall-front.js'
import {profile} from '../src/auckland/architecture-elevation.js'
import {showroom} from '../src/auckland/architecture-showroom-plan.js'
import {displayFloors} from '../src/auckland/architecture-showroom-floors.js'
import {roofColour} from '../src/auckland/homes.js'
import {Triangle,Box3,Vector3} from '../vendor/three/three.module.js'

const sites=[[3824531,-3674,-13976],[3860165,-3615,-14967],[4679330,-3186,-14052],
  [4097344,13969,8461],[4678993,10587,14856],[3674354,-10591,2532]]
const {area,world}=district()
const kinds=new Set(),failures=[]
const point=new Vector3(),tri=new Triangle()
let rooms=0,checks=0,faces=0
for(const [id,x,z]of sites){
  area(x,z,422)
  const b=new District(world,x-285,z-285,570,0,1)
  const m=[...world.houses(x,z,194)].find(m=>m.id===id),p=profile(m)
  const layout=hallLayout(b,m,p)
  const fromFloor=new Set((displayFloors(b,2)||[]).map(pair=>pair[1]))
  hallShell(b,m,.1*m.r[2],p,roofColour(m.r[5]))
  const envelope=b.finish().parts
  for(const u of layout.units){
    const q=showroom(b,u,layout)
    if(!q)continue
    const {e}=u
    rooms++
    kinds.add(q.kind)
    assert(fromFloor.has(q))
    assert(q.depth>3&&q.top-q.y>2)
    assert(q.door-q.span*.5>q.left&&q.door+q.span*.5<q.right)
    const box=new Box3(new Vector3(q.left+.067,q.base+.039,-q.depth+.035),
      new Vector3(q.right-.067,q.top-.042,.166))
    const local=(v,p,i)=>{
      point.fromArray(p,3*i)
      const x=point.x+b.ox-e.cx,z=point.z+b.oz-e.cz
      v.set(x*e.nz-z*e.nx,point.y,x*e.nx+z*e.nz)
    }
    for(const {id:key,p,i} of envelope){
      for(let j=0;j<i.length;j+=3){
        local(tri.a,p,i[j])
        local(tri.b,p,i[j+1])
        local(tri.c,p,i[j+2])
        checks++
        if(box.intersectsTriangle(tri))failures.push(id+' '+u.name+' '+key)
      }
    }
  }
  const near=new District(world,b.ox,b.oz,b.size,0,1)
  localHall(near,m,p,layout)
  for(const a of near.finish().parts){
    if(a.id==='balustrade')for(let i=0;i<a.u.length;i+=8){
      if(a.u[i]===-9&&a.u[i+1]===4096)faces++
    }
  }
}
assert.equal(failures.length,0,JSON.stringify([...new Set(failures)]))
assert(rooms>=38&&faces>=rooms&&kinds.size>=10)
console.log({rooms,kinds:[...kinds],checks,faces})
