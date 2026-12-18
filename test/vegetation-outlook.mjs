// node test/vegetation-outlook.mjs
// Exercise the Blob path used by the offline viewer, the native and
// bundled gzip readers, and the exact geometry-to-calendar handoff.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {groveData,readGroveMix} from '../src/auckland/outlook-vegetation-data.js'
import {groveMaterials,crowns} from '../src/auckland/outlook-canopy.js'
import {forest} from '../src/auckland/outlook-build.js'

const localAssets=Object.create(null)
const native=globalThis.DecompressionStream
globalThis.window={localAssets}
try{
  let bytes=0
  for(const name of ['stands','branches','seasons']){
    const id='groves/'+name+'.bin'
    const data=readFileSync(new URL('../public/assets/'+id,import.meta.url))
    bytes+=data.length
    localAssets[id]=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}))
  }
  const canopyDay={value:196},wetness={value:.65}
  const {render,cast,ready}=groveMaterials({canopyDay,wetness},2260)
  await ready
  const packed=await groveData('seasons')
  globalThis.DecompressionStream=undefined
  assert.deepEqual(await groveData('seasons'),packed)
  globalThis.DecompressionStream=native
  const mix=readGroveMix(packed)
  assert.throws(()=>readGroveMix(packed.subarray(1)))
  assert.throws(()=>readGroveMix(packed.subarray(0,-1)))
  assert.equal(mix(-1e7,1e7),0)
  for(const name of ['canopyDay','stands','branches'])assert.equal(cast.uniforms[name],render.uniforms[name])
  assert.equal(render.uniforms.canopyDay,canopyDay)
  assert.equal(render.uniforms.wetness,wetness)
  const model=render.uniforms.stands.value.image
  const wood=render.uniforms.branches.value.image
  assert.deepEqual([model.width,model.height,model.depth],[144,96,96])
  assert.deepEqual([wood.width,wood.height],[2048,1536])

  // Each form has at least one empty voxel at the perimeter, so
  // interpolation cannot grow one form's branches from another.
  const densities=new Uint32Array(12)
  for(let z=0,k=0;z<96;z++)for(let y=0;y<96;y++)for(let x=0;x<144;x++,k+=4){
    const [r,g,b]=[x%48,y%48,z%48]
    const slot=Math.floor(x/48)+3*Math.floor(y/48)+6*Math.floor(z/48)
    const leaf=model.data[k],branch=model.data[k+1]
    if(Math.min(r,g,b)===0||Math.max(r,g,b)===47)assert.equal(leaf+branch,0)
    assert(model.data[k+3]<=leaf)
    densities[slot]+=leaf
  }
  assert(densities.every(x=>x>0))

  // Every azimuth and elevation must retain a projected branch
  // silhouette and a meaningful depth before perspective projection.
  const visible=new Uint32Array(16*12)
  for(let y=0,k=0;y<1536;y++)for(let x=0;x<2048;x++,k+=2){
    const cover=wood.data[k],depth=wood.data[k+1]
    assert(depth<=cover)
    if(cover&&depth)visible[(x>>7)+16*(y>>7)]++
  }
  assert(visible.every(x=>x>0))
  let trees=0,cells=0
  for(const [i,j] of [[1,-1],[-1,-1],[4,3],[3,-3]]){
    const page=new URL('../Auckland-data/outlook/'+i+'_'+j+'.js',import.meta.url)
    const raw=gunzipSync(Buffer.from(readFileSync(page,'utf8').split('"')[3],'base64'))
    const count=raw.readUInt32LE(8)
    const stand=forest(i,j,count,new DataView(raw.buffer,raw.byteOffset,raw.length))
    const mesh=crowns({i,j,trees:stand},render)
    assert.equal(mesh.geometry.instanceCount,stand.stem.length/4)
    // The published optical calendar comes from the original pack.
    // The worker can add or filter a few stems after decoding.
    const weights=Array.from({length:400},()=>[12,0,0])
    for(let k=16;k<16+count*14;k+=14){
      const x=Math.max(0,Math.min(19,Math.floor((raw.readUInt16LE(k)*.02-24)/60)))
      const z=Math.max(0,Math.min(19,Math.floor((raw.readUInt16LE(k+2)*.02-24)/60)))
      const slot=raw[k+11],h=raw[k+6]*.25
      const radius=Math.sqrt(raw[k+7]*raw[k+8])*.1
      assert(slot<12&&h>0)
      const area=radius*(.65*h+.7*radius)
      const w=weights[x+20*z]
      w[0]+=area
      if(slot===1||slot===6)w[1]+=area
      if(slot===9)w[2]+=area
    }
    for(let k=0;k<400;k++){
      const x=i*1200+k%20*60,z=j*1200+Math.floor(k/20)*60
      const code=mix(x,z)
      assert.equal(mix(x+59.98,z+59.98),code)
      const [area,deciduous,coast]=weights[k]
      assert(Math.abs(deciduous*15/area-(code&15))<.501,'stale autumn fraction at '+[x,z])
      assert(Math.abs(coast*15/area-(code>>4))<.501,'stale flowering fraction at '+[x,z])
      cells++
    }
    trees+=count
  }
  console.log({bytes,forms:densities.length,silhouettes:visible.length,trees,cells})
}finally{
  globalThis.DecompressionStream=native
  for(const url of Object.values(localAssets))URL.revokeObjectURL(url)
  delete globalThis.window
}
