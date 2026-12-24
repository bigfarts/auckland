// node test/architecture-tile-relief.mjs [maps.raw]
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {tileRelief} from '../src/auckland/architecture-tile-relief.js'
import {finishSources} from './wgsl-finish.mjs'

const n=512,size=n/8
function maps(){
  const colour=new Uint8Array(4*n*n),normal=new Uint8Array(4*n*n)
  tileRelief(n,colour,normal)
  return {colour,normal}
}
const {colour,normal}=maps()
assert.deepEqual(maps(),{colour,normal})
const texel=(x,y)=>4*(n*((y+n)%n)+(x+n)%n)
const channel=(p,k)=>(normal[p+k]-127.5)/127.5
let light=0,across=0,valid=true
for(let p=0;p<normal.length;p+=4){
  const x=channel(p,0),y=channel(p,1),z=channel(p,2)
  valid&&=colour[p+3]===255&&normal[p+3]===255&&z>0&&Math.abs(x*x+y*y+z*z-1)<.024
  across+=x*x
  light+=colour[p]/255
}
assert(valid,'all texels have opaque pigment and unit, outward normals')
assert(Math.abs(light/(n*n)-.85)<.015,'preserve surveyed roof colours at a distance')
assert(Math.sqrt(across/(n*n))<.19,'avoid a continuous steep metal trough')

// Include the wrapping lap, where y-3 is on the last course. Locate
// each physical nose before testing the shadow on the tile below it.
let crisp=0,shadow=0,ridge=0
for(let y=0;y<n;y+=size)for(let x=0;x<n;x++){
  let lip=y,slope=0,sides=0
  for(let k=-16;k<48;k++){
    const ny=channel(texel(x,y+k),1)
    if(ny<slope){slope=ny;lip=y+k}
    if(ny<-.47)sides++
  }
  assert(lip>=y-3&&lip<=y+4,'course stayed registered')
  if(slope<-.62&&sides>=1&&sides<=4)crisp++
  shadow+=colour[texel(x,lip-3)]
  ridge+=colour[texel(x,lip+8)]
}
assert(crisp>8*n*.985,'one resolved bevel per course')
assert(shadow<ridge*.8,'occlusion lies under the bevel')
const tile=finishSources('NZ interlocking tiles')
assert(tile.length>=2)
for(const {fragment} of tile){
  assert.match(fragment,/textureSample\(normalMapTexture/)
  assert.match(fragment,/scene\.roughness[^;]*scene\.wetness/)
  assert.match(fragment,/fragmentColor\.w = 0\.5f/)
  assert.match(fragment,/aerialRoof\(p, adjustedBase_2, distanceM\)/)
  assert.doesNotMatch(fragment,/enamelGlint|metalLobe/)
}
for(const {fragment} of finishSources('NZ long-run'))assert.match(fragment,/enamelGlint\(/)
if(process.argv[2])writeFileSync(process.argv[2],Buffer.concat([colour,normal]))
console.log('Checked interlocking tile normals, laps, diffuse tint and',tile.length,'WGSL variants')
