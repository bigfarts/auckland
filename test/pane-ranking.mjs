// node test/pane-ranking.mjs
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {dominantWindow,windowCapture,paneInputs} from '../src/auckland/pane-reflection.js'

const scene=new T.Scene(),glass=new T.MeshLambertMaterial()
const camera=new T.PerspectiveCamera(63,1.5,.072,1200)
function add(x,angle,material=glass){
  const p=new T.Mesh(new T.PlaneGeometry(2.6,1.75),material)
  p.position.set(x,0,-8)
  p.rotation.y=angle
  scene.add(p)
  return p
}
const left=add(-2,-.858),right=add(2,0)
function rank(x=0,prior=null,range=19){
  camera.position.x=x
  camera.updateMatrixWorld()
  return dominantWindow(scene,glass,camera,range,19,.0055,prior)
}

// Twice as many frontal pixels, but less reflected light than on the
// oblique side window. Capture priority must not inflate screen area.
const side=rank()
assert(side.n.x<-.75)
left.visible=false
const front=rank()
assert(front.weight>2*side.weight)
assert(front.score<side.score&&side.score<=.29*side.weight)
left.visible=true
assert.equal(rank(0,null,23).weight,side.weight)
const roof=add(-1,0,new T.MeshBasicMaterial())
roof.position.z=-4
roof.userData.paneOccluder=true
assert.equal(rank(0,null,23).weight,front.weight,'a hidden return displaced an exposed pane')
roof.visible=false
left.scale.setScalar(.34)
right.scale.setScalar(.34)
const small=rank()
assert(small.weight<.0055&&Math.abs(small.n.x)<1e-6,'a sliver displaced a wider opening')
// A change in visible area can rapidly vary *both* the pixel count
// and the angle gain. Apply the same retention to both during a crop.
right.scale.setScalar(.56)
left.scale.setScalar(.74)
const crop=rank()
const heldCrop={n:crop.n,d:crop.d,floor:.0028}
assert(crop.n.x<-.75)
left.scale.setScalar(.67)
assert(Math.abs(rank().n.x)<1e-6)
assert(rank(0,heldCrop).n.x<-.75)
left.scale.setScalar(.6)
assert(Math.abs(rank(0,heldCrop).n.x)<1e-6)
left.scale.setScalar(1)
right.scale.setScalar(1)

// At a symmetric corner a few centimetres of head motion would change
// the winning plane on every step. Repeat for both sides of the corner.
left.rotation.y=.51
right.rotation.y=-.51
let steps=0,flips=0
for(const sign of [-1,1]){
  let x=.16*sign,held=rank(x),raw=held
  for(let k=0;k<20;k++){
    const next=-x
    const prior={n:held.n,d:held.d+held.n.x*(next-x),floor:.0028}
    const fresh=rank(next)
    if(fresh.n.dot(raw.n)<.98)flips++
    const choice=rank(next,prior)
    assert(choice.n.dot(held.n)>.99998,'rapid flip near equal reflected energy')
    assert(Math.abs(choice.d-prior.d)<1e-6)
    x=next;held=choice;raw=fresh;steps++
  }
}
assert.equal(flips,steps)

// Exercise the eye-relative update in the actual capture manager. The
// same face persists under a small lateral motion, then yields when a
// different window is plainly larger. Reset clears the preference.
const weather={weatherMode:{value:0},timeRate:{value:0},clockRevision:{value:1},nightLevel:{value:0}}
let target=null
const renderer={shadowMap:{needsUpdate:false},getRenderTarget:()=>target,
  setRenderTarget(value){target=value},render(){}}
const manager=windowCapture({camera,scene,renderer,weather,region:{mat:{housePane:glass}},info:{hdr:true}},2)
function step(x){
  camera.position.x=x
  camera.updateMatrixWorld()
  manager.clear()
  manager.reflect(false,null,false,.001)
  return paneInputs.panePlane.value.x
}
const first=step(-.16)
assert(first<0)
assert.equal(step(.16),first)
manager.reset()
assert(step(.16)>0)
for(const x of [-.1,-.4,-.7,-1,-1.3,-1.6])step(x)
assert(paneInputs.panePlane.value.x<0,'retained the old window too long')
manager.reset()
console.log({steps,flips,retained:steps})
