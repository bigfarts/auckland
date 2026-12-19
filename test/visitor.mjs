import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {createVisitor} from '../src/auckland/walking-visitor.js'

const coat=0xa84632,material=new T.MeshLambertMaterial({vertexColors:true})
const a=new T.Vector3(),b=a.clone(),c=a.clone()
let worstFaces=0,worstUpload=0,sharedDisposals=0
material.addEventListener('dispose',()=>sharedDisposals++)

function inspect(mesh){
  const {index,attributes:{position:p,color,normal}}=mesh.geometry
  assert.equal(mesh.material,material)
  assert.ok(!mesh.castShadow&&mesh.receiveShadow)
  for(const attribute of [p,color,normal]){
    assert.equal(attribute.itemSize,3)
    assert.equal(attribute.count,p.count)
    assert.ok(attribute.array.every(Number.isFinite))
  }
  for(let i=0;i<normal.count;i++)assert.ok(a.fromBufferAttribute(normal,i).lengthSq()>.1)
  for(let i=0;i<index.count;i+=3){
    a.fromBufferAttribute(p,index.getX(i))
    b.fromBufferAttribute(p,index.getX(i+1))
    c.fromBufferAttribute(p,index.getX(i+2))
    assert.ok(b.sub(a).cross(c.sub(a)).lengthSq()>1e-22,mesh.name)
  }
  return index.count/3
}

// Check actual transformed soles, not a controller's contact flags.
function bottom(mesh){
  mesh.updateMatrix()
  const p=mesh.geometry.attributes.position
  let lo=Infinity
  for(let i=0;i<p.count;i++)lo=Math.min(lo,a.fromBufferAttribute(p,i).applyMatrix4(mesh.matrix).y)
  return lo
}
const soles=root=>['Left shoe','Right shoe'].map(name=>root.getObjectByName(name))
for(const style of [0,1,2,3,4,5,6,7,31,8371,0xffffffff,Number.MAX_SAFE_INTEGER]){
  const {root,dispose}=createVisitor(style,coat,material)
  assert.ok(root.isGroup&&root.children.length<=8)
  let triangles=0,upload=0,disposed=0
  for(const mesh of root.children){
    triangles+=inspect(mesh)
    mesh.geometry.addEventListener('dispose',()=>disposed++)
    for(const attr of Object.values(mesh.geometry.attributes)){
      if(attr.usage===T.DynamicDrawUsage)upload+=attr.array.byteLength
    }
  }
  worstFaces=Math.max(worstFaces,triangles)
  worstUpload=Math.max(worstUpload,upload)
  assert.ok(triangles<16000&&upload<=36*1024)
  const eyes=root.getObjectByName('Eyes')
  assert.ok(Math.abs(eyes.position.y-1.65)<.015)
  eyes.geometry.computeBoundingBox()
  assert.ok(eyes.geometry.boundingBox.max.z<-.04,'face local -Z')
  for(const shoe of soles(root))assert.ok(Math.abs(bottom(shoe))<1e-6)
  dispose()
  dispose()
  assert.equal(disposed,root.children.length)
}
assert.equal(sharedDisposals,0)

const visitor=createVisitor(5,coat,material)
const {root,animate,dispose}=visitor
const copy=createVisitor(5,coat)
const blue=createVisitor(5,0x254472)
for(const mesh of root.children){
  const match=copy.root.getObjectByName(mesh.name)
  for(const key of ['color','position','normal'])assert.deepEqual(mesh.geometry.attributes[key].array,match.geometry.attributes[key].array)
}
const colours=o=>o.root.getObjectByName('Jacket').geometry.attributes.color.array
assert.notDeepEqual(colours(copy),colours(blue))
let released=0
copy.root.children[0].material.addEventListener('dispose',()=>released++)
copy.dispose()
blue.dispose()
assert.equal(released,1)

root.position.set(4,6,9)
root.rotation.y=.1
const head=root.getObjectByName('Head'),legs=root.getObjectByName('Sleeves and trousers').geometry
const shoes=soles(root),matrix=legs.attributes.position.array
animate(.1,0,.6)
assert.ok(a.set(0,0,-1).applyQuaternion(head.quaternion).y>.3)
animate(.1,0,-.6)
assert.ok(a.set(0,0,-1).applyQuaternion(head.quaternion).y<-.3)

const hz=60,speed=1.45
const planted=[0,0],steps=[0,0],last=[null,null]
for(let i=0;i<240;i++){
  const y=head.position.y
  animate(1/hz,speed,0)
  const contact=shoes.map(bottom)
  assert.ok(Math.abs(Math.min(...contact))<1e-6)
  if(i<75)continue
  assert.ok(Math.abs(y-head.position.y)<.01)
  shoes.forEach((shoe,j)=>{
    if(contact[j]>.047)steps[j]++
    if(Math.abs(shoe.rotation.x)>1e-7){last[j]=null;return}
    if(last[j]!=null){
      // Local movement cancels the host's forward translation on flat stance.
      assert.ok(Math.abs((shoe.position.z-last[j])*hz-speed)<.001)
      planted[j]++
    }
    last[j]=shoe.position.z
  })
}
assert.ok(steps.every(x=>x>=10)&&planted.every(x=>x>=10))
for(const speed of [2.9,4.6,1e5]){
  for(let i=0;i<60;i++){
    animate(1/hz,speed,Math.sin(i/22)*1.6)
    assert.ok(shoes.every(m=>bottom(m)>-1e-6))
    assert.ok(matrix.every(Number.isFinite))
  }
}
animate(.2,3,0,true)
assert.ok(shoes.every(m=>bottom(m)>.03))
for(let i=0;i<120;i++)animate(1/hz,0,0)
assert.ok(shoes.every(m=>Math.abs(bottom(m))<1e-6))
assert.equal(legs.attributes.position.array,matrix)
assert.ok(legs.attributes.normal.version>500)
assert.deepEqual(root.position.toArray(),[4,6,9])
assert.equal(root.rotation.y,.1)
dispose()
assert.equal(sharedDisposals,0)
material.dispose()
console.log('Visitor gait, sole contact, camera pitch, geometry and disposal passed.',{worstFaces,worstUpload})
