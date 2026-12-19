// node test/folded-iron.mjs
// A box-filtered derivative can be checked independently using only
// endpoint heights. Test both signs of U and complete panel repeats.
import assert from 'node:assert/strict'
import {probe} from './webgpu-probe.mjs'
import {finishSources} from './wgsl-finish.mjs'
import {ribSlope} from '../src/wgsl/surfaces/facades-frag.wgsl.js'

for(const {fragment} of finishSources('corrugatedIron'))assert(!fragment.includes('ribSlope('))
for(const {fragment} of finishSources('NZ long-run')){
  assert(fragment.includes(ribSlope))
  assert.match(fragment,/ribSlope\(phase, span\)/)
}
const spans=[.25,1,3.7,17,45,120,190,291,760]
const samples=await probe('foldedIron',async({code,spans})=>{
  const {target,onDevice}=await import('./webgpu-target.mjs')
  return onDevice(async device=>{
    const draw=target(device,code.foldedIron,760,1,{})
    const rows=[]
    for(const span of spans){
      const pixels=await draw({span})
      rows.push(Array.from(pixels.filter((_,i)=>i%4===0)))
    }
    return rows
  })
},{spans})
function height(x){
  const d=Math.abs(x-190*Math.round(x/190))
  return 29*Math.max(0,Math.min(1,(32.5-d)/20))
}
for(const [i,span] of spans.entries()){
  assert.equal(samples[i].length,760)
  samples[i].forEach((v,k)=>{
    const x=k+.5-380
    const slope=(height(x-span/2)-height(x+span/2))/span
    assert(Math.abs(v-255*(.5+.3*slope))<1,'Iron profile at '+x+' mm with '+span+' mm pixel')
  })
}
console.log(spans.length*760,'filtered roof slopes matched the panel cross-section')
