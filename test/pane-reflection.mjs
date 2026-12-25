import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {dominantWindow,frameWindow,paneInputs,windowCapture} from '../src/auckland/pane-reflection.js'
import {finishSources} from './wgsl-finish.mjs'

const vec=(...values)=>new T.Vector3(...values)
const camera=new T.PerspectiveCamera(52,16/9,.074,19700)
const mirror=camera.clone(),projection=new T.Vector4()
const almost=(a,b,tol=1e-6)=>assert(Math.abs(a-b)<tol,a+' vs '+b)
const mat=new T.MeshLambertMaterial(),scene=new T.Scene()
const home=new T.Group()
scene.add(home)
home.position.set(14686,-22,-23397)
function glass(x,y,z,w,h,inward=false){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat)
  mesh.position.set(x,y,z)
  if(inward)mesh.rotation.y=Math.PI
  home.add(mesh)
  return mesh
}
glass(.7,1.55,0,1.34,1.33)
const second=glass(-1,1.76,.023,1.12,1.23)
second.geometry=second.geometry.toNonIndexed()
glass(-8,1,1,1.2,1.4)
glass(0,1,3,11,4,true)
glass(0,1,1,7,6).visible=false
glass(0,1,9,6,4)
glass(0,1,-24,14,9)
const shift=vec(),normal=vec(),right=vec()
const world=(x,y,z)=>home.localToWorld(vec(x,y,z))
const point=(x,y,z)=>{camera.position.copy(world(x,y,z));camera.lookAt(world(.24,1.5,0))}
let samples=0
for(const angle of [0,.137,1.23,-2.309,Math.PI]){
  home.rotation.y=angle
  for(const [x,y,z] of [[0,1.62,5.1],[-2.92,1.74,4.7],[1.37,2.81,3.58]]){
    point(x,y,z)
    const g=dominantWindow(scene,mat,camera)
    almost(g.d,z)
    normal.set(0,0,1).transformDirection(home.matrixWorld)
    almost(normal.dot(g.n),1)
    assert(g.weight>.025)
    assert(g.r-g.l>2.85&&g.t-g.b>1.44)
    frameWindow(mirror,camera.position,g,projection)
    assert(world(x,y,-z).distanceTo(mirror.position)<.000001)
    assert(world(.3,1.2,.024).project(mirror).z < -1)
    assert(world(.3,1.2,.12).project(mirror).z > -1)
    right.set(-normal.z,0,normal.x)
    for(const [u,v] of [[.9,1.1],[.17,2.12],[-1.3,1.67]]){
      const hit=world(u,v,0),r=hit.clone().sub(camera.position).normalize().reflect(normal)
      const distance=r.dot(normal),sx=r.dot(right)/distance,sy=r.y/distance
      const far=hit.clone().addScaledVector(r,12)
      const uv=far.clone().project(mirror).multiplyScalar(.5).addScalar(.5)
      almost(sx*projection.x+projection.z,uv.x)
      almost(sy*projection.y+projection.w,uv.y)
      assert(uv.x>.05&&uv.x<.95&&uv.y>.05&&uv.y<.95)
      // Reprojection of a street point between sparse draws as the
      // virtual eye moves 14 cm, including a normal component.
      shift.copy(world(.12,-.03,.068)).sub(home.position)
      const moved=far.clone().sub(mirror.position).sub(shift)
      const tx=moved.dot(right)/moved.dot(normal),ty=moved.y/moved.dot(normal)
      const inv=(1-uv.z)/mirror.near
      almost(projection.z+projection.x*(tx+(shift.dot(right)-tx*shift.dot(normal))*inv),uv.x,.00004)
      almost(projection.w+projection.y*(ty+(shift.y-ty*shift.dot(normal))*inv),uv.y,.00004)
      samples++
    }
  }
}
// The same wall can extend past both sides of a cropped frame. Its
// off-screen glass must not consume the target or bias selection.
{
  const parts=new T.Scene(),wide=new T.Mesh(new T.PlaneGeometry(24,6),mat)
  parts.add(wide)
  const lens=new T.PerspectiveCamera(45,1,.1,400)
  lens.position.z=3
  const g=dominantWindow(parts,mat,lens)
  almost(g.weight,1)
  almost(g.r-g.l,6*Math.tan(Math.PI/8))
  almost(g.t-g.b,6*Math.tan(Math.PI/8))
}
point(0,1.6,5)
const weather={weatherMode:{value:0},timeRate:{value:0},clockRevision:{value:1},nightLevel:{value:0}}
const original={},renderer={
  current:original,shadowMap:{needsUpdate:true},
  getRenderTarget(){return this.current},
  setRenderTarget(t){this.current=t},
  render(){
    assert(this.current.depthTexture)
    assert.equal(paneInputs.paneDepth.value,null)
    assert.notEqual(paneInputs.paneCapture.value,this.current.texture)
    assert.equal(this.shadowMap.needsUpdate,false)
  }
}
const view={camera,scene,renderer,weather,region:{mat:{housePane:mat}},info:{hdr:true}}
const manager=windowCapture(view,2)
function frame(travel=false,film=false,step=0){
  manager.clear()
  manager.reflect(travel,film,false,step)
  assert.equal(renderer.current,original)
  assert.equal(renderer.shadowMap.needsUpdate,true)
  return view.info.windowPasses
}
assert.equal(frame(),1)
for(let i=0;i<9;i++)assert.equal(frame(),1)
assert.equal(frame(false,true),2)
camera.position.x+=.002
for(let i=0;i<15;i++)assert.equal(frame(false,true),2)
assert.equal(frame(),3)
weather.clockRevision.value++
assert.equal(frame(),4)
assert.equal(frame(true,false,2.2),4)
assert.equal(view.info.windowCoverage,0)
manager.reset()
camera.lookAt(world(0,1,12))
assert.equal(frame(),4)
// Across-road glazing can occupy more of a narrow frame than a nearby
// pane. Keep the motion radius, then evaluate the full view once on
// settling. An opaque roof can block that capture entirely.
{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(41,16/9,.072,1200)
  const row=new T.Group()
  scene.add(row)
  row.position.set(-1364,18,6473)
  row.rotation.y=-.472
  function add(w,h,x,z,material=mat){
    const p=new T.Mesh(new T.PlaneGeometry(w,h),material)
    p.position.set(x,0,z)
    row.add(p)
    return p
  }
  const distant=add(4.4,2.1,0,0)
  const screen=add(7,4,0,6.2,new T.MeshBasicMaterial())
  screen.userData.paneOccluder=true
  screen.visible=false
  const aim=z=>{
    camera.position.copy(row.localToWorld(vec(0,0,z)))
    camera.lookAt(row.position)
    camera.updateMatrixWorld()
  }
  aim(25)
  const q={...view,camera,scene,info:{hdr:true}}
  const frame=windowCapture(q,2)
  function show(moving=false,film=false){
    frame.clear()
    frame.reflect(moving,film,false,.001)
    return q.info.windowPasses
  }
  assert.equal(show(true),0)
  assert.equal(show(),1)
  almost(paneInputs.panePlane.value.w,25)
  assert(q.info.windowCoverage>.01)
  assert.equal(show(),1)
  screen.visible=true
  frame.reset()
  assert.equal(show(),1)
  assert.equal(q.info.windowCoverage,0)
  // Confirm that a closer, smaller window in front of the roof wins.
  const small=add(.98,1,0,10)
  frame.reset()
  assert.equal(show(),2)
  almost(paneInputs.panePlane.value.w,15)
  small.visible=false
  screen.geometry=screen.geometry.toNonIndexed()
  frame.reset()
  assert.equal(show(),2)
  screen.position.z=-1.3
  frame.reset()
  assert.equal(show(),3)
  // Ignore tiny, distant lights. A narrow lens and film capture share
  // their orientation across tiles, with only one extra reflected draw.
  distant.scale.setScalar(.24)
  frame.reset()
  assert.equal(show(),3)
  distant.scale.setScalar(1.2)
  aim(44)
  assert.equal(show(),3)
  camera.fov=23
  camera.updateProjectionMatrix()
  assert.equal(show(),4)
  const film={width:3840,height:2160}
  assert.equal(show(false,film),5)
  camera.position.x+=.0005
  assert.equal(show(false,film),5)
  assert.equal(show(),6)
  assert.equal(windowCapture({...q,info:{}},0).reflect(false,null,false,0),undefined)
}
for(const {fragment} of finishSources('Auckland domestic casements')){
  assert.match(fragment,/paneCaptureMap: texture_2d<f32>/)
  assert.match(fragment,/textureLoad\(paneDepth,/)
}
console.log({samples,passes:view.info.windowPasses})
