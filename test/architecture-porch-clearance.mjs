// node test/architecture-porch-clearance.mjs
// Trace native triangles against the edges of the number board, wall
// light and door jamb. Also exercise a low canopy and a balcony over a bay.
import assert from 'node:assert/strict'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {homes} from '../src/auckland/homes.js'

const {area,world}=district()
const A=new Vector3(),B=new Vector3(),C=new Vector3(),hit=new Vector3()
function first(parts,origin,direction){
  const ray=new Ray(origin,direction)
  let t=Infinity
  for(const {p,i,id} of parts){
    if(id==='archRecess')continue
    for(let j=0;j<i.length;j+=3){
      A.fromArray(p,3*i[j]);B.fromArray(p,3*i[j+1]);C.fromArray(p,3*i[j+2])
      if(!ray.intersectTriangle(A,B,C,false,hit))continue
      const d=origin.distanceTo(hit)
      if(d<t)t=d
    }
  }
  return t
}

function house(x,z,id){
  area(x,z,223)
  const m=[...world.houses(x,z,6,true)].find(q=>q.id===id)
  assert(m,'Missing house '+id)
  const b=new District(world,m.x-.01,m.z-.01,.02,0,1)
  const f=frontage(b,m)
  homes(b)
  const mesh=b.finish()
  for(const p of mesh.parts){
    assert(p.p.every(Number.isFinite))
    assert(p.i.every(i=>i>=0&&i*3<p.p.length))
  }
  function point(q,u,v,y){
    return new Vector3(q.x-b.ox+u*q.nz+v*q.nx,y,q.z-b.oz-u*q.nx+v*q.nz)
  }
  function depth(q,u,y,v=.813){
    return v-first(mesh.parts,point(q,u,v,y),new Vector3(-q.nx,0,-q.nz))
  }
  const steps=stepPlan(world,m,f)
  return {b,f,mesh,point,depth,steps,base:m.r[2]*.1,entry:m.r[2]*.1+steps.y}
}

let plaques=0,approaches=0
for(const [x,z,id,number,trim,postSetback] of [
  [-208,672,3989408,'4','villa'],[-5281,-11532,3876268,'21',true],[13441,37884,4224596,'52',true],
  [-6440,8054,3769170,'69',true,.064],[22946,-8166,4261410,'33A',false,.064],
  [-10945.05,431.25,3715226,'16',false,.068]
]){
  const {b,f,mesh,depth,entry,point,steps}=house(x,z,id)
  const q=f.door
  // The horizontal strip should run right into each casing. Check the
  // last few millimetres, and stay on the outside of the painted jamb.
  if(trim)for(const side of [-1,1]){
    const at=x=>depth(q,side*x,entry+.704,.178)
    if(trim==='villa'){
      // The surveyed older plan now has a 736 mm half-opening and
      // 106 mm casing. Sample inside and outside the timber jamb.
      assert(Math.abs(at(.629)+.086)<.001,'Blocked villa sidelight '+id)
      assert(Math.abs(at(.837)-.081)<.001,'Missing villa casing '+id)
      assert(Math.abs(at(.847)-.034)<.001,'Missing siding at villa casing '+id)
    }else assert(Math.abs(at(.629)-.107)<.001,'Missing trim at casing '+id)
  }
  const board=mesh.labels.find(([text,,,,,,,,,type])=>text===number&&type==='vinyl')
  assert(board)
  const [,bx,by,bz,,width,height]=board
  const u=(bx+b.ox-q.x)*q.nz-(bz+b.oz-q.z)*q.nx
  const v=(bx+b.ox-q.x)*q.nx+(bz+b.oz-q.z)*q.nz
  const face=postSetback?steps.depth-postSetback+.026:.097
  assert(Math.abs(v-face-.009)<.001)
  for(const off of [-.48,-.37,-.14,.03,.14,.37,.48])for(const h of [-.46,0,.46]){
    const d=depth(q,u+off*width,by+h*height,Math.max(.813,v+.4))
    assert(d>face-.001&&d<face+.006,'Plate obscured '+id)
    plaques++
  }
  if(postSetback){
    // The fixing block meets solid post material behind its face. Its
    // leading edge must stay outside the walking line of the doorway.
    const post=depth(q,u,by,face-.024)
    assert(post>=face-.046&&post<=face-.025)
    assert(Math.abs(u)-width*.5-.021>.547)
    for(const lateral of [-2.232,-1.1,0,1.1,2.232])for(const part of [-.4,-.2,0,.2,.4]){
      const eye=point(q,lateral,6,entry+1.424)
      const target=point(q,u+part*width,v,by)
      const at=first(mesh.parts,eye,target.clone().sub(eye).normalize())
      assert(at>eye.distanceTo(target)-.002,'Number hidden from approach '+id)
      approaches++
    }
  }
  const s=mesh.canopyLights.find(v=>v[6]===2)
  assert(s)
  const t=(s[0]-q.x)*q.nz-(s[1]-q.z)*q.nx
  const span=s[5]>.17?.067:.052
  for(const k of [-1,-.5,0,.5,1])for(const h of [-.052,0,.052]){
    const d=depth(q,t+k*span,s[2]+h)
    assert(d>.15&&d<.229,'Porch light obscured '+id)
  }
}

// The first two rays pass behind the old diagonal braces over garages.
// The last three skim above a door, below the narrow soffit battens.
for(const [x,z,id,xOff,h,bay] of [
  [-5240,-11485,3876246,-1.217,2.328,true],
  [1608,3846,3918147,.851,2.226,true],
  [-12075,-3472,2724198,0,2.121],
  [1572,3822,3918150,.417,2.141],
  [7754,14942,4059286,.431,2.162]
]){
  const {base,f,entry,depth}=house(x,z,id)
  const g=f.garage??f.wing?.garage
  const d=bay?depth(g,xOff,base+g.y+h):depth(f.door,xOff,entry+h)
  assert(d<-.036&&d>-.216,'Balcony fitting across leaf '+id)
}

{
  const {f,mesh,entry,point}=house(22488,4239,-182263355919)
  const at=(u,v)=>first(mesh.parts,point(f.door,u,v,entry+2.6),new Vector3(0,-1,0))
  // Compare the same point on each side of the overhanging roof.
  // The actual roof must remain above the cap to the outer fold.
  const fold=2.6-at(-.958,.364)
  assert(fold>2.143&&fold<2.154)
  assert(2.6-at(-.958,.17)>fold+.073)
  assert(2.6-at(-.958,.245)>fold+.004)
}
console.log({trim:8,plaques,approaches,lights:90,balcony:5,roof:3})
