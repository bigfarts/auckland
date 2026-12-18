// node test/vegetation-distance.mjs
// Check canopy generation and weather references with the same embedded
// assets as the offline viewer. Hold the actual tree page and its rank
// constant while changing neighbours or the supporting 12 m terrain.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {CanopyDistance} from '../src/auckland/vegetation-distance.js'
import {weatherUniforms} from '../src/auckland/weather-uniforms.js'

const read=path=>readFileSync(new URL('../'+path,import.meta.url))
const seasons=URL.createObjectURL(new Blob([read('public/assets/groves/seasons.bin')]))
const encoded=read('Auckland-data/vegetation-ridge.js').toString().split('"')[3]
globalThis.window={localAssets:{'groves/seasons.bin':seasons}}
globalThis.document={
  baseURI:import.meta.url,
  createElement(){return {dataset:{},remove(){}}},
  head:{
    appendChild(el){
      assert.equal(el.dataset.aucklandData,'vegetation-ridge')
      globalThis.loadAuckland('vegetation-ridge',encoded)
    }
  }
}

const sun=new T.Vector3(.4,.89,-.22).normalize()
const uniforms={...weatherUniforms(sun),sunlight:{value:sun},tufts:{value:null}}
const outlook={worker:true,sight:2260,tiles:new Map(),groves:{render:{uniforms}}}
const loaded=Promise.withResolvers()
let events=0
const forest=new CanopyDistance(outlook,1,()=>{if(++events===2)loaded.resolve()})

function tile(bush,y,cliff=false){
  const n=101,size=n*n
  const geometry=new T.BufferGeometry()
  const p=new Float32Array(size*3),a=new Uint8Array(size*4)
  for(let z=0,k=0;z<n;z++)for(let x=0;x<n;x++,k++){
    p[3*k]=1200*3+x*12
    p[3*k+1]=cliff&&x===51?y+8:y
    p[3*k+2]=-1200*3+z*12
    const covered=x===50&&z===50||x===z&&(x===0||x===99)||
      (bush&&Math.abs(x-50)+Math.abs(z-50)===1)
    a.set([44,76,43,covered?20:0],k*4)
  }
  geometry.setAttribute('position',new T.BufferAttribute(p,3))
  geometry.setAttribute('aerial',new T.BufferAttribute(a,4,true))
  geometry.computeBoundingSphere()
  return new T.Mesh(geometry)
}
function readStand(land,count){
  forest.update(land,2214,false)
  const node=land.children[0]
  const {instanceCount,attributes:{spread,stand}}=node.geometry
  assert.equal(instanceCount,count)
  assert(stand.array.every(Number.isFinite))
  const k=(count-1)/2
  assert(stand.getX(k)>4200&&stand.getX(k)<4212)
  assert(stand.getZ(k)>-3000&&stand.getZ(k)<-2988)
  const height=stand.getW(k)
  assert(height>8&&height<19)
  forest.update(land,19,false)
  assert.equal(node.visible,false)
  forest.update(land,3102,false)
  assert.equal(node.visible,true)
  assert.equal(node,land.children[0])
  return {height,density:spread.getY(k)}
}
try{
  const sparse=tile(false,37)
  const open=readStand(sparse,3)
  await loaded.promise
  assert(forest.ridges.size>4000)
  for(const material of [forest.local,forest.regional]){
    for(const key of ['canopyDay','solarFlux','diffuseFlux','sunVector','wetness','weatherMode','cloudCover']){
      assert.equal(material.uniforms[key],uniforms[key],key)
    }
  }
  const dense=readStand(tile(true,37),7)
  assert(open.height>dense.height)
  assert(open.density<dense.density)
  const low=readStand(tile(false,.44),3)
  const bank=readStand(tile(false,.44,true),3)
  assert(bank.height>low.height&&bank.height<low.height+1.79)
  const water=tile(true,-.2)
  forest.update(water,2214,false)
  assert.equal(water.children.length,0)
  const {stand,coverMix}=sparse.children[0].geometry.attributes
  for(let k=0;k<stand.count;k++){
    assert.equal(coverMix.getX(k),forest.mix(stand.getX(k),stand.getZ(k)))
  }
  console.log({pages:forest.ridges.size,open,dense,bank,events})
}finally{
  URL.revokeObjectURL(seasons)
  delete globalThis.document
  delete globalThis.window
}
