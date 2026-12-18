// Exercise the GPU readback protocol without a graphics adapter or browser.
import assert from 'node:assert/strict'
import {readPixels} from '../src/webgpu/read-pixels.js'

globalThis.GPUBufferUsage??={COPY_DST:8,MAP_READ:1}
globalThis.GPUMapMode??={READ:1}
let work,submitted=0,destroyed=0,failMap=false
const device={
  limits:{maxBufferSize:1<<20},
  createBuffer({size,usage}){
    assert.equal(usage,GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ)
    const bytes=new Uint8Array(size).fill(239)
    return {
      bytes,
      async mapAsync(mode){assert.equal(mode,GPUMapMode.READ);if(failMap)throw Error('Map failed')},
      getMappedRange(){return bytes.buffer},
      destroy(){destroyed++;bytes.fill(0)}
    }
  },
  createCommandEncoder(){
    let command
    return {
      copyTextureToBuffer({texture,origin:[x,y,layer],mipLevel},{buffer,bytesPerRow:stride},[w,h,d]){
        assert.equal(d,1)
        assert.equal(stride%256,0)
        command=()=>{
          const data=texture[mipLevel][layer],row=w*texture.pixelBytes
          assert.ok(row<=stride)
          for(let j=0;j<h;j++){
            const offset=((y+j)*(texture.width>>mipLevel)+x)*texture.pixelBytes
            buffer.bytes.set(data.subarray(offset,offset+row),j*stride)
          }
        }
      },
      finish:()=>command
    }
  },
  queue:{submit(list){for(const run of list)run()}}
}
const pixels=new Uint8Array(77*5*4)
const hdr=new Uint16Array([1,0x8000,0x7bff,0x3c00,0x3480,0x4040,0x4000,0xb400])
const offscreen={}
const maps=new Map([
  [null,{format:'bgra8unorm',width:77,height:5,layers:1,mipLevelCount:1,
    texture:{width:77,pixelBytes:4,0:[pixels]}}],
  [offscreen,{format:'rgba16float',width:4,height:2,layers:3,mipLevelCount:2,
    texture:{width:4,pixelBytes:8,1:[null,null,new Uint8Array(hdr.buffer)]}}]
])
const read=(...args)=>readPixels(device,maps,()=>{submitted++;work?.();work=null},...args)

// Complete each prior draw before its snapshot. The application can reuse
// the screen and enqueue another draw before either read has mapped.
work=()=>{for(let y=0;y<5;y++)for(let x=0;x<77;x++)pixels.set([17,y,x,255],(y*77+x)*4)}
const image=new Uint8Array(69*3*4+2).fill(23)
const first=read(null,8,2,69,3,image.subarray(1,image.length-1))
work=()=>pixels.fill(91)
const second=read(null,76,4,1,1,new Uint8Array(4))
assert.deepEqual(Array.from(await second),[91,91,91,91])
const crop=await first
assert.equal(crop.buffer,image.buffer)
assert.equal(image[0],23)
assert.equal(image.at(-1),23)
for(let i=0;i<69*3;i++)
  assert.deepEqual(Array.from(crop.subarray(i*4,i*4+4)),[8+i%69,2+Math.floor(i/69),17,255])
assert.deepEqual(await read(offscreen,0,0,2,1,new Uint16Array(8),2,1),hdr)
await assert.rejects(read(offscreen,0,0,2,1,new Uint8Array(8),2,1),RangeError)
await assert.rejects(read(offscreen,0,0,2,1,new Uint16Array(8),3,1),RangeError)
await assert.rejects(read(null,76,0,2,1,new Uint8Array(8)),RangeError)
await assert.rejects(read(null,0,0,2,1,new Uint8Array(7)),RangeError)
await assert.rejects(read({},0,0,1,1,new Uint8Array(4)),/Unallocated/)
assert.equal(submitted,3)
failMap=true
await assert.rejects(read(null,0,0,1,1,new Uint8Array(4)),/Map failed/)
assert.equal(destroyed,4)
console.log('WebGPU crops, screen snapshots, binary16 layers and failed maps passed')
