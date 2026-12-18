// node test/architecture-opening-clearance.mjs
// Surveyed partial party walls, including main elevations and low sheds.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {withSeed} from '../src/mesh.js'
import {District} from '../src/auckland/batch.js'
import {hash,within} from '../src/auckland/world.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {roofColour} from '../src/auckland/homes.js'
import {residence} from '../src/auckland/architecture-residence.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {adjoiningShells,coveredSills,clearOpening,entryConflicts,porchLimits} from '../src/auckland/architecture-opening-clearance.js'

// A courtyard interrupts a lower neighbour. A second building starts
// beyond the sill but would leave a door opening straight into its wall.
{
  const e={cx:45,cz:100,nx:0,nz:1,w:10}
  const m={id:1,a:40,b:90,c:50,d:100,x:45,z:95}
  const h={id:2,a:40,b:100,c:48,d:106,s:{x:40,z:100},
    r:[2,[0,0,80,0,80,60,0,60],65,25,30,0,1]}
  h.r[11]=[[20,1,40,1,40,25,20,25]]
  const next={id:3,a:48.5,b:100.5,c:50,d:106,s:{x:48,z:100},
    r:[3,[5,5,20,5,20,60,5,60],67,52,60,0,2]}
  const canopy={...next,id:4,r:[4,next.r[1],65,81,81,0,11]}
  const neighbours=adjoiningShells({houses:()=>[m,h,next,canopy]},m,6)
  assert.equal(neighbours.length,2)
  const runs=coveredSills(neighbours,e)
  assert.deepEqual(runs,[{l:-5,r:-3,top:3},{l:-1,r:3,top:3}])
  assert.deepEqual(clearOpening(runs,1,2,3.5),{x:1,w:2})
  assert.deepEqual(clearOpening(runs,-2,1.5,1),{x:-2,w:1.5})
  assert.equal(clearOpening(runs,1,1.5,1),null)
  assert.equal(clearOpening(runs,-1,2,1,true),null)
  const fit=clearOpening(runs,-1,2,1)
  assert(Math.abs(fit.x+1.565)<1e-8&&Math.abs(fit.w-.87)<1e-8)
  const conflict=entryConflicts(neighbours,e)
  assert(!conflict(-2,1,.4))
  assert(conflict(4,1,.4))
  const f={front:e,neighbours,door:{t:-2,y:.4}}
  assert.deepEqual(porchLimits(f,-5,5),[-2.953,-1.047])
  // Several overlapping outlines can form one solid run.
  assert.equal(clearOpening([{l:-2,r:.5,top:2},{l:-1,r:0,top:2},{l:.3,r:2,top:3}],0,3,.9),null)
}

const {world,area}=district()

// A neighbouring garage meets only the lower part of this elevation.
// Check the active 43.6 m eave and retain the archived 43.9 m reference.
{
  area(-6271.15,-9331.5,145)
  const list=[...world.houses(-6271.15,-9331.5,25)]
  const m=list.find(q=>q.id===3834407),garage=list.find(q=>q.id===3834406)
  const low=m.r[2]*.1
  const next=adjoiningShells(world,m,low).find(h=>h.ring===garage.r[1])
  const wall=edges(corners(m.r[1],m.s)).find(e=>Math.abs(e.x+6279.1)<.01&&Math.abs(e.z+9331)<.01)
  assert(Math.abs(next.top+low-43.6)<.001)
  assert(Math.abs((garage.r[2]+garage.r[3])*.1-43.9)<.001)
  const runs=coveredSills([next],wall)
  assert.equal(clearOpening(runs,-4.27,1,2),null)
  assert.deepEqual(clearOpening(runs,-4.27,1,2.25),{x:-4.27,w:1})
}
let probes=0,panes=0,doors=0
function open(m,e,t,d,h){
  const x=e.cx+t*e.nz+d*e.nx,z=e.cz-t*e.nx+d*e.nz
  probes++
  for(const {id,r,s} of world.houses(x,z,.02,true)){
    if(id===m.id||r[6]===11||r[6]===13||(r[2]+r[3])*.1<h)continue
    if(!within(r[1],x-s.x,z-s.z,.1)||r[11]?.some(q=>within(q,x-s.x,z-s.z,.1)))continue
    assert.fail(`Blocked opening in ${m.id} behind ${id} at ${x}, ${z}, ${h}`)
  }
}

// Check actual emitted glazing and fitted doors on the selected fronts.
// The footprint test here uses independent world-space point containment.
for(const [x,z,id] of [
  [419.35,3123.3,4023377],[72.1,3406.35,4022992],[2581.8,5766.55,4006884],
  [3226,13631.3,4137618],[12591.7,6351.25,4092532],[-1838.65,-8160.1,3832656],
  [-9971,2616.8,3764089],[531.8,3182.25,4023262]
]){
  area(x,z,174)
  const m=[...world.houses(x,z,1)].find(a=>a.id===id)
  const ring=corners(m.r[1],m.s),lines=edges(ring),low=m.r[2]*.1
  for(const level of [0,1]){
    const b=new District(world,x-24,z-24,48,level,1)
    const f=frontage(b,m,lines),e=f.front
    assert(f.door&&stepPlan(world,m,f))
    for(const slot of [f.door,f.garage])if(slot){
      for(const d of [.21,.61])for(let i=0;i<=10;i++)
        open(m,e,slot.t+(i/10-.5)*slot.w,d,low+slot.y+.06)
      doors++
    }
    const face=b.face.bind(b)
    b.face=(mat,colour,a,c,d,g,...rest)=>{
      if(mat==='housePane'&&g){
        const q=[a,c,d,g].map(p=>b.worldPoint(...p))
        const depths=q.map(p=>(p.x-e.cx)*e.nx+(p.z-e.cz)*e.nz)
        const u=q.map(p=>(p.x-e.cx)*e.nz-(p.z-e.cz)*e.nx)
        const l=Math.min(...u),r=Math.max(...u)
        if(r-l>.32&&Math.max(...depths)<.25&&Math.min(...depths)>-.46&&
           l>-.5*e.w&&r<.5*e.w&&Math.max(...depths)-Math.min(...depths)<.055){
          const sill=Math.min(...q.map(p=>p.y))
          for(let j=0;j<=10;j++)open(m,e,l+(r-l)*j/10,.21,sill+.12)
          panes++
        }
      }
      return face(mat,colour,a,c,d,g,...rest)
    }
    withSeed(hash(m.x,m.z,id),()=>residence(b,m,ring,lines,low,null,roofColour(m.r[5])))
    for(const part of b.finish().parts)assert(part.p.every(Number.isFinite))
  }
}
assert(panes>=16&&doors>=16)
console.log({panes,doors,probes})
