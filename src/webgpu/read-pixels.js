// Every offscreen target keeps row zero at the bottom of the camera frame.
// The JPEG compositor and EXR strip assembler already perform the one flip
// into top-down file order. Transport binary16 samples as bits, preserving
// even radiances outside the display gamut.
const layout={
  r8unorm:[1,1],rg8unorm:[2,1],rgba8unorm:[4,1],'rgba8unorm-srgb':[4,1],
  bgra8unorm:[4,1],'bgra8unorm-srgb':[4,1],
  r16float:[1,2],rg16float:[2,2],rgba16float:[4,2],
  r32float:[1,4],rg32float:[2,4],rgba32float:[4,4]
}

export async function readPixels(device,maps,submit,handle,x,y,w,h,buffer,layer=0,mip=0){
  const source=maps.get(handle)
  if(!source?.texture)throw Error('Unallocated WebGPU read target')
  const {texture,format}=source
  if(!Object.hasOwn(layout,format))throw Error('Unsupported WebGPU read format '+format)
  const [channels,bytes]=layout[format]
  if(![x,y,w,h,layer,mip].every(n=>Number.isSafeInteger(n)&&n>=0)||
      mip>=source.mipLevelCount||layer>=(source.dimension==='3d'?Math.max(1,source.layers>>mip):source.layers)||
      x+w>Math.max(1,source.width>>mip)||y+h>Math.max(1,source.height>>mip))
    throw RangeError('WebGPU pixel rectangle outside texture')
  const row=w*channels*bytes
  if(!ArrayBuffer.isView(buffer)||buffer.BYTES_PER_ELEMENT!==bytes||buffer.byteLength<row*h)
    throw RangeError('Incompatible WebGPU read buffer for '+format)
  if(!w||!h)return buffer
  // GPU buffer copies require a 256-byte row stride. Keep one snapshot
  // of the entire rectangle, even if the next frame reuses this target.
  const pitch=Math.ceil(row/256)*256,size=pitch*h
  if(size>device.limits.maxBufferSize)throw RangeError('WebGPU pixel rectangle exceeds the staging buffer limit')
  submit()
  const staging=device.createBuffer({label:'Auckland image sample',size,
    usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
  try{
    const copy=device.createCommandEncoder({label:'Auckland image readback'})
    copy.copyTextureToBuffer({texture,mipLevel:mip,origin:[x,y,layer]},
      {buffer:staging,bytesPerRow:pitch},[w,h,1])
    device.queue.submit([copy.finish()])
    await staging.mapAsync(GPUMapMode.READ)
    const src=new Uint8Array(staging.getMappedRange())
    const dst=new Uint8Array(buffer.buffer,buffer.byteOffset,row*h)
    if(pitch===row)dst.set(src)
    else for(let j=0;j<h;j++)dst.set(src.subarray(j*pitch,j*pitch+row),j*row)
    if(format.startsWith('bgra')){
      for(let k=0;k<dst.length;k+=4){
        const blue=dst[k]
        dst[k]=dst[k+2]
        dst[k+2]=blue
      }
    }
    return buffer
  }finally{
    // destroy() also unmaps the buffer. Errors or cancellation must not
    // leave a multi-megabyte photo allocation live.
    staging.destroy()
  }
}
