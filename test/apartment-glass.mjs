// Keep the exact opening measurements and the residential shader's
// day and evening uses in agreement, including single panes.
import assert from 'node:assert/strict'
import {apartmentUV,roomUV} from '../src/auckland/architecture-survey-wall.js'

const tags=new Set()
for(let seed=0;seed<512;seed++)for(let n=1;n<10;n++){
  const uv=Float32Array.from(apartmentUV(seed,.72*n,2.68,n))
  const salt=Math.floor(uv[1]/128)
  const [l,y,r,,,h]=uv
  assert.equal(Math.floor(y/128),Math.floor(h/128))
  const x=5*512+.5,v=salt*128+.4545
  assert(l>x-.462&&r<x+.462&&l<r)
  assert(y>v-.3875&&h<v+.3875&&y<h)
  assert(salt>=0&&salt*.618034%1<.573)
  tags.add(salt)
  const k=(x-l)*n/(r-l)
  if(n===1)assert(l>x+.009)
  else assert(Math.abs(k-Math.floor(n/2))<.004)
}
assert(tags.size>275)
// Other uses have their original form and independent occupancy.
for(const [options,tag] of [[{},23],[{teaching:true},-24],[{hall:true},-536]]){
  const [x,v]=roomUV(23,4,3,options)
  assert.equal(Math.floor(x/512),3)
  assert.equal(Math.floor(v/128),tag)
}
console.log({apartmentTags:tags.size})
