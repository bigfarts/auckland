// node test/vegetation-outlook.mjs
// Exercise the Blob path used by the offline viewer, the native and
// bundled gzip readers, and the exact geometry-to-calendar handoff.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {gunzipSync} from 'node:zlib'
import {amendedCanopy,readCanopyChanges} from '../src/auckland/canopy-changes.js'
import {groveData,readGroveMix} from '../src/auckland/outlook-vegetation-data.js'
import {groveMaterials,crowns} from '../src/auckland/outlook-canopy.js'
import {forest} from '../src/auckland/outlook-build.js'
import {hash} from '../src/auckland/world.js'
import {treeAxes} from '../src/auckland/vegetation-packet.js'

const localAssets=Object.create(null)
const native=globalThis.DecompressionStream
const groves=fileURLToPath(new URL('../public/assets/groves/',import.meta.url))
const folder=process.argv.find(x=>x.startsWith('--dir='))?.slice(6)||groves
globalThis.window={localAssets}
try{
  let bytes=0
  const updated=existsSync(join(folder,'changes.bin'))
  for(const name of updated?['stands','branches','seasons','changes']:['stands','branches','seasons']){
    const id='groves/'+name+'.bin'
    const dir=name==='seasons'||name==='changes'?folder:groves
    const data=readFileSync(join(dir,name+'.bin'))
    bytes+=data.length
    localAssets[id]=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}))
  }
  const canopyDay={value:196},wetness={value:.65}
  const {render,cast,ready}=groveMaterials({canopyDay,wetness},2260)
  await ready
  const packed=await groveData('seasons')
  const edits=updated&&await groveData('changes')
  globalThis.DecompressionStream=undefined
  assert.deepEqual(await groveData('seasons'),packed)
  if(edits)assert.deepEqual(await groveData('changes'),edits)
  globalThis.DecompressionStream=native
  const changes=edits&&readCanopyChanges(edits)
  const mix=readGroveMix(packed)
  assert.throws(()=>readGroveMix(packed.subarray(1)))
  assert.throws(()=>readGroveMix(packed.subarray(0,-1)))
  assert.equal(mix(-1e7,1e7),0)
  for(const name of ['canopyDay','stands','branches'])assert.equal(cast.uniforms[name],render.uniforms[name])
  assert.equal(render.uniforms.canopyDay,canopyDay)
  assert.equal(render.uniforms.wetness,wetness)
  const model=render.uniforms.stands.value.image
  const wood=render.uniforms.branches.value.image
  assert.deepEqual([model.width,model.height,model.depth],[192,96,96])
  assert.deepEqual([wood.width,wood.height],[2048,1536])

  // Each form has at least one empty voxel at the perimeter, so
  // interpolation cannot grow one form's branches from another.
  const densities=new Float64Array(16),moments=new Float64Array(16)
  for(let z=0,k=0;z<96;z++)for(let y=0;y<96;y++)for(let x=0;x<192;x++,k+=4){
    const [r,g,b]=[x%48,y%48,z%48]
    const slot=Math.floor(x/48)+4*Math.floor(y/48)+8*Math.floor(z/48)
    const leaf=model.data[k],branch=model.data[k+1]
    if(Math.min(r,g,b)===0||Math.max(r,g,b)===47)assert.equal(leaf+branch,0)
    let mass=leaf
    if(slot===5||slot===13){
      // The upper endpoint of each Norfolk shelf is also the lower
      // endpoint of the next, guaranteeing continuous vertical sampling.
      if(g<47)assert.equal(model.data[k+3],model.data[k+4*model.width])
      mass=(leaf+2*model.data[k+2]+model.data[k+3])*.25
    }else assert(model.data[k+3]<=leaf)
    densities[slot]+=mass
    moments[slot]+=mass*((g+.5)*1.22/48-.0976)
  }
  assert(densities.every(x=>x>0))
  // The forest pine carries its sprays higher than an open-grown pine.
  // Mature Norfolk pines also have a second, elevated whorl of branches.
  const centre=i=>moments[i]/densities[i]
  assert(centre(12)>centre(4)+.05)
  assert(centre(13)>centre(5)+.1)

  // Every azimuth and elevation must retain a projected branch
  // silhouette and a meaningful depth before perspective projection.
  const visible=new Uint32Array(16*12)
  for(let y=0,k=0;y<1536;y++)for(let x=0;x<2048;x++,k+=2){
    const cover=wood.data[k],depth=wood.data[k+1]
    assert(depth<=cover)
    if(cover&&depth)visible[(x>>7)+16*(y>>7)]++
  }
  assert(visible.every(x=>x>0))
  let trees=0,cells=0,matched=0
  const axes=new Float32Array(16)
  for(const [i,j] of [[1,-1],[-1,-1],[4,3],[3,-3]]){
    const page=new URL('../Auckland-data/outlook/'+i+'_'+j+'.js',import.meta.url)
    const src=gunzipSync(Buffer.from(readFileSync(page,'utf8').split('"')[3],'base64'))
    const view=amendedCanopy(new DataView(src.buffer,src.byteOffset,src.byteLength),changes)
    const raw=Buffer.from(view.buffer,view.byteOffset,view.byteLength)
    const count=raw.readUInt32LE(8)
    const stand=forest(i,j,count,view)
    const mesh=crowns({i,j,trees:stand},render)
    assert.equal(mesh.geometry.instanceCount,stand.stem.length/4)
    // Map-aligned crowns apply the survey radius after rotation. The
    // inverse shader transform should reconstruct a canonical branch
    // from the walking matrix within the yaw quantisation error.
    const {survey}=mesh.geometry.attributes
    for(let k=0;k<survey.count;k++){
      const t=4*k,key=hash(stand.stem[t],stand.stem[t+2])
      const model=survey.getY(k),bearing=survey.getX(k)
      const h=stand.stem[t+3],form=stand.kind[t],flags=stand.kind[t+1]
      if(form===4)assert.equal(model,(flags&16)&&h>=20?12:4)
      else if(form===5)assert.equal(model,h>=28?13:5)
      else if(form===1)assert.equal(model,h<7?14:1)
      else if(form===9)assert.equal(model,(flags&64)||bearing&&(key&1)?15:9)
      else assert.equal(model,form)
      if(!bearing)continue
      const rx=stand.spread[t]*.1,rz=stand.spread[t+1]*.1
      const yaw=(bearing-1)*2*Math.PI/65534
      assert.equal(Math.round(key*.00421*128/Math.PI)&255,stand.kind[t+2])
      treeAxes(axes,0,{rx,rz,key,h:10,dx:0,dz:0},'broad')
      assert(Math.abs(axes[0]-.259*rx*Math.cos(yaw))<.0005)
      assert(Math.abs(axes[2]+.259*rz*Math.sin(yaw))<.0005)
      assert(Math.abs(axes[8]-.259*rx*Math.sin(yaw))<.0005)
      assert(Math.abs(axes[10]-.259*rz*Math.cos(yaw))<.0005)
      matched++
    }
    // The optical calendar is calculated from the effective tree rows.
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
  assert(matched>0&&matched<trees)
  console.log({bytes,forms:densities.length,silhouettes:visible.length,trees,cells,matched})
}finally{
  globalThis.DecompressionStream=native
  for(const url of Object.values(localAssets))URL.revokeObjectURL(url)
  delete globalThis.window
}
