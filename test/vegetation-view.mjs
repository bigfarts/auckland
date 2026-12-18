// A copse spans 60 m. Cropping its instances for the main camera must
// retain off-screen shadows, probe views and trees crossing film tiles.
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {treeMeshes} from '../src/auckland/vegetation-lod.js'
import {stride} from '../src/auckland/vegetation-packet.js'

const ox=5040,oz=4140
const group=new T.Group(),camera=new T.PerspectiveCamera(52,1.65,.08,1040)
const probe=new T.PerspectiveCamera(90,1,.16,510)
const mat=new Proxy({
  plantQuality:1,plantLens:camera,plantEye:camera.position,weather:{canopyDay:{value:357}},
},{get(target,key){
  if(String(key).startsWith('tree'))target[key]??=new T.MeshLambertMaterial({name:key})
  return target[key]
}})
const trees=[]
for(const form of ['broad','plume','coast','shrub','plane']){
  for(let i=0;i<16;i++){
    const angle=i*Math.PI/8,r=8+(i%3)*9
    const h=(form==='shrub'?.82:form==='coast'?16:7)*(1+.15*Math.cos(i))
    trees.push({x:r*Math.cos(angle),z:r*Math.sin(angle),y:18+Math.sin(i*.7),
      h,form,rx:.52*h,rz:.31*h,dx:.063*h,dz:-.21*h,
      key:311*i+trees.length,light:11,roll:.21,pitch:-.19})
  }
}
treeMeshes(group,mat,{x:ox,z:oz,trees})
const copse=group.children[0]
const loc=(x,y,z)=>{
  const [a,b]=toVilla(ox+x,oz+z)
  return new T.Vector3(a,y-home.alt,b)
}
group.position.copy(loc(0,0,0))
group.rotation.y=-home.angle
group.updateMatrixWorld(true)
const clip=new T.Matrix4(),instance=new T.Matrix4(),transform=new T.Matrix4()
const frustum=new T.Frustum(),box=new T.Box3()
function outside(mesh,i){
  mesh.getMatrixAt(i,instance)
  transform.multiplyMatrices(clip,mesh.matrixWorld).multiply(instance)
  frustum.setFromProjectionMatrix(transform)
  const g=mesh.geometry
  if(!g.boundingBox)g.computeBoundingBox()
  box.copy(g.boundingBox)
  if(!frustum.intersectsBox(box))return true
  // Near the crop edge test actual vertices. For each rejected tree
  // part at least one plane must exclude its entire surface.
  const p=g.attributes.position.array
  return frustum.planes.slice(0,4).some(({normal:n,constant:c})=>{
    for(let k=0;k<p.length;k+=3)if(n.x*p[k]+n.y*p[k+1]+n.z*p[k+2]+c>=0)return false
    return true
  })
}

// Sorting by the lens must preserve every transform once in the
// original distance band. This includes wholly hidden groups.
function bands(){
  for(const c of copse.cohorts)for(let level=0;level<3;level++){
    const {x:lo,w:hi}=copse.bands[level],expected=[]
    for(let i=0;i<c.count;i++){
      const apron=Math.max(.95,.426/c.data[i*stride+24])
      if(c.distance[i]>=lo-apron&&c.distance[i]<=hi+apron)expected.push(i*stride)
    }
    const n=expected.length
    assert.equal(c.sizes[level],n)
    if(!n)continue
    const order=c.active[level]
    assert.deepEqual(Array.from(order.subarray(0,n)).sort((a,b)=>a-b),expected)
    for(const [mesh] of c.parts[level]){
      if(!mesh.visible)continue
      assert.equal(mesh.count,n)
      for(let i=0;i<n;i++)for(let j=0;j<16;j++)assert.equal(
        mesh.instanceMatrix.array[i*16+j],c.data[order[i]+j])
    }
  }
}
// A turn in place may reorder matrices, but every shoot and its colour
// have to stay paired. Keep this independent of the renderer callbacks.
function shoots(){
  return copse.sprays.filter(mesh=>mesh.visible).map(mesh=>{
    const m=mesh.instanceMatrix.array,c=mesh.instanceColor.array
    return Array.from({length:mesh.count},(_,i)=>
      m.subarray(i*16,i*16+16).join(',')+'/'+c.subarray(i*3,i*3+3).join(',')).sort()
  })
}
let total=0,skipped=0,flowers=0,tips=0,tipSkips=0
function check(){
  camera.updateMatrixWorld(true)
  copse.update(camera)
  bands()
  clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  let pass=0
  for(const mesh of copse.children){
    const tip=mesh.name==='Auckland tips'||mesh.name==='Auckland leaflets'
    if(!mesh.visible||!mesh.isInstancedMesh||!tip&&!mesh.name.startsWith('Auckland tree'))continue
    const full=mesh.count
    if(tip)tips+=full
    else total+=full
    if(mesh.name.includes('Bloom'))flowers+=full
    mesh.onBeforeRender(null,null,camera)
    pass+=mesh.count
    for(let i=mesh.count;i<full;i++){
      if(tip)tipSkips++
      else skipped++
      assert.ok(outside(mesh,i),mesh.name+' crosses the frame')
    }
    mesh.onAfterRender(null,null,camera)
    assert.equal(mesh.count,full)
    mesh.onBeforeRender(null,null,probe)
    assert.equal(mesh.count,full)
    mesh.onAfterRender(null,null,probe)
    mesh.onBeforeShadow()
    assert.equal(mesh.count,full)
  }
  assert.ok(pass>0)
}
camera.position.copy(loc(0,20,0))
let first
for(const yaw of [-1.59,-1.33,-.92,-.28,.17,.21,1.22,2.17,2.81,3.14]){
  camera.lookAt(loc(20*Math.sin(yaw),21,20*Math.cos(yaw)))
  check()
  if(!first)first=shoots()
  // A movement and rotation beneath the refresh thresholds.
  camera.position.x+=.368
  camera.rotateY(.013)
  check()
  camera.position.x-=.368
}
assert.deepEqual(shoots(),first)
// Activating gusts while standing still needs the wider bend allowance.
camera.rotateY(.057)
check()
const submitted=()=>copse.sprays.reduce((n,m)=>n+(m.visible?m.viewCount:0),0)
const still=submitted()
mat.weather.weatherMode={value:1}
check()
assert.ok(submitted()>still)
assert.deepEqual(shoots(),first)
mat.weather.weatherMode.value=0
check()
assert.equal(submitted(),still)
camera.position.copy(loc(64,31,71))
camera.lookAt(loc(0,24,0))
camera.fov=27
camera.updateProjectionMatrix()
copse.update(probe)
check()
for(const x of [0,1200,2400]){
  camera.setViewOffset(3600,2100,x,570,1200,960)
  check()
}
camera.clearViewOffset()
mat.weather.canopyDay.value=209
camera.position.copy(loc(162,36,138))
camera.lookAt(loc(0,24,0))
check()
assert.ok(tips>0&&tipSkips>tips*.2&&tipSkips<tips*.94)
console.log('Leaf views',tips,'shoots,',tipSkips,'outside the lens.')
assert.ok(flowers>0&&skipped>total*.18&&skipped<total*.95)
console.log('Tree view checks passed for',total,'instances,',skipped,'outside the lens and retained for shadow and probe passes.')
