// The physical concrete and tactile rows are the height reference.
// Approach from both directions using the previous height, as in play.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {District} from '../src/auckland/batch.js'
import {roadLayers,gridSampler} from '../src/auckland/paving.js'
import {markings} from '../src/auckland/streetscape-markings.js'
import {createKerbs} from '../src/auckland/streetscape-curbs.js'
import {retain} from '../src/auckland/streetscape-cut.js'
import {apronVertex} from '../src/auckland/quay-profile.js'
import {meshVertex,groundStep} from '../src/auckland/streetscape-height.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {Stream} from '../src/auckland/stream.js'
import {rampTiles,rampFloor} from '../src/auckland/streetscape-stair-index.js'
import {home,toVilla} from '../src/auckland/archive.js'

const {world,area}=district(),groups=new Map()
const stream=Object.assign(Object.create(Stream.prototype),{
  world,groups,traffic:{used:false},trains:{},marina:{},mat:{},
  gardenSteps:{at:()=>-Infinity},obstacles:new Map()
})
// Point at the lip, normal towards the footpath, warning tiles expected.
const sections=[
  // Continuous crossfalls over 360 mm on these three used to remove
  // the concrete above an asphalt opening in the middle of the ramp.
  ['Marine Parade',-2263.84166,-1108.68612,-.81509,-.57934,true],
  ['Auld Street north',670.88479,-17828.09045,-.54059,-.84128],
  ['Auld Street south',670.59007,-17817.90221,.48232,.87600],
  ['Dominion Road',-208.78328,3131.40196,.98037,.19717,true],
  ['England Street',-89.11834,-584.41416,-.92956,.36866,true],
  ['Corinth Street',6509.76533,1978.49256,-.45871,-.88858,true],
  ['Auld Street',669.73603,-17827.38892,-.54059,-.84129],
  ['Saint Albans Avenue',-349.53273,2846.02738,.25706,-.9664],
  ['Meadowbank Road',6501.41498,1930.21579,.90749,-.42008],
  ['Swaffield Road',8138.55573,12633.4185,-.87714,.48023]
]
let bytes=0,checks=0,worst=0,gap=0
for(const [name,x,z,nx,nz,pad] of sections){
  const i=Math.floor(x/120),j=Math.floor(z/120),key='ground'+i+'_'+j
  area(120*i+60,120*j+60,330)
  const b=new District(world,i*120,j*120,120,0,1)
  const {items,kerbs}=roadLayers(b,2),cuts=markings(b).cuts
  const step=groundStep(b),n=120/step+1
  const y=new Float32Array(n*n),slope=new Int16Array(n*n*2)
  for(let l=0;l<n;l++)for(let m=0;m<n;m++){
    const u=b.ox+l*step,v=b.oz+m*step
    y[l+m*n]=apronVertex(u,v,meshVertex(b,u,v,step),step)
  }
  const height=gridSampler(b,y,n,step,retain(b,y,slope,n,step))
  createKerbs(b,kerbs,new Uint8Array(768*768*4),768,items,accessPaths(b,3.76),cuts,height)
  const heights=districtHeights([b]),data=b.finish()
  const ramps=rampTiles(data)
  assert(ramps?.cells.size>0,name)
  groups.set(key,{ramps})
  for(const part of data.parts)if(part.ramps){
    assert(['tactile','kerb'].includes(part.id))
    assert.equal(part.ramps.length%2,0)
    bytes+=part.ramps.byteLength
  }
  for(const reverse of [false,true]){
    let prior=null,hit=0,warnings=0
    for(let k=-8;k<=38;k++){
      const d=(reverse?30-k:k)*.038
      const a=x+nx*d,c=z+nz*d,[u,v]=toVilla(a,c)
      const current=stream.floor(u,v,prior)
      if(prior!=null){
        const step=Math.abs(current-prior)
        assert(step<.048,name+' '+d+' step '+step)
        worst=Math.max(worst,step)
      }
      prior=current
      if(d<.04||d>1.06)continue
      let top=-Infinity
      heights(a,c,(material,y)=>{
        if(material==='tactile')warnings++
        if(material==='kerb'||material==='tactile')top=Math.max(top,y)
      })
      assert(Number.isFinite(top),name+' missing surface')
      const dy=Math.abs(top-current-home.alt)
      assert(dy<.0001,name+' '+d+' error '+dy)
      gap=Math.max(gap,dy)
      hit++;checks++
    }
    assert(hit>=25&&(!pad||warnings>=10),name+' inadequate ramp samples')
  }
  // A raised table and a pavement on another deck cannot inherit
  // the nearby dropped kerb. Unloading the cell removes its index.
  const a=x+.386*nx,c=z+.386*nz,h=world.terrain(a,c)
  assert.equal(rampFloor(groups,a,c,h+1.52),undefined)
  assert.equal(rampFloor(groups,a,c,h-1.52),undefined)
  groups.delete(key)
  assert.equal(rampFloor(groups,a,c,h),undefined)
  if(pad){
    const level=new District(world,i*120,j*120,120,0,1)
    createKerbs(level,kerbs,new Uint8Array(768*768*4),768,[],[],
      cuts.map(c=>({...c,level:true})),height)
    assert(!rampTiles(level.finish()),name+' raised crossing')
    if(name==='Marine Parade'){
      // A similar total drop concentrated in one vertical wall must
      // still exclude the slab, even at the same plan coordinates.
      const cliff=new District(world,i*120,j*120,120,0,1)
      createKerbs(cliff,kerbs,new Uint8Array(768*768*4),768,[],[],cuts,
        (u,v)=>(u-x)*nx+(v-z)*nz>.58?19.6:20)
      districtHeights([cliff])(a,c,id=>assert.notEqual(id,'tactile'))
    }
  }
}
assert(bytes<sections.length*4096)
console.log({sections:sections.length,checks,bytes,worst,gap})
