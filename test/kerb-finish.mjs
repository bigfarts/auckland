// node test/kerb-finish.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {kerbChain,kerbUV,crossingUV,stripBase,stripScale,hasStone} from '../src/auckland/streetscape-kerb-section.js'
import {createKerbs,streetPanel} from '../src/auckland/streetscape-curbs.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {markings} from '../src/auckland/streetscape-markings.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {roadLayers} from '../src/auckland/paving.js'

// A short ring, with a repeated vertex, closes on a joint. Both triangle
// winding orders preserve the same direction up the face and over the top.
const ring=[0,0,291,0,291,77,291,77,0,77,0,0]
const track=kerbChain(ring)
assert.equal(kerbChain(ring),track)
assert(Math.abs(track.at.at(-1)-14.72)<1e-6)
for(const kind of ['stone','concrete']){
  const count=track[kind]*track.at.at(-1)
  assert(Math.abs(count-Math.round(count))<1e-6)
}
assert(1/track.concrete<=3)
const from={concrete:1.5,stone:5},to={concrete:2,stone:6}
for(const sign of [1,-1]){
  const uv=kerbUV(from,to,sign,2,.186,.21)
  const point=([u,v])=>[u,Math.round(((v-stripBase)/stripScale-2)*1000)]
  assert.deepEqual(point(uv.slice(0,2)),[5,186])
  assert.deepEqual(point(uv.slice(4,6)),[6,210])
  assert.deepEqual(point(uv.slice(2,4)),sign===1?[5,210]:[6,186])
}

const {world,area}=district()
// A negative tag carries the vehicle opening through interpolation on
// both winding orders. Keep the width code separate from the heel mix.
for(const sign of [1,-1]){
  const uv=Float32Array.from(crossingUV(-1.7,1.7,sign,1.702,0,.49))
  const decode=v=>(-v-stripBase)/stripScale
  const heel=x=>(x-Math.floor(x)-.125)/.75
  assert.equal(uv[0],Math.fround(-1.7))
  assert.equal(uv[4],Math.fround(1.7))
  for(const t of [0,.37,.65,1]){
    const k=decode(Math.fround(uv[1]*(1-t)+uv[5]*t))
    assert.equal(Math.floor(k),170)
    assert(Math.abs(heel(k)-.49*t)<.0001)
  }
}

const count=[0,0,0,0,0]
function sample(x,z,level){
  const b=new District(world,x,z,120,level,1)
  const height=(x,z)=>groundAt(b,x,z)
  const {items,kerbs}=roadLayers(b)
  createKerbs(b,kerbs,new Uint8Array(512*512*4),512,items,accessPaths(b,4),markings(b).cuts,height)
  const part=b.batches.get('kerb')
  const {i,u,p}=part
  const points=new Map()
  const kinds=new Set()
  for(let j=0;j<i.length;j+=3){
    let material,half
    for(let k=0;k<3;k++){
      const n=i[j+k],along=Math.fround(u[2*n]),around=Math.fround(u[2*n+1])
      assert(Number.isFinite(along+around))
      const crossing=around< -stripBase
      const code=crossing?4:around>stripBase?Math.floor((around-stripBase)/stripScale):0
      if(crossing){
        const band=(-around-stripBase)/stripScale,width=Math.floor(band)
        const depth=(band-width-.125)/.75
        if(!k)half=width
        assert.equal(width,half,'Width changed within triangle')
        assert(width>0&&width<=386)
        assert(depth>=-.0001&&depth<=1.0001,'Outside the heel')
        assert(Math.abs(along)<=width*.01+.686,'Outside the shoulder')
      }else assert(code>=0&&code<=3)
      if(k===0){
        material=code
        count[code]++
        kinds.add(code)
      }
      assert.equal(code,material,'marker straddles a triangle')
      if(!code)continue
      const dx=x+p[n*3],dz=z+p[n*3+2]
      if(Math.abs(dx/120-Math.round(dx/120))<.003||Math.abs(dz/120-Math.round(dz/120))<.003)
        points.set([code,dx.toFixed(5),dz.toFixed(5),around].join('/'),along)
    }
  }
  return {points,kinds,items}
}
let common=0
for(const [x,z,id,stone] of [[-4010,-269,7638460,true],[-251,2777,7635337,true],
  [-6788,5546,1210901385,false],[13503,37873,213124860,false]]){
  area(x,z,380)
  const a=Math.floor(x/120)*120,c=Math.floor(z/120)*120
  const current=sample(a,c,0)
  const item=current.items.find(r=>r.id===id)
  assert(item&&hasStone(item)===stone,String(id))
  assert(current.kinds.has(stone?2:1))
  if(!stone)assert(!current.kinds.has(2))
  for(const [u,v,l] of [[a+120,c,0],[a,c+120,0],[a,c,1]]){
    const next=sample(u,v,l)
    for(const [key,s] of next.points){
      const t=current.points.get(key)
      if(t===undefined)continue
      assert(Math.abs(s-t)<.003,'joint shifted at block boundary '+key)
      common++
    }
  }
}
const pad=new District(world,0,0,120,1,1)
streetPanel(pad,(x,z)=>Math.abs(x-2.5)*.23,1,[[0,0],[0,5],[5,5],[5,0]],0xffffff,.002)
assert(pad.batches.get('kerb').u.every(v=>Math.abs(v)<3),'street panel received joints')
assert(count.every(n=>n>100)&&common>54)
console.log('Kerb facets',count,'matched seam vertices',common)
