// node test/architecture-plinths.mjs
// Intersect the cut ends on a concave ring, a splayed bay, wall
// material changes and a real outlet. Work in district coordinates.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {edges,corners,openingHeight} from '../src/auckland/roofs.js'
import {baseTrim,finishBaseTrims} from '../src/auckland/architecture-foundation.js'
import {eaveContact,residence} from '../src/auckland/architecture-residence.js'
import {partyLevel} from '../src/auckland/architecture-household.js'
import {adjoiningShells} from '../src/auckland/architecture-opening-clearance.js'
import {hash} from '../src/auckland/world.js'
import {withSeed} from '../src/mesh.js'
import {roofColour} from '../src/auckland/homes.js'

const {world,area}=district()
const close=(a,b,tolerance=.00001)=>assert(Math.abs(a-b)<tolerance,a+' vs '+b)
let seams=0,frames=0
const path=[[0,0],[0,7],[3,7],[3,4],[5,4],[6,3],[6,0]]
for(const level of [0,1])for(const turn of [0,.783,1.427,-2.54]){
  const b=new District(world,-8232,16703,60,level,1),p={baseTrims:[]}
  b.at(-8202,18.83,16733,turn,()=>{
    for(const [j,e] of edges(path).entries()){
      const id=j<3?'archBrick':'siding'
      b.at(e.cx,0,e.cz,e.yaw,()=>baseTrim(b,p,-e.w/2,e.w/2,.2,id,0xdbddd2,
        j?[]:[{l:-2,r:-1.2,a:.227},{l:0,r:1,a:.841}]))
    }
  })
  finishBaseTrims(b,p.baseTrims)
  const q=p.baseTrims
  assert.equal(q.length,8)
  for(const [i,a] of q.entries()){
    const c=q[(i+1)%q.length]
    if(i===0){
      assert(!a.end&&!c.start)
      close(a.right.distanceTo(c.left),.8)
      continue
    }
    assert(a.end&&a.end===c.start)
    for(const h of [a,c]){
      const [x,z]=a.end
      close(h.nx*(x-h.left.x)+h.nz*(z-h.left.z),h.depth)
    }
    seams++
  }
  let triangles=0
  for(const {p,i,n} of b.finish().parts){
    triangles+=i.length/3
    for(let k=0;k<n.length;k+=3){
      assert(Math.hypot(n[k],n[k+1],n[k+2])>124)
      assert(Math.max(Math.abs(p[k]),Math.abs(p[k+2]))<40)
    }
  }
  // Three quads per run and two exposed jambs.
  assert.equal(triangles,52)
}

// A change of floor must leave independent solid ends.
{
  const b=new District(world,0,0,10,0,1),p={baseTrims:[]}
  for(const [i,e] of edges([[0,0],[0,4],[5,4]]).slice(0,2).entries()){
    b.at(e.cx,.3*i,e.cz,e.yaw,()=>baseTrim(b,p,-e.w/2,e.w/2,0,'batten',0x656565))
  }
  finishBaseTrims(b,p.baseTrims)
  assert(p.baseTrims.every(r=>!r.start&&!r.end))
  assert.equal(b.finish().parts[0].i.length,60)
}

// Recover the outer faces from emitted vertices. The two dominant
// directions must meet at their outer ends, even far from the origin.
for(const [x,z,id] of [[8698,13601,4138717],[14065,13696,-709709512105],
  [14050,13743,-709709521766],[-6494,-9450,3833973]]){
  area(x,z,190)
  const m=[...world.houses(x,z,42,true)].find(h=>h.id===id)
  assert(m,'Missing home '+id)
  const outline=corners(m.r[1],m.s)
  const b=new District(world,x-20,z-20,40,0,1)
  withSeed(hash(m.x,m.z,id),()=>residence(b,m,outline,edges(outline),m.r[2]*.1,null,roofColour(m.r[5])))
  const strips=[]
  for(const {p,i,id:mat} of b.finish().parts){
    if(mat!=='paint'&&mat!=='plaster')continue
    for(let j=0;j<i.length;j+=3){
      const a=i[j]*3,c=i[j+1]*3,d=i[j+2]*3
      if(Math.abs(p[c+1]-p[a+1])>.0001||Math.abs(p[d+1]-p[c+1]-.122)>.0001||
         Math.abs(p[c]-p[d])+Math.abs(p[c+2]-p[d+2])>.0001)continue
      const dx=p[c]-p[a],dz=p[c+2]-p[a+2],w=Math.hypot(dx,dz)
      if(w>.25)strips.push({l:p.slice(a,a+3),r:p.slice(c,c+3),nx:-dz/w,nz:dx/w})
    }
  }
  const joins=strips.filter(a=>strips.some(c=>a.r.every((v,i)=>v===c.l[i])&&
    Math.abs(a.nx*c.nz-a.nz*c.nx)>.6))
  assert(joins.length>=2,'No continuous outer corners at '+id+' '+joins.length)
  frames+=joins.length
}

// A 2.0 m wall at the adjacent garage gives a misleading 50 cm
// separation. At the long lip the surveyed pitch leaves under 8 cm.
{
  area(8020,12718,148)
  const homes=[...world.houses(8020,12718,15,true)]
  const m=homes.find(q=>q.id===4085744),garage=homes.find(q=>q.id===4085743)
  const low=m.r[2]*.1,e=edges(corners(m.r[1],m.s))[4],skin=()=>low+2.5
  const top=openingHeight(garage,edges(corners(garage.r[1],garage.s)))
  close(partyLevel(e,adjoiningShells(world,m,low)),2)
  const gap=d=>skin()-.147-garage.r[2]*.1-top(e.cx+d*e.nx,e.cz+d*e.nz)
  assert(gap(.576)<.08&&gap(.046)>.16)
  assert(eaveContact(world,m.id,e,skin,.576,skin()))
  assert(!eaveContact(world,m.id,e,skin,.046,skin()))
  assert(!eaveContact(world,m.id,e,()=>skin()+.2,.576,skin()+.2))
}
console.log({seams,frames})
