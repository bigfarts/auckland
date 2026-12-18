import {passes} from '../src/wgsl/passes.js'
// Verify the catalogue and pixel profile without a display or GPU.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {starLight} from '../src/auckland/sky-weather-stars.js'
import {weatherUniforms} from '../src/auckland/weather-uniforms.js'

const records=readFileSync(new URL('../public/assets/atmosphere/stars.bin',import.meta.url))
const bytes=records.buffer.slice(records.byteOffset,records.byteOffset+records.byteLength)
const climate={site:{s:0,c:1,sl:0,cl:1},data:{sidereal:0}}
const scene=new T.Scene()
const weather=weatherUniforms(new T.Vector3(0,-1,0))
const stars=starLight({scene,climate},weather,'stars.bin')
let requests=0
const original=T.FileLoader.prototype.load
try{
  T.FileLoader.prototype.load=(url,done)=>{
    assert.equal(url,'stars.bin')
    requests++
    done(bytes)
  }
  stars.update()
  assert.equal(requests,0)
  weather.weatherMode.value=1
  stars.update()
  const sky=scene.getObjectByName('Southern stars')
  assert(sky.isMesh&&sky.visible&&!sky.frustumCulled&&stars.ready)
  const g=sky.geometry,{position,starlight,starCorner}=g.attributes
  assert(g.isInstancedBufferGeometry)
  assert.equal(g.instanceCount,records.length/6)
  assert(position.isInstancedBufferAttribute&&starlight.isInstancedBufferAttribute)
  assert(!starCorner.isInstancedBufferAttribute)
  assert.equal(position.count,g.instanceCount)
  assert.equal(starlight.count,g.instanceCount)
  assert.equal(starCorner.count,4)
  assert.deepEqual(Array.from(g.index.array),[0,1,2,0,2,3])
  for(let i=0;i<g.instanceCount;i++){
    const direction=new T.Vector3().fromBufferAttribute(position,i)
    assert(Math.abs(direction.length()-1)<1e-6)
    assert.equal(starlight.getW(i),records[6*i+4]/32-2)
  }
  const {material}=sky
  assert.equal(material.blending,T.AdditiveBlending)
  assert(!material.depthWrite)
  const {vertex,fragment}=passes[material.wgslProgram](material.defines)
  assert.match(vertex,/@vertex/)
  assert.match(vertex,/starCorner/)
  assert.match(fragment,/@fragment/)
  assert.match(fragment,/starOffset/)
  const {starPixel,angularPixels}=material.uniforms
  let samples=0
  for(const [w,h,fov] of [[320,720,70],[1366,768,63],[512,512,90],[4096,2048,20]]){
    const renderer={getCurrentViewport:box=>box.set(0,0,w,h)}
    const camera=new T.PerspectiveCamera(fov,w/h,.1,1000)
    sky.onBeforeRender(renderer,scene,camera)
    const growth=T.MathUtils.clamp(h*camera.projectionMatrix.elements[5]*.00042,.961,2.45)
    assert.equal(angularPixels.value,growth)
    for(const highlight of [0,.5,1]){
      const diameter=(6.39+3.42*highlight)*growth
      for(const depth of [.1,1,410]){
        const a=starCorner.getX(0)*diameter*starPixel.value.x*depth
        const b=starCorner.getY(0)*diameter*starPixel.value.y*depth
        const x=starCorner.getX(2)*diameter*starPixel.value.x*depth
        const y=starCorner.getY(2)*diameter*starPixel.value.y*depth
        assert(Math.abs((x-a)*w/(2*depth)-diameter)<1e-10)
        assert(Math.abs((y-b)*h/(2*depth)-diameter)<1e-10)
        for(let t=0;t<=16;t++){
          const u=t/16
          const offset=(a+(x-a)*u)*w/(2*depth*diameter)
          const radial=d=>Math.exp(-47*d*d)+.041*highlight*Math.exp(-14*d*d)
          assert(Math.abs(radial(offset)-radial(u-.5))<1e-10)
          samples++
        }
      }
    }
  }
  weather.sunVector.value.y=1
  stars.update()
  assert(!sky.visible)
  weather.sunVector.value.y=-1
  stars.update()
  assert(sky.visible)
  assert.equal(requests,1)
  console.log('Instanced star field',g.instanceCount,'directions,',samples,'profile samples')
}finally{
  stars.dispose()
  T.FileLoader.prototype.load=original
}
assert.equal(scene.getObjectByName('Southern stars'),undefined)
