// node test/architecture-lintels.mjs
// Inspect native house triangles from well outside the fascia. A cladding
// strip, gutter, veranda or ornament across a leaf must fail the same ray.
import assert from 'node:assert/strict'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {trimBetween} from '../src/auckland/architecture-panelling.js'
import {fitLeaf,lintelReturn} from '../src/auckland/architecture-lintels.js'
import {homes} from '../src/auckland/homes.js'
import {roofHistory} from '../src/auckland/architecture-history.js'

// Opening cuts already sorted by cutWall, including overlapping jamb
// margins, a high-level light and a short gap at the right corner.
{
  const cuts=[[-3,-2,.4,2],[-2,-1,.4,2],[-1,0,3,4],[.3,1.8,.4,2]]
  const pieces=[]
  trimBetween(cuts.map(([l,r,a,c])=>({l,r,a,c})),-2.5,1.91,.7,.8,.1,(l,r)=>pieces.push([l,r]))
  assert.equal(pieces.length,1)
  assert(Math.abs(pieces[0][0]+.9)<1e-9&&Math.abs(pieces[0][1]-.2)<1e-9)
}

// A steep gable spans the whole landing. The low corners cannot dictate
// the leaf height on axis, and a side door has to fit below the actual lip.
{
  const e={x:-3,z:0,u:3,v:0,cx:0,cz:0,nx:0,nz:1,w:6,left:[-.6,1],right:[.6,1]}
  const skin=(x,z)=>12.93-Math.abs(x)*.36-z*.27
  skin.style=1
  const c={e,skin,low:10,high:1.85,over:.367,cuts:[0,.5,1],offset:0}
  const porch={room:2.713,l:-2.9,r:2.9,canopy:true}
  assert.equal(fitLeaf(c,0,.948,0,2.183,1.803,porch),2.183)
  assert(porch.shelter>2.45)
  const h=fitLeaf(c,1.7,1,0,2.183,1.803)
  assert(h>=1.84&&h<2.03)
  for(const p of c.points)p.bottom=.198
  const old=structuredClone(c.points)
  const faces=[],b={face:(mat,trim,...pts)=>faces.push(pts.slice(0,4))}
  assert(lintelReturn(b,1,c.points[1],c.points[2],.5,1,c.heads,0))
  assert.deepEqual(c.points,old)
  assert(faces.length>=6)
  for(const quad of faces)for(const [x,y,z] of quad){
    assert(Number.isFinite(x+y+z))
    if(x>=1.2&&x<=2.2)assert(y>=10+h+.031)
  }
}

const {area,world}=district()
const v=new Vector3(),a=new Vector3(),b=new Vector3(),c=new Vector3()
function first(parts,origin,direction){
  const ray=new Ray(origin,direction)
  let distance=Infinity
  for(const {id,p,i} of parts){
    if(id==='archRecess')continue
    for(let j=0;j<i.length;j+=3){
      a.fromArray(p,3*i[j])
      b.fromArray(p,3*i[j+1])
      c.fromArray(p,3*i[j+2])
      if(ray.intersectTriangle(a,b,c,false,v))distance=Math.min(distance,origin.distanceTo(v))
    }
  }
  return .812-distance
}

// Coordinates locate the surveyed houses. The test derives wall, opening,
// threshold and direction from the worker. Sample height is above that sill.
const cases=[
  [-88,-3581,3835677,true,2.298],
  [13441,37884,4224596,true,.195],
  [14919,4096,4069192,true,2.035],
  [-208,672,3989408,false,.704,true],
  [-5281,-11532,3876268,false,.704],
  [22362,4003,4112707,false,1.889],
  [4734,-3164,3802133,false,1.787],
  [15523,9350,4055598,false,1.854]
]
let probes=0
for(const [x,z,id,garage,h,villa]of cases){
  area(x,z,225)
  const m=[...world.houses(x,z,7,true)].find(q=>q.id===id)
  assert(m,'Missing house '+id)
  if(villa)assert.equal(roofHistory(m),1,'The villa control retains its pre-1950 plan')
  for(const level of [0,1]){
    const d=new District(world,m.x-.01,m.z-.01,.02,level,1)
    const f=frontage(d,m)
    const q=garage?f.garage:f.door
    assert(q,'Missing aperture '+id)
    const {nx,nz}=q
    const y=m.r[2]*.1+(garage?q.y:stepPlan(world,m,f).y)+h
    homes(d)
    const {parts}=d.finish()
    for(const p of parts){
      assert(p.p.every(Number.isFinite)&&p.u.every(Number.isFinite))
      assert(p.i.every(i=>i>=0&&i*3<p.p.length))
    }
    for(const delta of [-.169,.087,.279]){
      const u=delta*(garage?q.w:.92)
      const at=new Vector3(q.x-d.ox+nz*u+.812*nx,y,q.z-d.oz-nx*u+.812*nz)
      const depth=first(parts,at,new Vector3(-nx,0,-nz))
      // The villa street mesh has two 97 mm raised panels. At walking
      // distance both door types sit in their recessed openings.
      const within=garage?depth>-.27&&depth<-.138:!level?depth>-.22&&depth<.012:
        villa?Math.abs(depth-.097)<.001:depth>.188&&depth<.224
      assert(within,`Obstruction at ${id} detail ${level} at ${h} m, depth ${depth}`)
      probes++
    }
  }
}
console.log({probes})
