// Inspect both generated quality variants and the AKV2 branch.
import assert from 'node:assert/strict'
import {finishSources} from './wgsl-finish.mjs'
import {city} from '../src/wgsl/city.wgsl.js'
import {roofPigment} from '../src/wgsl/architecture-roof.wgsl.js'

const all=[city(),...finishSources('NZ long-run'),...finishSources('NZ interlocking tiles')]
assert(all.length>=5)
for(const {fragment} of all){
  assert(fragment.includes(roofPigment))
  assert.match(fragment,/visible <= 0[^}]+return vec4f\(1, 1, 1, 0\)/)
  assert.match(fragment,/tint\.a\*visible/)
  assert.match(fragment,/1\.149 - 0\.149\*film\.a/)
  assert.equal(fragment.match(/textureSample(?:Grad|Level)\(roofSurvey/g)?.length,3)
}

function tint(input,sample,coverage){
  const y=p=>p[0]*.225+p[1]*.68+p[2]*.095
  const levels=(y(input)+.03)/(y(sample)+.03)
  return input.map((v,k)=>{
    const ratio=levels*(sample[k]+.03)/(v+.03)
    return 1+.62*coverage*Math.max(-.36,Math.min(.40,ratio-1))
  })
}
for(const base of [[.6,.2,.23],[.12,.12,.12],[.01,.03,.07],[0,0,0]]){
  assert.deepEqual(tint(base,base,1),[1,1,1])
  assert.deepEqual(tint(base,[1,.9,.8],0),[1,1,1])
}
const warm=tint([.24,.24,.24],[.52,.17,.11],1)
assert(warm[0]>1&&warm[2]<1&&warm.every(c=>c>=.776&&c<=1.248))
console.log('Verified aerial pigment guards on',all.length,'roof shaders')
