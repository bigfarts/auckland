// Check the sole mesh itself and the instanced receiver in the same
// world coordinates, across both gradients on a sloping footpath.
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {walkingGroup} from '../src/auckland/walking-group.js'
import {supportPlane} from '../src/auckland/walking-contact.js'

const local={x:-1400,alt:35,z:1822,yaw:1.6,pitch:0,mode:0}
const [x,z,yaw]=toVilla(local.x,local.z,local.yaw)
const y=local.alt-home.alt
const c=Math.cos(yaw),s=Math.sin(yaw)
let across=0,along=0,calls=0
const traffic={group:new T.Group()},scene=new T.Scene()
scene.add(traffic.group)
const detail=new T.MeshLambertMaterial({vertexColors:true})
const region={
  traffic,mat:{detail},
  floor(X,Z,prior){
    calls++
    assert(Math.abs(prior-y)<1e-6)
    const u=X-x,v=Z-z
    return y+(c*u-s*v)*across+(s*u+c*v)*along
  }
}
for(const g of [-.28,-.08,0,.01,.19]){
  for(const h of [-.16,0,.16]){
    across=g;along=h
    const plane=supportPlane(region,local)
    assert(Math.abs(plane.across-g)<1e-8)
    assert(Math.abs(plane.along-h)<1e-8)
    const saved=calls
    assert.equal(supportPlane(region,local,plane),plane)
    assert.equal(calls,saved)
  }
}
const step=supportPlane({floor:(u,v)=>y+((u-x)*c-(v-z)*s>.05?.15:0)},local)
assert(Math.abs(step.across)<1e-8&&Math.abs(step.along)<1e-8)

globalThis.requestAnimationFrame=()=>1
globalThis.cancelAnimationFrame=()=>{}
const walk=walkingGroup(region)
const guest={name:'Walk',id:1,colour:0x219678}
walk.update([guest])
walk.move(1,{...local})
const eye={...local,x:local.x+3.5}
const dt=1/60
assert(walk.step(eye,dt))
const p=walk.people.get(1),mat=new T.Matrix4()
const contact=scene.getObjectByName('Walking contact')
assert.equal(contact.count,2)
let worst=0
const point=new T.Vector3()
for(let i=0;i<240;i++){
  p.avatar.animate(dt,1.45,0,false,p.plane)
  let low=Infinity
  for(const {shoe} of p.avatar.feet){
    shoe.updateMatrix()
    const vertices=shoe.geometry.attributes.position
    for(let j=0;j<vertices.count;j++){
      point.fromBufferAttribute(vertices,j).applyMatrix4(shoe.matrix)
      low=Math.min(low,point.y-point.x*across-point.z*along)
    }
  }
  worst=Math.max(worst,Math.abs(low))
}
assert(worst<.004,'planted feet at most 4 mm above or below the surface, got '+worst)
for(let k=0;k<170;k++)walk.step(eye,dt)
assert(!walk.step(eye,dt),'still frame should be idle')
assert(traffic.visibleVisitors===1)
for(let i=0;i<2;i++){
  contact.getMatrixAt(i,mat)
  const {x:u,z:v}=p.avatar.feet[i].shoe.position
  assert(Math.abs(mat.elements[13]-local.alt-u*across-v*along)<.0001)
  assert(Math.abs(contact.geometry.attributes.clearance.getX(i))<.001)
}
walk.move(1,{...local,mode:1})
walk.step(eye,dt)
assert(!contact.visible)
walk.move(1,{...local,mode:2})
walk.step(eye,dt)
assert(!p.avatar.root.visible&&!contact.visible)
walk.move(1,{...local})
walk.step(eye,dt)
assert(contact.visible)
walk.step({...eye,x:eye.x+178},dt)
assert(!contact.visible)
walk.step(eye,dt)
assert(contact.visible)
walk.update([])
walk.step(eye,dt)
assert(!contact.visible)
walk.dispose()
assert.equal(scene.children.length,1)
assert(!traffic.group.children.length)
detail.dispose()
console.log('Footing, stance, grade, crossing a kerb, travel modes, cleanup. Maximum stance error',worst)
