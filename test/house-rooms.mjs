// node test/house-rooms.mjs
import {lampPool} from '../src/wgsl/lamps-pool.wgsl.js'
import {finishSources} from './wgsl-finish.mjs'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {CustomBlending,ImageLoader,OneFactor,OneMinusSrcAlphaFactor,SrcAlphaFactor,ZeroFactor} from '../vendor/three/three.module.js'
import {District} from '../src/auckland/batch.js'
import {columns,rows,stockSize} from '../src/auckland/architecture-stock-layout.js'
import {homeFurnishings,inventories} from '../src/auckland/architecture-interiors.js'
import {paneMaterials} from '../src/auckland/architecture-panes.js'
import {roomCoordinates} from '../src/auckland/architecture-rooms.js'
import {recessedWindow} from '../src/auckland/architecture-casements.js'
import {villaSash} from '../src/auckland/architecture-victorian.js'
import {roomApertures} from '../src/auckland/night-lamps-rooms.js'

// Both shader families sample this single canvas. Include every mip,
// down to and including 1x1, in the budget comparison.
function bytes(w,h){
  let n=0
  while(w+h>2){
    n+=4*w*h
    w=Math.max(1,w>>1)
    h=Math.max(1,h>>1)
  }
  return n+4
}
const memory=[]
for(const q of [0,1,2]){
  const w=stockSize(q),old=q?366:286
  assert(columns*rows>=60)
  assert.equal(w%2,0)
  const budget=bytes(5*old,11*old/2)
  const resident=bytes(columns*w,rows*w/2)
  assert(resident<=budget)
  memory.push([resident,budget])
}

const key='detail/room-furnishings.webp'
const file=await readFile(new URL('../public/assets/'+key,import.meta.url))
assert.equal(file.toString('ascii',8,16),'WEBPVP8X')
assert(file[20]&16,'Sofa and dining cells require an alpha channel')
const image={naturalWidth:file.readUIntLE(24,3)+1,naturalHeight:file.readUIntLE(27,3)+1}
assert.equal(image.naturalWidth*5,image.naturalHeight)
assert(image.naturalWidth>=stockSize(2))

// An embedded asset never requires a second request. If an older copy
// cannot supply the image, the shared canvas still works without it.
const url=URL.createObjectURL(new Blob([file],{type:'image/webp'}))
globalThis.window={localAssets:{[key]:url}}
const prior=ImageLoader.prototype.loadAsync
try{
  ImageLoader.prototype.loadAsync=async address=>{
    assert.equal(address,url)
    return image
  }
  assert.equal(await homeFurnishings(),image)
  const previous={...image,naturalHeight:image.naturalHeight/2}
  ImageLoader.prototype.loadAsync=async()=>previous
  assert.equal(await homeFurnishings(),previous)
  ImageLoader.prototype.loadAsync=async()=>({...image,naturalHeight:1})
  assert.equal(await homeFurnishings(),null)
  let attempts=0
  ImageLoader.prototype.loadAsync=async()=>{attempts++;throw Error('unavailable')}
  assert.equal(await homeFurnishings(),null)
  assert.equal(attempts,1)
}finally{
  delete globalThis.window
  ImageLoader.prototype.loadAsync=prior
  URL.revokeObjectURL(url)
}

const materials={},shared={value:{}}
paneMaterials(materials,shared)
const shader={uniforms:{}}
materials.housePane.onBeforeCompile(shader)
assert.equal(shader.uniforms.shopStock,shared)
for(const {fragment} of finishSources('Auckland domestic casements')){
  assert.equal(fragment.match(/var shopStockMap: texture_2d<f32>/g)?.length,1)
  assert.match(fragment,/let floorResult = roomBits - rollerCode \* 32f/)
  assert.match(fragment,/let roller = measuredShade \|\|/)
  assert.match(fragment,/let measuredSlats = rollerCode > 33f/)
  assert.match(fragment,/let measuredDrape = rollerCode >= 74f/)
  assert.match(fragment,/let left = floor\(pair \/ 13f\)/)
  assert.match(fragment,/centreM = \(right - left\) \/ 24f/)
  assert.match(fragment,/let venetian = measuredSlats \|\|/)
  assert.match(fragment,/pitchM = \(rollerCode - 10f\) \* 0\.001f/)
  assert.match(fragment,/let ramp = stop \* \(stop - vec2f\(coverage\)\)/)
  assert.match(fragment,/glassRain\(.*select\(1f, 0f, openSash\)\)/)
  // Keep night and privacy diffusion, and filter at the actual projected
  // footprint on clear glass. The fade distance belongs to the opening.
  assert.match(fragment,/let haze = select\(scene\.nightLevel, 1f, obscureM\)/)
  assert.match(fragment,/gloss2 \* haze, 0\.487f \* haze, offset\)/)
  assert.match(fragment,/let centre = delta - offset;\s*let distance2_ = dot\(centre, centre\)/)
}

// Recesses overlap the glass at jambs and sills. Keep the window tag
// when blending contact shadows or a canopy lamp will light the room twice.
const shade=materials.archRecess
assert(shade.transparent&&!shade.depthWrite)
assert.equal(shade.blending,CustomBlending)
assert.deepEqual([shade.blendSrc,shade.blendDst],[SrcAlphaFactor,OneMinusSrcAlphaFactor])
assert.deepEqual([shade.blendSrcAlpha,shade.blendDstAlpha],[ZeroFactor,OneFactor])
const pool=lampPool({ENTRY_LIGHTS:1}).fragment
const skip=pool.slice(pool.lastIndexOf('@fragment')).match(/abs\(film\.a - ([\d.]+)\) < ([\d.]+) \{ discard;/)
assert(skip,'Missing lamp exclusion for self-lit surfaces')
for(const {fragment} of finishSources('Auckland bays and shopfronts')){
  const mark=fragment.match(/if \(retail && form != 25f && glaze > ([\d.]+)f\) \{\s*fragmentColor\.w = ([\d.]+)f;/)
  assert(mark&&+mark[1]>0&&+mark[1]<1,'Tag the pane without masking opaque frames')
  assert(mark.index>fragment.lastIndexOf('fragmentColor ='),'Glass tag lost in the output transform')
  for(const alpha of [+mark[2],Math.round(mark[2]*255)/255]){
    assert(Math.abs(alpha-skip[1])<+skip[2],'Lamp pass missed the shop tag')
  }
  assert.equal(fragment.match(/var shopStockMap: texture_2d<f32>/g)?.length,1)
  assert.match(fragment,/let surfaces = roomSurfaces\(/)
  assert.match(fragment,/(?:let|var) rear = fittings\(stock, backUV\)/)
}

// Trace image copies into the real stock canvas at both texture sizes.
// The apartment walls and seats must not overwrite shop inventory.
for(const quality of [0,1]){
  const width=stockSize(quality),cells=[]
  const gradient=()=>({addColorStop(){}})
  const ctx={
    createLinearGradient:gradient,createRadialGradient:gradient,
    translate(x,y){this.tile=(x+2*y*columns)/width},
    drawImage(source,x,y,w,h){
      assert.equal(source,image)
      assert(x===0&&y+h<=source.naturalHeight)
      cells[y/h]=this.tile
    }
  }
  const ops='save restore rotate scale clip rect fillRect clearRect strokeRect fillText beginPath moveTo lineTo ellipse roundRect fill'
  for(const op of ops.split(' '))ctx[op]=()=>{}
  const doc=globalThis.document
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  try{inventories(quality,image).dispose()}
  finally{if(doc)globalThis.document=doc;else delete globalThis.document}
  assert.deepEqual(cells,[55,56,57,58,59,1,7,26,27,20])
}

// All three parts of a raised sash carry the same full window dimensions
// and tenant number. The unglazed opening must never become a second light.
const b=new District(null,0,0,60,0,1)
const p={id:11256,period:'villa',salt:3,frame:0xe4decb,trim:0xf7f5e8}
const win={x:.6,y:2,w:1.2,h:2,l:0,r:1.2,a:1,c:3,seed:.93}
villaSash(b,p,win,-.16)
roomCoordinates(b,0,p,win)
const {parts}=b.finish()
const {u,p:positions}=parts.find(item=>item.id==='housePane')
// One point on the street must not stretch or reverse across a pane as
// the probe fades. Reconstruct the shared centre from all three sections
// using the vertex shader’s dimensions (1/24 m) and fractional UVs.
for(let i=0,j=0;i<u.length;i+=2,j+=3){
  const code=Math.floor(u[i+1]/2)-1
  const width=code%128/24,height=(code>>7)%128/24
  const x=positions[j]+(.5-u[i]%2)*width
  const y=positions[j+1]+(.5-u[i+1]%2)*height
  assert(Math.abs(x-win.x)<.012&&Math.abs(y-win.y)<.012)
}
assert.equal(u.length,24)
assert.equal(u[0],u[8]+32768)
assert.equal(u[8],u[16])
assert.equal(u[7],u[9])
assert.equal(u[1]+1,u[23])
const light=roomApertures({children:[{
  name:'Auckland housePane',geometry:{attributes:{position:{array:positions},uv:{array:u}}},
  matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}
}]})
assert.equal(light.length,8)
assert.equal(light[3],(u[0]*.5-1)%1024)
assert(Math.abs(light[6]-.6)<.002&&Math.abs(light[7]-1)<.002)

// Fixed lights retain integral UV corners even when the whole field
// is used. Where a sash tilts, its fractional UV still matches the
// opening below it. The collector must see one lamp for the whole set.
for(const [style,w,seed,compact,bar,rail] of [
  ['bevel',1.32,.3,true,.381,.751],['bevel',1.82,.93,false,.5,.751],
  ['modern',1.32,.24,true,.689,0],['modern',1.32,.57,true,.311,0],
  ['postwar',1.93,.4,true,.333,.678],['colonial',2.94,.7,true,.25,.5],
  ['ranch',2.1,.4,true,0,0]
]){
  const cell=new District(null,0,0,60,0,1)
  const home={...p,period:'bevel',eraStyle:style,modern:style==='modern',salt:2}
  const q={...win,seed,w,h:1.41,x:w/2,r:w,l:0,a:1.295,c:2.705,compact}
  recessedWindow(cell,home,q)
  roomCoordinates(cell,0,home,q)
  const {u,p:xyz}=cell.finish().parts.find(t=>t.id==='housePane')
  const code=u[1]/2-1,bars=code>>14,posts=bars%8
  assert.equal(u[1]+1,u[7])
  assert.equal(code%128,Math.round((w+.02)*24))
  assert.equal((code>>7)%128,Math.round((q.h+.02)*24))
  const offset=posts<4?(posts?1/(1+posts):0):.5+(posts<6?-1:1)*(2+posts%2)/16
  assert(Math.abs(offset-bar)<.007&&Math.abs((bars>>3)/64-rail)<.008)
  if(!compact){
    assert.equal(u.length,16)
    assert(Math.abs(u[9]%2-rail)<.002&&u[15]%2===1)
  }
  const emit=roomApertures({children:[{
    name:'Auckland housePane',geometry:{attributes:{position:{array:xyz},uv:{array:u}}},
    matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}
  }]})
  assert.equal(emit.length,8)
  assert.equal(emit[3],(u[0]/2-1)%1024)
}

// A measured blind changes the direct lamp only below its hem. Preserve
// the room key, full aperture and shape at both extremes of closure.
let tenant
for(const [roller,slats] of [[null],[0],[.78],[1],[null,24],[null,46],[null,63]]){
  const cell=new District(null,0,0,60,0,1)
  cell.face('housePane',0xffffff,[0,1,0],[2,1,0],[2,3,0],[0,3,0],[0,0,1,0,1,1,0,1])
  roomCoordinates(cell,0,{id:p.id,modern:true},{x:1,y:2,roller,slats})
  const {u,p:xyz}=cell.finish().parts.find(t=>t.id==='housePane')
  const code=u[0]/2-1,steps=Math.round(32*roller)
  tenant??=code
  assert.equal(code%32768,tenant)
  assert.equal(tenant>>10,3)
  assert.equal(code>>15,slats?slats+10:roller==null?0:1+steps)
  assert.equal(u[0]+1,u[2])
  assert.equal(u[1]+1,u[7])
  const emit=roomApertures({children:[{
    name:'Auckland housePane',geometry:{attributes:{position:{array:xyz},uv:{array:u}}},
    matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}
  }]})
  if(roller===1||slats)assert.equal(emit.length,0)
  else{
    assert.equal(emit.length,8)
    assert.equal(emit[3],tenant%1024)
    assert.equal(emit[1],2-steps/32)
    assert.equal(emit[7],1-steps/32)
  }
}

// Exercise both asymmetric jambs and every supported continuous sheer.
// The unit test uses a width of 2.4 m across z, making one code step
// exactly 20 cm in the coordinate of the projected night aperture.
function projection(treatment,expected){
  const cell=new District(null,0,0,60,0,1)
  cell.face('housePane',0xffffff,[0,1,0],[0,1,2.4],[0,3,2.4],[0,3,0],[0,0,1,0,1,1,0,1])
  roomCoordinates(cell,0,{id:p.id,modern:true},{x:1,y:2,...treatment})
  const {u,p:xyz}=cell.finish().parts.find(t=>t.id==='housePane')
  assert.equal(Math.fround(u[0]+1),u[2])
  assert.equal((u[0]/2-1)%32768,tenant)
  assert.equal((u[0]/2-1)>>15,expected)
  return roomApertures({children:[{
    name:'Auckland housePane',geometry:{attributes:{position:{array:xyz},uv:{array:u}}},
    matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}
  }]})
}
for(let l=0;l<=12;l++)for(let r=l;r<=12;r++){
  const emit=projection({curtains:[l/12,r/12]},74+l*13+r)
  if(l===r)assert(!emit.length)
  else{
    assert.equal(emit.length,8)
    assert.equal(emit[3],tenant%1024)
    assert(Math.abs(emit[2]-.1*(l+r))<.00001)
    assert(Math.abs(emit[6]-.1*(r-l))<.00001)
    assert.equal(emit[1],2)
    assert.equal(emit[7],1)
  }
}
for(let i=1;i<=12;i++)assert(!projection({sheer:i/32},242+i).length)

console.log({memory,image,encoded:file.length})
