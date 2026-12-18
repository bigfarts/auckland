import assert from 'node:assert/strict'
import {textures} from '../src/webgpu/webgpu-textures.js'

const log=[],created=[],samplers=[],shader=[],dispatch=[],rgb=[]
let views=0,groups=0
const queue={
 writeTexture(dst,source,layout,size){
   const [w,h,d]=size
   assert(w>0&&h>0&&d>0)
   assert.equal(layout.bytesPerRow%1,0)
   assert(!dst.texture.dead)
   assert(dst.texture.usage&2)
   const bytes=new Uint8Array(source.buffer,source.byteOffset,Math.min(20,source.byteLength))
   rgb.push({dst,layout,size,first:Array.from(bytes)})
   log.push('write')
 },
 copyExternalImageToTexture(src,dst,size){
   assert(dst.texture.usage&16)
   assert(dst.texture.usage&2)
   assert(src.source)
   rgb.push({src,dst,size})
   log.push('external')
 },
 submit(xs){assert.equal(xs.length,1);log.push('submit')}
}
function mockPipeline({fragment,compute}){
  assert(fragment||compute)
  return {getBindGroupLayout(){return {}}}
}
function mockPass(){
 return {
  setPipeline(p){assert(p)},
  setBindGroup(i,b){assert.equal(i,0);assert.ok(b)},
  draw(n){assert.equal(n,3);log.push('draw')},
  dispatchWorkgroups(...a){for(const u of a)assert.ok(Number.isInteger(u)&&u>0);dispatch.push(a)},
  end(){}
 }
}
const device={
 queue,features:new Set(['float32-filterable']),
 createShaderModule({label,code}){shader.push({label,code});return code},
 createComputePipeline:mockPipeline,
 createRenderPipeline:mockPipeline,
 createBindGroup({entries}){groups++;return entries},
 createTexture(desc){
   const [width,height,layers]=desc.size
   const {mipLevelCount}=desc
   assert.ok(Number.isInteger(mipLevelCount)&&mipLevelCount>0)
   assert.ok(mipLevelCount<=Math.floor(Math.log2(Math.max(width,height,desc.dimension==='3d'?layers:1)))+1)
   const resource={
    ...desc,width,height,depthOrArrayLayers:layers,
    createView(o){
     views++
     assert(!this.dead)
     assert.ok(o.baseMipLevel+o.mipLevelCount<=mipLevelCount)
     assert.ok(desc.dimension==='2d'||o.dimension==='3d')
     assert.ok(o.baseArrayLayer==null||o.baseArrayLayer+o.arrayLayerCount<=layers)
     if(o.dimension==='cube')assert.equal(layers,6)
     return {texture:resource,...o}
    },
    destroy(){assert.ok(!this.dead);this.dead=true;log.push('delete')}
   }
   created.push(resource);return resource
 },
 createSampler(o){samplers.push(o);return o},
 createCommandEncoder(){
  return {
   beginRenderPass(o){assert(!o.colorAttachments[0].view.texture.dead);return mockPass()},
   beginComputePass(){return mockPass()},
   copyTextureToTexture(a,b,c){assert(!a.texture.dead&&!b.texture.dead);log.push('copy')},
   finish(){return {}}
  }
 }
}
const api=textures({},device,()=>log.push('flush'),m=>assert.fail(m))
const {hooks:g}=api
const T=3553,A=35866,D=32879,C=34067,X=34069,rgba=6408,byte=5121
const basic={kind:'sampler2D',comparison:false},shadow={kind:'sampler2DShadow',comparison:true}
function bind(t=T,k=0){
  const h={};g.activeTexture(33984+k);g.bindTexture(t,h);return h
}
function sample(t=T,k=0){
  const kind=t===C?'samplerCube':t===A?'sampler2DArray':t===D?'sampler3D':'sampler2D'
  return api.resolve(k,{kind})
}
function count(k){return log.reduce((sum,s)=>sum+(k===s),0)}
const a=bind()
g.texStorage2D(T,11.58,35907,1536,1024)
g.texParameteri(T,10241,9987)
g.texParameterf(T,34046,8)
g.pixelStorei(37440,true)
const Bitmap=class ImageBitmap{}
const bmp=new Bitmap()
Object.assign(bmp,{width:1536,height:1024})
g.texSubImage2D(T,0,0,0,rgba,byte,bmp)
assert.equal(rgb.at(-1).src.flipY,false)
assert.equal(rgb.at(-1).dst.texture.format,'rgba8unorm-srgb')
assert.equal(count('flush'),0)
g.generateMipmap(T)
assert.equal(count('draw'),10)
const a1=sample()
assert.equal(a1.view.mipLevelCount,11)
assert.equal(a1.sampler.maxAnisotropy,8)
const unsampled=api.resolve(0,{...basic,sampler:null})
assert.strictEqual(unsampled.sampler,null)
assert.strictEqual(unsampled.view,a1.view)
assert.notEqual(unsampled.key,a1.key)
assert.strictEqual(api.resolve(0,{...basic,sampler:0}),a1)
assert.strictEqual(a1,sample())
g.texParameteri(T,10242,33071)
assert.notEqual(a1.key,sample().key)
assert.equal(sample().sampler.addressModeU,'clamp-to-edge')
const stable=sample().key
g.texSubImage2D(T,0,0,0,rgba,byte,{naturalWidth:1536,naturalHeight:1024})
assert.equal(rgb.at(-1).src.flipY,true)
assert.deepEqual(log.slice(-2),['flush','external'])
assert.equal(stable,sample().key)
const v1=api.get(a).version
g.texStorage2D(T,1,32856,1,1)
assert(v1!==api.get(a).version)
assert(a1.view.texture.dead)

const hdr=bind(T,5)
g.texStorage2D(T,1,34842,1024,513)
const red=new Uint16Array(1024*513*4)
red[0]=0x3c00;red[1024*512*4]=0x3800
g.texSubImage2D(T,0,0,0,1024,513,rgba,5131,red)
assert.deepEqual(rgb.at(-2).size,[1024,512,1])
assert.deepEqual(rgb.at(-2).first.slice(0,2),[0,56])
assert.deepEqual(rgb.at(-1).dst.origin,[0,512,0])
assert.deepEqual(rgb.at(-1).first.slice(0,2),[0,60])
const b=bind(T,1)
g.texStorage2D(T,1,32854,2,2)
g.pixelStorei(3317,1)
g.texSubImage2D(T,0,0,0,2,2,rgba,32819,new Uint16Array([0xf00f,0x0ff0,0x1234,0xabcd]))
assert.deepEqual(rgb.at(-1).first,[17,34,51,68,170,187,204,221,255,0,0,255,0,255,255,0])
g.pixelStorei(37440,false)
g.texSubImage2D(T,0,0,0,1,1,rgba,32819,new Uint16Array([0x0001,0x24ab]),1)
assert.deepEqual(rgb.at(-1).first,[34,68,170,187])
const c=bind(T,2)
g.texStorage2D(T,1,33321,3,2)
g.pixelStorei(3317,4)
g.pixelStorei(3316,1)
g.pixelStorei(3314,4)
g.texSubImage2D(T,0,0,0,3,2,6403,byte,new Uint8Array([4,5,6,7,8,9,10,11]))
assert.deepEqual(rgb.at(-1).layout,{bytesPerRow:4,rowsPerImage:2})
assert.deepEqual(rgb.at(-1).first,[5,6,7,8,9,10,11])
g.pixelStorei(3316,0)
g.pixelStorei(3314,0)
g.pixelStorei(3317,1)
const d=bind(D,2)
g.texStorage3D(D,8.90,32856,240,96,96)
g.generateMipmap(D)
assert.equal(api.get(d).layers,96)
assert.equal(sample(D,2).view.dimension,'3d')
assert.equal(sample(T,2).view.texture,api.get(c).texture)
assert.deepEqual(dispatch[0],[15,6,48])
assert.deepEqual(dispatch.at(-1),[1,1,1])
const array=bind(A)
g.texStorage3D(A,8,32856,128,128,65)
api.generate(array)
assert.deepEqual(dispatch.at(-1),[1,1,65])
assert.equal(sample(A).view.dimension,'2d-array')

// Uploaded road masks use the same linear RGBA8 path as live targets.
// sRGB photos above still require their render attachment conversion.
const mask=bind()
g.texStorage2D(T,8,32856,192,192)
g.texSubImage2D(T,0,0,0,192,192,rgba,byte,new Uint8Array(192*192*4))
const levels=dispatch.length,draws=count('draw')
g.generateMipmap(T)
assert.equal(count('draw'),draws)
assert.equal(dispatch.length-levels,7)
assert.deepEqual(dispatch[levels],[12,12,1])
assert.deepEqual(dispatch.at(-1),[1,1,1])
assert.equal(sample().view.texture,api.get(mask).texture)

// Large RGBA4 pages travel as two bytes per pixel. Reuse one staging
// texture, preserve byte offsets, and leave partial updates on the CPU.
const atlas=bind()
const words=new Uint16Array(512*512+1)
words[1]=0xf00f
words[2]=0xabc1
g.texStorage2D(T,10,32854,512,512)
g.texSubImage2D(T,0,0,0,512,512,rgba,32819,words,1)
const staged=rgb.at(-1)
assert.equal(staged.dst.texture.format,'r16uint')
assert.equal(staged.layout.bytesPerRow,1024)
assert.deepEqual(staged.first.slice(0,4),[15,240,193,171])
assert.deepEqual(dispatch.at(-1),[64,64,1])
assert.equal(sample().view.texture,api.get(atlas).texture)
g.texSubImage2D(T,0,0,0,512,512,rgba,32819,words)
assert.equal(rgb.at(-1).dst.texture,staged.dst.texture)
g.texSubImage2D(T,0,4,7,1,1,rgba,32819,words,1)
assert.equal(rgb.at(-1).dst.texture,api.get(atlas).texture)
assert.deepEqual(rgb.at(-1).first,[255,0,0,255])

const depth=bind()
g.texStorage2D(T,1,33190,256,256)
g.texParameteri(T,34893,515)
const comparison=api.resolve(0,shadow)
assert.strictEqual(api.get(depth).depth,true)
assert.equal(comparison.view.aspect,'depth-only')
assert.equal(comparison.sampler.compare,'less-equal')
assert.equal(comparison.view.texture,api.get(depth).texture)
const direct=api.resolve(0,{...basic,depth:true})
assert.notStrictEqual(direct.sampler,comparison.sampler)
assert.equal(direct.view,comparison.view)
assert.deepEqual([direct.sampler.magFilter,direct.sampler.minFilter,direct.sampler.mipmapFilter],['nearest','nearest','nearest'])
assert.equal(direct.sampler.maxAnisotropy,1)
api.mark(depth)
const prev=count('draw'),copy=api.resolve(0,basic)
assert.equal(copy.view.texture.format,'r32float')
assert.equal(count('draw'),prev+1)
assert.strictEqual(copy,api.resolve(0,basic))
assert.equal(count('draw'),prev+1)
api.mark(depth)
assert.strictEqual(copy,api.resolve(0,basic))
assert.equal(count('draw'),prev+2)
g.deleteTexture(depth)
assert(copy.view.texture.dead)
assert(comparison.view.texture.dead)
assert(!api.get(depth))
assert.equal(api.resolve(0,shadow).sampler.compare,'always')

const cube=bind(C,3)
g.texParameteri(C,10241,9987)
for(let j=0;j<6;j++)for(let i=0;i<=5;i++)g.texImage2D(X+j,i,34842,256>>i,256>>i,0,rgba,5131,null)
g.texParameteri(C,33085,5)
assert.equal(api.get(cube).layers,6)
assert.equal(sample(C,3).view.dimension,'cube')
assert.equal(sample(C,3).view.mipLevelCount,6)
// Blank cubemap allocation should not spend 48 render passes clearing
// levels before the first draw. The very first real write must reach them.
const blank=count('draw'),calls=dispatch.length
g.generateMipmap(C)
assert.equal(count('draw'),blank)
assert.equal(dispatch.length,calls)
api.mark(cube)
g.generateMipmap(C)
assert.equal(count('draw'),blank)
assert.equal(dispatch.length,calls+8)
assert.deepEqual(dispatch[calls],[16,16,6])
assert.deepEqual(dispatch.at(-1),[1,1,6])
// A late request for mips on uploaded data still needs to generate them.
const late=bind()
g.texParameteri(T,10241,9729)
g.texImage2D(T,0,32856,4,4,0,rgba,byte,new Uint8Array(64).fill(127))
assert.equal(api.get(late).mipLevelCount,1)
g.generateMipmap(T)
assert.equal(api.get(late).mipLevelCount,3)
assert.equal(dispatch.length,calls+10)
assert.deepEqual(dispatch.at(-1),[1,1,1])
// A 979x468 display gives a 489x234 lens. Each mip needs enough
// workgroups to reach the right and bottom edges.
const lens=bind()
g.texParameteri(T,10241,9987)
g.texImage2D(T,0,34842,489,234,0,rgba,5131,null)
api.mark(lens)
g.generateMipmap(T)
assert.deepEqual(dispatch.slice(-8),[
  [31,15,1],[16,8,1],[8,4,1],[4,2,1],[2,1,1],[1,1,1],[1,1,1],[1,1,1]
])
const cubeDepth=bind(C,4)
g.texStorage2D(C,1,33190,256,256)
api.mark(cubeDepth)
const before=count('draw')
assert.equal(sample(C,4).view.texture.format,'r32float')
assert.equal(count('draw'),before+6)
// The same unit can keep one texture of each target type. Unbinding
// one type, or destroying an alias, must not clear its neighbours.
const types=[T,C,D,A],unit=19
const items=types.map(t=>{
  const h=bind(t,unit)
  if(t===D||t===A)g.texStorage3D(t,1,32856,4,4,3)
  else g.texStorage2D(t,1,32856,4,4)
  return h
})
g.texSubImage2D(X+4,0,0,0,1,1,rgba,byte,new Uint8Array(4))
assert.equal(rgb.at(-1).dst.texture,api.get(items[1]).texture)
assert.equal(rgb.at(-1).dst.origin[2],4)
const slots=types.map(t=>sample(t,unit))
g.activeTexture(33984+2)
g.bindTexture(C,items[1])
assert.equal(sample(C,2),slots[1])
g.deleteTexture(items[1])
assert.notEqual(sample(C,unit),slots[1])
assert.equal(sample(C,unit),sample(C,2))
for(const i of [0,2,3])assert.equal(sample(types[i],unit),slots[i])
api.dispose()
assert(created.every(q=>q.dead))
// A live camera owns one encoder. A repeated 64x32 meter needs just
// seven views and six bind groups over the target's entire lifetime.
let pending,appends=0,flushes=0
function submit(){
  if(!pending)return
  flushes++
  queue.submit([pending.finish()])
  pending=null
  camera.submitted()
}
const camera=textures({},device,submit,m=>assert.fail(m),()=>{
  appends++
  return pending??=device.createCommandEncoder()
})
const q=camera.hooks,film={}
q.bindTexture(T,film)
q.texStorage2D(T,7,34842,64,32)
const v0=views,g0=groups,s0=count('submit'),d0=count('draw')
for(let i=0;i<24;i++){
  camera.mark(film)
  q.generateMipmap(T)
  submit()
}
assert.deepEqual([views-v0,groups-g0,appends,count('submit')-s0,count('draw')-d0],[7,6,24,24,144])
// A pending update must reach the queue before the next CPU upload.
camera.mark(film)
q.generateMipmap(T)
const pixel=new Uint16Array(4)
q.texSubImage2D(T,0,0,0,1,1,rgba,5131,pixel)
assert.deepEqual(log.slice(-2),['submit','write'])
// An old read must not drain unrelated work in a later frame.
camera.mark(film)
q.generateMipmap(T)
submit()
pending=device.createCommandEncoder()
const prior=flushes
q.texSubImage2D(T,0,1,1,1,1,rgba,5131,pixel)
assert.equal(flushes,prior)
submit()
const viewsBeforeResize=views,groupsBeforeResize=groups
q.texStorage2D(T,3,34842,4,4)
for(let i=0;i<77;i++){
  camera.mark(film)
  q.generateMipmap(T)
}
assert.deepEqual([views-viewsBeforeResize,groups-groupsBeforeResize],[3,2])
assert.ok(flushes>prior+1,'An offline sequence should bound pending render passes')
q.deleteTexture(film)
assert.deepEqual(log.slice(-2),['submit','delete'])
camera.dispose()
assert(created.every(q=>q.dead))
console.log('Texture upload, sampler, mip, depth, ordering and lifetime checks passed')
