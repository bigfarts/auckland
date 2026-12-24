// node test/seal-contrast.mjs
// Validate the four-tap asphalt estimate on clean patches, obstructions
// and the transition from 60 cm survey sheets to coarse-only coverage.
import assert from 'node:assert/strict'
import {finishSources} from './wgsl-finish.mjs'

const variants=finishSources('Auckland roads')
for(const {fragment} of variants){
  assert.equal(fragment.match(/textureGather\(1, aerialImageMap/g)?.length,1)
  assert.match(fragment,/size.x > 1202f && footprint < 0.77f/)
  assert.match(fragment,/sealContrast\(photoUV, size, road.y\) \* clean \* bareRoad \* visible/)
  assert.match(fragment,/interior \* support \* dot\(valid, clamp\(5.14f \* delta/)
  assert.match(fragment,/let rolled = bareRoad \* polish/)
}
function smooth(a,b,x){
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
  return t*t*(3-2*t)
}
function contrast(taps,u,v,mean,margin=10){
  const weights=[(1-u)*v,u*v,u*(1-v),(1-u)*(1-v)]
  let support=0,delta=0
  for(const [i,p] of taps.entries()){
    const d=p-mean
    const w=weights[i]*smooth(.054,.083,p)*(1-smooth(.21,.278,p))*(1-smooth(.028,.068,Math.abs(d)))
    support+=w
    delta+=w*Math.max(-.153,Math.min(.153,5.14*d))
  }
  return smooth(1,3.5,margin)*smooth(.32,.94,support)*delta
}

// A parked car and its shadow average to plausible asphalt. Sample
// rejection must happen before filtering and must retain missing weight.
const mean=.145,bright=.275,dark=.015
const road=Array(4).fill(mean-.013)
assert.equal(Math.abs(contrast([bright,dark,dark,bright],.5,.5,mean)),0)
assert.equal(Math.abs(contrast([road[0],bright,bright,dark],.5,.5,mean)),0)
assert(contrast(road,.5,.5,mean)<-.06)
assert(contrast(road,.5,.5,mean-.026)>.06)
assert.equal(Math.abs(contrast(road,.5,.5,mean,1)),0)

// Adjacent gathers share two texels exactly. WGSL gather order is
// lower-left, lower-right, upper-right, upper-left in texture space.
let n=0
for(const a of [dark,.095,.14,.165,bright])for(const b of [0,.11,.159,.2,.8]){
  for(let i=0;i<=64;i++){
    const t=i/64
    const left=contrast([bright,a,b,dark],1,t,mean)
    const right=contrast([a,dark,bright,b],0,t,mean)
    assert.equal(left,right)
    assert(Math.abs(left)<=.153001)
    n++
  }
}
console.log(variants.length,'road variants and',n,'shared cell edges passed')
