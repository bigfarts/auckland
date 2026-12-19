// CPU-only. Exercise the actual sky controller, including the renderer
// clear/scissor contract and the camera gate used for photographs.
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {createSky} from '../src/auckland/sky-weather-core.js'
import {weatherUniforms} from '../src/auckland/weather-uniforms.js'
import {paintColumns,turnWindow} from '../src/auckland/sky-turn.js'

const tau=Math.PI*2
const delta=a=>a-tau*Math.round(a/tau)
const fract=a=>a-Math.floor(a)
const axis=new T.Vector3(.25,.88,.15).normalize()
const ray=new T.Vector3()
let checks=0,wraps=0
function frame(camera,angles,air=0){
  const [centre,bottom,span,vertical]=angles
  // Reproject the aperture, including the two horizon corners, using
  // the same azimuth convention as the dome and star WGSL.
  const rise=Math.tan(Math.PI/360*camera.fov)
  for(const x of [-1,0,1])for(const y of [-1,-.5,0,.5,1]){
    ray.set(x*camera.aspect*rise,y*rise,-1).applyQuaternion(camera.quaternion).normalize()
    if(ray.y<0)continue
    ray.addScaledVector(axis,air*ray.y).normalize()
    const u=.5+delta(Math.atan2(ray.z,ray.x)-centre)/span
    const v=(Math.asin(ray.y)-bottom)/vertical
    assert.ok(Math.min(u,v,1-u,1-v)>.032,JSON.stringify({x,y,u,v,angles}))
    checks++
  }
}
const camera=new T.PerspectiveCamera(44.85,1.6,.072,19700)
camera.rotation.set(0,2.866,0,'YXZ')
for(const aspect of [.7,1,1.6,2.6])for(const fov of [20,44.85,61])for(const pitch of [-.18,0,.23,.365]){
  const guard=.084*Math.min(1,aspect)*Math.sin(fov*Math.PI/180)
  camera.aspect=aspect;camera.fov=fov;camera.rotation.set(pitch,3.127,0,'YXZ')
  const ring=turnWindow(camera,1866,686,null,guard)
  if(!ring)continue
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
    camera.rotation.set(pitch+(ring.pitchRoom-.0001)*x,3.127+y*guard/Math.cos(pitch),z*.006,'YXZ')
    const angles=[ring.centre,ring.bottom,ring.span,ring.vertical]
    frame(camera,angles)
    if(ring.pitchRoom>.011){
      for(const air of [-.0074,.0074])frame(camera,angles,air)
      const tilt=camera.rotation.x,rise=1.221*Math.tan(Math.PI/360*camera.fov)
      assert.ok(ring.vertical<=Math.min(2*rise,rise+(Math.sin(tilt)+.032)/Math.cos(tilt)))
      assert.ok(ring.span<=2*rise*camera.aspect)
    }
  }
}
const target=new T.WebGLRenderTarget(80,40)
const stub={autoClear:true}
assert.throws(()=>paintColumns(stub,target,{start:72,count:15},()=>{throw Error('test')}),/test/)
assert.equal(stub.autoClear,true)
assert.equal(target.scissorTest,false)
assert.deepEqual(target.scissor.toArray(),[0,0,80,40])

function trace(hz,diagonal=false){
  camera.aspect=1.6;camera.fov=44.85;camera.rotation.set(0,2.866,0,'YXZ')
  const weather=weatherUniforms(axis)
  weather.weatherMode.value=1
  weather.cloudCover.value=.426
  weather.cloudBase.value=1400
  let active,columns,total=0,full=0,partial=0,cameraShots=0
  const renderer={
    capabilities:{maxTextureSize:8192},
    autoClear:true,
    getActiveCubeFace:()=>0,getActiveMipmapLevel:()=>0,
    getRenderTarget:()=>active,setRenderTarget:t=>{active=t},
    getDrawingBufferSize:v=>v.set(2376,1485),
    render(mesh){
      const {width,height,texture,scissorTest,scissor}=active
      const fields=mesh.material.uniforms
      if(texture.name==='Photographic sky'){
        assert.equal(fields.turnAngles.value.z,0)
        assert.equal(fields.turnOffset.value,0)
        assert.ok(!scissorTest)
        cameraShots++
      }
      if(texture.name!=='Sky detail')return
      const [centre,,span]=fields.turnAngles.value.toArray()
      const shift=fields.turnOffset.value
      if(scissorTest){
        assert.ok(!renderer.autoClear&&span>0)
        assert.equal(scissor.y,0)
        assert.equal(scissor.w,height)
        assert.ok(scissor.x>=0&&scissor.x+scissor.z<=width&&scissor.z>0)
        if(scissor.x===0||scissor.x+scissor.z===width)wraps++
        partial++
      }else{
        assert.equal(renderer.autoClear,true)
        columns=new Float64Array(width)
        full++
      }
      const left=scissorTest?scissor.x:0,count=scissorTest?scissor.z:width
      total+=count*height
      for(let i=left;i<left+count;i++)columns[i]=centre+(fract((i+.5)/width-shift)-.5)*span
    }
  }
  const sphere={renderOrder:100,material:{wgslProgram:'sky/weather',side:T.BackSide,depthWrite:false}}
  const sky=createSky({camera,renderer,weather,scene:{children:[sphere]},info:{hdr:true},gpu:{read:async()=>{}}},1)
  const fields=sphere.material.uniforms
  sky.update()
  const unit=total
  total=full=0
  const n=Math.round(1.144*hz)
  for(let i=0;i<2*n;i++){
    camera.rotation.y+=(i<n?1:-1)*718*.00215/hz
    if(diagonal)camera.rotation.x=.027*Math.sin(5*i/hz)
    weather.weatherTime.value+=1/hz
    sky.update()
    assert.equal(active,undefined)
    assert.equal(renderer.autoClear,true)
    const angles=fields.turnAngles.value.toArray()
    if(!angles[2])continue
    const offset=fields.turnOffset.value
    frame(camera,angles)
    for(let j=0;j<columns.length;j++){
      const longitude=angles[0]+(fract((j+.5)/columns.length-offset)-.5)*angles[2]
      assert.ok(Math.abs(delta(longitude-columns[j]))<1e-11,'stale ray after scrolling')
      checks++
    }
    if(i===n-1){
      const release=sky.photograph(3840,2160)
      release()
      assert.deepEqual(fields.turnAngles.value.toArray(),angles)
      assert.equal(fields.turnOffset.value,offset)
    }
  }
  assert.equal(cameraShots,1)
  assert.ok(partial>20)
  assert.ok(total/unit<(diagonal?12:5.5))
  console.log(hz+' Hz',diagonal?'diagonal':'yaw',full,'full +',partial,'strips =',(total/unit).toFixed(2),'full windows')
  // Reprojection ends on an ordinary walk, a weather cut or a steep tilt.
  camera.position.x+=30
  sky.update()
  assert.equal(fields.turnAngles.value.z,0)
  camera.rotation.y+=.133
  sky.update()
  assert.ok(fields.turnAngles.value.z>0)
  weather.cloudCover.value=0
  sky.update()
  assert.equal(fields.turnAngles.value.z,0)
  weather.cloudCover.value=.42
  sky.update()
  camera.rotation.x=.8
  sky.update()
  assert.equal(fields.turnAngles.value.z,0)
  sky.dispose()
}
const texture=T.TextureLoader.prototype.load,file=T.FileLoader.prototype.load
try{
  globalThis.window={localAssets:new Proxy({},{get:(_,key)=>key})}
  T.TextureLoader.prototype.load=()=>new T.Texture()
  T.FileLoader.prototype.load=()=>{}
  for(const hz of [30,39,60,120])trace(hz)
  trace(60,true)
}finally{
  T.TextureLoader.prototype.load=texture
  T.FileLoader.prototype.load=file
  delete globalThis.window
}
assert.ok(wraps>=8)
console.log(checks,'projection and column checks,',wraps,'edge strips')
