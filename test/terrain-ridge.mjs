// Run with node test/terrain-ridge.mjs. Test the two street surfaces
// against the actual decimated ridge and worker-generated distance DEM.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {District} from '../src/auckland/batch.js'
import {cellOf,keyOf,surfaceAt} from '../src/auckland/archive.js'
import {buildRidge,reliefGrid} from '../src/auckland/ridge.js'
import {coarseHeights,landCoverage,markGround} from '../src/auckland/ridge-mesh.js'
import {meshVertex,groundStep} from '../src/auckland/streetscape-height.js'
import {edgeOffsets} from '../src/auckland/terrain-ridge-boundary.js'
import {stationRelief} from '../src/auckland/terrain-ridge-stations.js'
import {crossingDistance} from '../src/auckland/streetscape-track-grade.js'
import {separatedRail} from '../src/auckland/terrain-formation.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {platforms,groundPoint} from '../src/auckland/station-index.js'
import {district} from './district.mjs'

const {area,world}=district()
const tex=landCoverage(),near=new Map()
const horizon={ridge:435,near,mat:{inner:{ground:{uniforms:{groundCoverage:{value:tex}}}}}}
globalThis.self={postMessage({layers,error}){
  if(error)throw Error(error)
  for(const {i,j,ground} of layers||[])if(ground)
    near.set(keyOf(i,j),{terrain:{geometry:{attributes:{position:{array:ground.position}}}}})
}}
await import('../src/auckland/distance-worker.js')
function load(path,id=path){
  const data=readFileSync(new URL('../Auckland-data/'+path+'.js',import.meta.url),'utf8')
  const raw=Uint8Array.from(gunzipSync(Buffer.from(data.split('"')[3],'base64')))
  self.onmessage({data:{id,raw}})
}
load('freeways')
let seams=0,seamPeak=0
for(const [x,z] of [[10864,6480],[11570,15360],[-3424,-14040],[-10613,2160],[1001,2400]]){
  area(x,z,310)
  const ox=Math.floor(x/240)*240,oz=Math.floor(z/240)*240
  const [i,j]=cellOf(ox,oz),id=keyOf(Math.floor(i/4),Math.floor(j/4))
  if(!near.has(keyOf(i,j)))load('landform/'+id,id)
  const sheet=near.get(keyOf(i,j)).terrain.geometry.attributes.position.array
  const g=buildRidge(new District(world,ox,oz,240,2,0))
  const coarse=coarseHeights(g.position,ox-i*1200,oz-j*1200,sheet)
  for(const dx of [0,120])for(const dz of [0,120]){
    const ground={x:ox+dx,z:oz+dz,size:120}
    const groups=[{ground:{x:ox,z:oz,size:240}},{ground}]
    for(const order of [groups,[...groups].reverse()]){
      markGround(horizon,order)
      assert.equal(tex.image.data.filter(v=>v===127).length,3)
      assert.equal(tex.image.data[(ground.x/120&31)+32*(ground.z/120&31)],255)
    }
    const b=new District(world,ground.x,ground.z,120,1,0),step=groundStep(b)
    const pts=[],bands=[],expected=[]
    for(let k=0;k<coarse.length;k++){
      const x=g.position[3*k]-dx,z=g.position[3*k+2]-dz
      if(x<0||x>120||z<0||z>120||x%120&&z%120)continue
      const y=meshVertex(b,ground.x+x,ground.z+z,step)
      for(const band of [0,1]){
        pts.push(x,y+band*.132,z)
        bands.push(band)
        expected.push([g.position[3*k+1],coarse[k]])
      }
    }
    assert.equal(expected.length,2*480/step)
    const packet={positions:Float32Array.from(pts),raised:Uint8Array.from(bands)}
    const low=edgeOffsets(horizon,ground,packet)
    assert(low instanceof Int16Array)
    assert.equal(edgeOffsets({...horizon,ridge:734},ground,packet),undefined)
    for(let k=0;k<low.length;k++){
      const y=packet.positions[k*3+1]
      assert(Math.abs(y+.132*(1-bands[k])-expected[k][0])<.00003)
      seamPeak=Math.max(seamPeak,Math.abs(y+low[k]/256-expected[k][1]))
      seams++
    }
  }
}
delete globalThis.self
assert(seamPeak<.002)

// Sample every exposed platform and its grade envelope. The southern
// extension in particular replaced fields and excavations after the
// original flight, well outside the footprint of the platform itself.
const blocks=new Map()
for(const s of platforms){
  if(s.enclosed||s.trench)continue
  for(const [u,a,b] of s.rows){
    for(const v of [a-3,(a+b)/2,b+3]){
      const [x,z]=groundPoint(s,u,v),ox=Math.floor(x/240)*240,oz=Math.floor(z/240)*240
      const mask=stationRelief(ox,oz)
      assert(mask?.[Math.floor((x-ox)/12)+20*Math.floor((z-oz)/12)])
      for(let i=ox-240;i<=ox+240;i+=240)for(let j=oz-240;j<=oz+240;j+=240){
        if(stationRelief(i,j))blocks.set(i*65536+j,[i,j])
      }
    }
  }
}
// A narrower crossing cache must preserve the full survey bucket,
// including negative coordinates and exact cell boundaries.
function fullCrossing(x,z){
  if(separatedRail(x,z))return 5
  let best=sealDistance(world,x,z,2.77)
  if(best<=-.2)return best
  for(const e of world.segments(x,z)){
    if(e.flags&6||e.k<10||e.k>14&&e.k!==17&&e.k!==21)continue
    const u=x-e.ax,v=z-e.az
    const t=Math.max(0,Math.min(e.len,e.tx*u+e.tz*v))
    best=Math.min(best,Math.hypot(u-e.tx*t,v-e.tz*t)-e.half)
  }
  return best
}
let surveyed=0,changed=0,peak=0
for(const [ox,oz] of blocks.values()){
  area(ox+120,oz+120,180)
  const b=new District(world,ox,oz,240,2,0)
  const tile=world.at(b.cx,b.cz),mask=stationRelief(ox,oz)
  const {h,n,step}=reliefGrid(b,tile,false)
  for(let i=1;i<n-1;i++)for(let j=1;j<n-1;j++){
    if(!mask[Math.floor(i*step/12)+20*Math.floor(j*step/12)]||!(i*step%120)||!(j*step%120))continue
    const x=ox+i*step,z=oz+j*step,y=b.ground(x,z)
    assert.equal(crossingDistance(world,x,z),fullCrossing(x,z))
    peak=Math.max(peak,Math.abs(y-h[i+j*n]))
    surveyed++
    if(Math.abs(surfaceAt(tile,x,z)-y)>.07)changed++
  }
}
assert(peak<.00002&&changed>15000)
console.log({seams,seamPeak,blocks:blocks.size,surveyed,changed,peak})
