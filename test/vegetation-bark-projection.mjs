// node test/vegetation-bark-projection.mjs
import assert from 'node:assert/strict'
import {finishSources} from './wgsl-finish.mjs'

// The mature fork shells have no cylindrical unwrap. A flat UV channel
// collapses edge-on. Check the actual three-plane mapping of both layers
// over a sphere of tangent frames, including both extremes of the warp.
const shaders=finishSources('Auckland vegetation bark')
const maps=new Set(),pigments=new Set()
const numbers=line=>Array.from(line.matchAll(/\b([\d.]+)f\b/g),m=>Number(m[1]))
for(const {fragment:f} of shaders){
  const scale=numbers(f.match(/let grainScale = [^;]+/)[0])
  const warp=numbers(f.match(/grainPoint\.y \+= [^;]+/)[0])
  const fine=numbers(f.match(/let scale = vec3f\([^;]+;\s*let pt = grainPoint/)[0])
  for(const i of [0,3])maps.add(JSON.stringify([scale.slice(i,i+3),fine,warp]))
  assert.match(f,/if \(!projected\) \{\s*let fineScale[\s\S]*?atlas \* fineScale/)
  for(const plane of ['u','v','w'])assert(f.includes('mossMapSampler, '+plane+','))
  pigments.add(f.slice(f.indexOf('let scaly ='),f.indexOf('wood * cavity')))
}
assert.equal(pigments.size,1,'Bark changes between quality settings')
assert.equal(maps.size,2)
let probes=0,worst=0
for(const map of maps){
  const [[x,y,z],[a,b,c],[height,f,g]]=JSON.parse(map)
  for(let i=0;i<128;i++)for(let j=0;j<=32;j++){
    const u=Math.cos(i*Math.PI/64),v=Math.sin(i*Math.PI/64)
    const r=Math.cos(j*Math.PI/32),s=Math.sin(j*Math.PI/32)
    const weight=[(s*u)**4,r**4,(s*v)**4],w=weight[0]+weight[1]+weight[2]
    for(const d of [-height,0,height])for(const layer of [[1,1,1],[a,b,c]]){
      // Each projection drops one coordinate. Sum the remaining
      // squared lengths with the shader's normal-dependent weights.
      const k=weight.map((m,n)=>Math.sqrt(1-m/w)*layer[n])
      const project=(X,Y,Z)=>[x*X*k[0],(y*Y+d*(f*x*X+g*z*Z))*k[1],z*Z*k[2]]
      const p=project(v,0,-u),q=project(r*u,-s,r*v)
      const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
      const A=dot(p,p),B=dot(q,q),D=Math.hypot(A-B,2*dot(p,q))
      worst=Math.max(worst,Math.sqrt((A+B+D)/(A+B-D)))
      probes++
    }
  }
}
assert(worst<1.86,'Bark stretches '+worst+' times on an oblique surface')
console.log({shaders:shaders.length,probes,worst})
