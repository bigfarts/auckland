import {finishSources} from './wgsl-finish.mjs'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {weathering} from '../src/materials.js'
import {bridgeRoad,chipseal,deckSurface} from '../src/auckland/chipseal.js'
import {deckInk,deckInfills} from '../src/auckland/terrain-lanes.js'

const mat={stoneGrain:new T.Texture(),fractures:new T.Texture()}
for(const key of ['bark','stripe','siding','roof','paint','path','lawn','aggregate']){
  mat[key]=new T.MeshLambertMaterial({vertexColors:true})
}
mat.road=new T.MeshStandardMaterial({map:new T.Texture(),normalMap:new T.Texture(),
  color:new T.Color(.297,.304,.277),vertexColors:true})
weathering(mat)
function assemble(m){
  const s={uniforms:{},name:m.customProgramCacheKey()}
  m.onBeforeCompile(s)
  return s
}
const old=assemble(mat.road),street=mat.road.color.clone()
const bridge=bridgeRoad(mat),local=assemble(bridge)
assert.deepEqual(mat.road.color,street)
assert.equal(assemble(mat.road).name,old.name)
assert.equal(bridge.map,mat.road.map)
assert.equal(bridge.normalMap,mat.road.normalMap)
assert.deepEqual(Object.keys(local.uniforms),Object.keys(old.uniforms))
for(const {fragment} of finishSources(local.name)){
  assert.match(fragment,/sealChips\(chip, pits, resolved\)/)
}
const motorway=assemble(chipseal(mat)),harbour=assemble(deckSurface(mat))
assert.deepEqual(Object.keys(motorway.uniforms).sort(),['fractures','stoneGrain'])
assert.deepEqual(Object.keys(harbour.uniforms),['stoneGrain'])
for(const {fragment} of finishSources(motorway.name)){
  assert.match(fragment,/pulse\(s, 10\.71f, 3\.1f\)/)
  assert.match(fragment,/roughnessFactor = laneRoughness/)
}
for(const {fragment} of finishSources(harbour.name)){
  assert.match(fragment,/roughnessFactor - 0\.127f \* rut/)
}

// Neutral seal on a pale deck under the measured linear mean of road_diff.
const colour=hex=>new T.Color(hex).toArray()
const deck=new T.Color(0xe9e8e4).multiply(bridge.color)
const [r,g,b]=deck.clone().multiply(new T.Color(.24351,.22751,.21575)).toArray()
assert(r>.035&&r<g&&g<b&&b<.043)
const batch=(values,x=0)=>({p:values.flatMap((_,i)=>[i*2-x,12,4]),c:values.flatMap(colour)})
const bevel=batch([0xe9e8e4,0xb5b7ae,0xe9e8e4]),prior=bevel.c.slice(0,6)
deckInfills({batches:new Map([['road',bevel]])},3)
assert.deepEqual(bevel.c.slice(0,6),prior)
const taper=new T.Color().fromArray(bevel.c,6).multiply(street)
assert(taper.toArray().every((value,i)=>Math.abs(value-deck.toArray()[i])<1e-7))

// A preceding at-grade line, cycle/bus finishes, yellow and dark joints
// are unchanged. New white lines must join at a district boundary.
function marks(ox){
  const stripe=batch([0xdcdccc,0xe4ba56,0x448171,0xa34137,0x413f36,0xdcdccc,0xdcdccc],ox)
  const original=stripe.c.slice()
  deckInk({ox,batches:new Map([['stripe',stripe]])},3)
  assert.deepEqual(stripe.c.slice(0,15),original.slice(0,15))
  for(const i of [15,18]){
    const [r,g,b]=stripe.c.slice(i,i+3)
    assert(g>original[i+1]*.50&&g<original[i+1]*.82)
    assert(Math.max(Math.abs(g-r),Math.abs(b-g))<.016)
  }
  assert.notEqual(stripe.c[15],stripe.c[18])
  return stripe.c
}
assert.deepEqual(marks(0),marks(60))
console.log('Elevated seal, infills, lane coverage, epoxy and coloured markings pass')
