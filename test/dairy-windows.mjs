// Check the physical display volume and exact joints with the virtual shelves.
import assert from 'node:assert/strict'
import {stockWindow} from '../src/auckland/architecture-window-fixtures.js'
import {District} from '../src/auckland/batch.js'
import {display} from '../src/auckland/architecture-arcades.js'
import {displayGrid} from '../src/auckland/architecture-shop-entry.js'
import {finishSources} from './wgsl-finish.mjs'

const world={terrain:()=>0}
const label={name:'Dairy',k:2,detail:'convenience'}
const sets=new Set()
let cases=0,racks=0,maximum=0
for(const width of [.902,1.106,1.337,1.514,2.477])for(const height of [1.457,2.171]){
  for(let seed=0;seed<65;seed++)for(const main of [true,false]){
    const b=new District(world,0,0,12,0,1)
    stockWindow(b,width,height,1,seed,main,label)
    const [mesh]=b.finish().parts
    assert.equal(mesh.id,'archAisle')
    for(let j=0;j<mesh.p.length;j+=3){
      const x=mesh.p[j],y=mesh.p[j+1],z=mesh.p[j+2]
      assert(Math.abs(x)<width*.5+.001&&y>=0&&y<height&&z>-.473&&z<.067)
    }
    const layout=[]
    for(let j=0;j<mesh.u.length;j+=8){
      const tag=Math.floor(-mesh.u[j]/128)
      assert([6,9,40].includes(tag))
      if(tag!==9)continue
      for(let k=j;k<j+8;k+=2){
        assert(-mesh.u[k]/128>=9&&-mesh.u[k]/128<9+1/128)
        assert(mesh.u[k+1]>0&&mesh.u[k+1]<1)
      }
      layout.push([mesh.u[j],mesh.u[j+1]])
    }
    assert(layout.length>=3)
    sets.add(JSON.stringify(layout))
    maximum=Math.max(maximum,mesh.i.length/3)
    cases++
  }
}
assert(sets.size>42&&maximum<146)
for(const width of [3.44,4.913,6.578,8.737])for(const cap of [2.497,3.227]){
  const grid=displayGrid({t:0,w:width},true,0)
  const p={seed:943,kind:4,body:0xf6e8d4,trim:0x403529}
  const {left,span,count}=grid
  for(let entry=0;entry<Math.min(count,7);entry++)for(const quality of [0,1]){
    const unit={w:width,t:0,grade:0,x:0,z:width,label,entry,access:true}
    const a={retail:true,units:[unit],clear:2.417}
    const b=new District(world,0,0,12,0,quality)
    display(b,unit,cap,0,p,a,0,true)
    const {parts}=b.finish()
    const pane=id=>parts.find(c=>c.id===id)
    const mesh=pane('archAisle')
    if(!quality){assert(!mesh);continue}
    assert(mesh&&pane('balustrade'))
    assert(pane('archPrint'))
    const l=left+entry*span
    for(let j=0;j<mesh.p.length;j+=3){
      assert(mesh.p[j]<=l+.001||mesh.p[j]>=l+span-.001)
      assert(mesh.p[j+2]>=-.474&&mesh.p[j+2]<.068)
    }
    const glass=pane('urbanGlass')
    for(let j=0;j<glass.u.length;j+=8){
      assert.equal(Math.floor(glass.u[j]/512)%32,1)
      assert.equal(Math.floor(glass.u[j]%512/64),entry+1)
      if(cap<2.51&&Math.floor(glass.u[j]/512)>=96)assert.equal(glass.u[j+1]%128,0)
    }
    racks++
  }
}
const variants=finishSources('Auckland bays and shopfronts')
for(const {fragment} of variants)assert(fragment.includes('let sourceBay ='))
for(let salt=0;salt<1024;salt++){
  const frac=x=>x-Math.floor(x)
  const rotate=Math.floor(frac(salt*.618034)*5)
  const step=1+Math.floor(4*frac(salt*.317839))
  const ids=new Set()
  for(let j=-2;j<=2;j++){
    const x=j*step+rotate
    const index=x-5*Math.floor(x*.2)
    ids.add(index)
    assert(index*104+(index===4?96:104)<=512)
  }
  assert.equal(ids.size,5)
}
console.log({cases,racks,maximum,layouts:sets.size,variants:variants.length})
