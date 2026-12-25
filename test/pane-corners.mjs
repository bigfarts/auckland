// node test/pane-corners.mjs
// A pair of glazing runs near an oblique corner, including one
// foreshortened pane which the roof of a closer shed can hide.
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {dominantWindow,paneInputs,windowCapture} from '../src/auckland/pane-reflection.js'
import {finishSources} from './wgsl-finish.mjs'

const scene=new T.Scene(),root=new T.Group(),mat=new T.MeshBasicMaterial()
root.position.set(17531.4,67.3,-9864.33)
root.rotation.y=-.473
scene.add(root)
const world=(x,y,z)=>root.localToWorld(new T.Vector3(x,y,z))
function pane(w,h,x,z,yaw,material=mat){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material)
  root.add(mesh)
  mesh.position.set(x,0,z)
  mesh.rotation.y=yaw
  return mesh
}
pane(3.21,2.17,-1.71,0,0)
const facing=pane(1.87,1.65,1.51,.58,-.62)
facing.geometry=facing.geometry.toNonIndexed()
const roof=pane(2.17,2.33,1.25,1.77,0,new T.MeshBasicMaterial())
roof.userData.paneOccluder=true
roof.visible=false
const camera=new T.PerspectiveCamera(55,16/9,.074,16000)
function point(x=0){
  camera.position.copy(world(x,0,6))
  camera.lookAt(world(x,0,0))
  camera.updateMatrixWorld(true)
}
point()
const choose=()=>dominantWindow(scene,mat,camera,19,19,.0055,null,.009)
const primary=choose()
assert(primary.weight>primary.side.weight)
assert(primary.n.dot(primary.side.n)<.85)
assert(!dominantWindow(scene,mat,camera,19,19,.0055).side)
roof.visible=true
assert(!choose().side,'occluded glass took a second draw')
roof.visible=false
facing.rotation.y=0
facing.position.z=.095
assert(!choose().side,'adjacent sashes triggered an extra pass')
facing.position.z=.58
facing.rotation.y=-.62
facing.scale.setScalar(.12)
assert(!choose().side,'small inset occupied the second projection')
facing.scale.setScalar(1)
const weather={weatherMode:{value:0},timeRate:{value:0},clockRevision:{value:1},nightLevel:{value:0}}
const previous={},visits=[]
const renderer={
  current:previous,shadowMap:{needsUpdate:true},
  getRenderTarget(){return this.current},
  setRenderTarget(target){this.current=target},
  render(s,c){
    assert.equal(s,scene)
    assert.equal(this.shadowMap.needsUpdate,false)
    for(const name of ['pane','side']){
      assert.equal(paneInputs[name+'Depth'].value,null)
      assert.equal(paneInputs[name+'Plane'].value.w,0)
      assert.notEqual(paneInputs[name+'Capture'].value,this.current.texture)
    }
    visits.push({surface:this.current,eye:c.position.clone(),near:c.near})
  }
}
const film={width:3840,height:2160}
function setup(quality){
  visits.length=0
  const info={hdr:true}
  const manager=windowCapture({scene,camera,renderer,weather,region:{mat:{housePane:mat}},info},quality)
  function frame(walk=false,photo=false,step=0){
    manager.clear()
    manager.reflect(walk,photo,false,step)
    assert.equal(renderer.current,previous)
    assert.equal(renderer.shadowMap.needsUpdate,true)
    assert.equal(info.windowPasses,visits.length)
    return visits.length
  }
  return {frame,info,manager}
}
const {frame,info,manager}=setup(2)
assert.equal(frame(true),1)
assert.equal(info.sidePasses,0)
assert.equal(info.sideCoverage,0)
assert.equal(frame(),3)
assert.equal(info.sidePasses,1)
assert.equal(frame(),3)
function check(){
  const slots=visits.slice(-2)
  assert.notEqual(slots[0].surface,slots[1].surface)
  for(const [i,g] of [primary,primary.side].entries()){
    const key=i?'side':'pane',q=slots[i]
    const eye=camera.position.clone().addScaledVector(g.n,-2*g.d)
    assert(q.eye.distanceTo(eye)<1e-6)
    assert(Math.abs(q.near-g.d-.068)<1e-6)
    assert(Math.abs(paneInputs[key+'Plane'].value.w-g.d)<1e-6)
    assert.equal(paneInputs[key+'Depth'].value,q.surface.depthTexture)
    assert.equal(paneInputs[key+'Capture'].value,q.surface.texture)
  }
}
check()
assert.equal(frame(false,film),5)
check()
for(let i=0;i<16;i++){
  point(Math.sin(i)*.0018)
  assert.equal(frame(false,film),5)
}
assert(paneInputs.sideShift.value.toArray().slice(0,3).some(x=>Math.abs(x)>1e-5))
point()
assert.equal(frame(),7)
assert.equal(frame(true,false,2),7)
assert.equal(info.sideCoverage,0)
assert.equal(paneInputs.sideDepth.value,null)
manager.reset()
roof.visible=true
assert.equal(frame(),8)
assert.equal(info.sideCoverage,0)
roof.visible=false
const high=setup(1)
assert.equal(high.frame(),1)
assert.equal(high.info.sidePasses,0)
assert.equal(high.frame(false,film),3)
assert.equal(high.info.sidePasses,1)
const light=setup(0)
assert.equal(light.frame(),0)
assert.equal(light.frame(false,film),0)
for(const {fragment} of finishSources('Auckland domestic casements')){
  assert(fragment.includes('textureLoad(sideDepth,'))
  assert(fragment.includes('textureSampleLevel(sideCaptureMap,'))
  assert((fragment.match(/\bvar \w+: texture_/g)??[]).length<=16)
}
console.log('Distinct perspectives, hidden return, walking budget and 16 frozen film positions passed')
