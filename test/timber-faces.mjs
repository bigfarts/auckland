// A single board cannot cross its cut-width, paint or grain seed
// boundary. Check the packed coordinates on real near meshes.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {boundaries} from '../src/auckland/streetscape-fronts.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {finishSources} from './wgsl-finish.mjs'

const {world,area}=district()
let faces=0,rails=0,bevels=0,pickets=0,returns=0,paintedPosts=0
for(const [x,z] of [[6504,1932],[12738,15659],[7494,6125],[8142,12649],[-1420,1091],[4703,-3180]]){
  area(x,z,376)
  const b=new District(world,x-52,z-52,104,0,1)
  boundaries(b,survey(b,31))
  const batch=b.batches.get('paling')
  if(!batch)continue
  const {p,n,u,i:indices}=batch
  for(let t=0;t<indices.length;t+=3){
    if(indices[t]===indices[t-3])continue
    const count=indices[t]===indices[t+3]?4:3
    const j=indices[t]*2
    faces++
    const i=j*1.5,base=Math.floor(Math.abs(u[j]))
    const band=Math.floor(u[j+1]*.25)
    for(let k=0;k<count;k++){
      assert.equal(Math.floor(Math.abs(u[j+2*k])),base)
      assert.equal(Math.floor(u[j+2*k+1]*.25),band)
      assert(Math.abs(Math.hypot(...n.slice(i+k*3,i+k*3+3))-1)<1e-5)
    }
    // Picket tips and notches share the board's UV band. All other
    // front, return and rail cuts are still complete quadrilaterals.
    if(count===3)assert(band>=384&&base<256)
    if(band>=384&&Math.abs(p[i+7]-p[i+1])<.08)continue
    const widthM=Math.hypot(p[i]-p[i+3],p[i+1]-p[i+4],p[i+2]-p[i+5])
    if(band>=384){
      if(base<256)pickets++
      else{
        returns++
        assert(u[j]<0&&base<768)
        assert(Math.abs(widthM-.02)<1e-6)
      }
    }
    if(band===192&&u[j]<0){
      paintedPosts++
      assert(Math.abs(widthM-.122)<1e-6)
      assert(Math.abs(Math.abs(u[j]-u[j+2])*.149-widthM)<1e-6)
    }
    if(band<193||band>=288)continue
    const width=Math.floor((band-193)/2)/300
    if(!width)continue
    rails++
    const extent=a=>Math.max(...a)-Math.min(...a)
    const cut=extent([0,2,4,6].map(k=>u[j+k]))*.149
    assert(Math.abs(cut-width)<.00171)
    if(n[i+1]>.5&&n[i+1]<.9)bevels++
  }
}
assert(faces>500&&rails>200&&bevels>15)
assert(pickets>200&&pickets===returns&&paintedPosts>40)
for(const {fragment} of finishSources('Weathered garden paling')){
  assert.equal(fragment.match(/textureSample\(fibreMap/g)?.length,1)
  assert.match(fragment,/SawnTimber\(colour, normalize\(baseNormal - bump\), finish\)/)
  assert.match(fragment,/let baseRoughness = timber.roughness;/)
  assert.match(fragment,/getIBLRadiance\(eye, normal, rough\) \* coating/)
  assert.match(fragment,/if \(coated\) \{\s*let extent/)
  assert.match(fragment,/districtBeam\(sunVisibility, geometryNormal, nonPerturbedNormal\)/)
}
console.log({faces,rails,bevels,pickets,returns,paintedPosts})
