// node test/architecture-sheet-finish.mjs
import assert from 'node:assert/strict'
import {finishSources} from './wgsl-finish.mjs'

for(const {fragment} of finishSources('NZ long-run')){
  assert.match(fragment,/phase = fragmentIn\.vNormalMapUv\.x \* 61f/)
  assert.match(fragment,/crestPhase = select\(phase \+ shift\.x \* \(61f \/ 4\.65f\) - 0\.0217f, phase, folded\)/)
  assert.match(fragment,/let atRoof = vec2f\(panelX, fragmentIn\.pitchCoords\.w \+ shift\.y\)/)
  assert.match(fragment,/textureSample\(mapMap, mapSampler, fragmentIn\.vMapUv \+ offset\)/)
  assert.match(fragment,/normalMapSampler, fragmentIn\.vNormalMapUv \+ offset\)/)
  assert.match(fragment,/panelX = crestPhase \* select\(0\.762f \/ 10f, 0\.762f \/ 4f, wide\)/)
  assert.match(fragment,/sheetJoin\(q\.x \/ spacing \+ 0\.041f, 0\.082f/)
  assert.match(fragment,/let mixedSlope = foldSlope \/ mix\(sqrt\(1f \+ 1\.45f \* 1\.45f\), 1f, coverage\)/)
  assert.match(fragment,/0\.72f \* resolved \* ridgeTint/)
}

// Compare the shader expression with the average of unit normals over
// the intersections of a pixel and each flat, rising and falling face.
function filtered(x,w){
  const phase=x/190,span=w/190
  const integral=t=>Math.floor(t)*20/190+Math.min(t-Math.floor(t),20/190)
  const mask=t=>(integral(t+span*.5)-integral(t-span*.5))/span
  const left=mask(phase+32.5/190),right=mask(phase-12.5/190)
  const coverage=Math.min(1,Math.max(0,left+right))
  return 1.45*(right-left)/(Math.hypot(1,1.45)*(1-coverage)+coverage)
}
function direct(x,w){
  const l=x-w*.5,r=x+w*.5
  let nx=0,nz=0
  for(let i=Math.floor(l/190)-1;i<=Math.ceil(r/190)+1;i++){
    const a=i*190
    for(const [lo,hi,gradient] of [[-32.5,-12.5,-1.45],[-12.5,12.5,0],[12.5,32.5,1.45],[32.5,157.5,0]]){
      const projected=Math.max(0,Math.min(r,a+hi)-Math.max(l,a+lo))
      const v=projected/Math.hypot(1,gradient)
      nx+=v*gradient
      nz+=v
    }
  }
  return nx/nz
}
let probes=0
for(const span of [.25,1,5.4,19,53,75,115,190,320,760]){
  for(let x=-380;x<380;x+=.73){
    assert(Math.abs(filtered(x,span)-direct(x,span))<1e-9)
    probes++
  }
}
assert(Math.abs(filtered(22,1)-1.45)<1e-9)
assert(Math.abs(filtered(-77,190))<1e-9)
console.log('Verified sheet fasteners and',probes,'averaged folded profile normals')
