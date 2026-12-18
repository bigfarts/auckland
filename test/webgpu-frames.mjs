// These tests drive a deterministic sequence of frames by hand. Keep the
// application's animation loop from advancing simulation time or reusing
// a camera target while a GPU sample maps back to JavaScript.
export function installManualFrames(){
  const schedule=window.requestAnimationFrame.bind(window)
  let busy=false
  window.requestAnimationFrame=callback=>schedule(function tick(time){
    if(busy)schedule(tick)
    else callback(time)
  })
  window.manualFrames=async run=>{
    if(busy)throw Error('A manual sequence is already running')
    busy=true
    try{return await run()}finally{busy=false}
  }
}

// The WebGPU canvas can already have been presented when a test resumes.
// Read the SDR film texture, preserving frames between display refreshes.
// Only image encoders need the flip from the camera's row-zero convention.
export function installScreenCapture(){
  window.screenJPEG=async quality=>{
    const {width,height}=view.renderer.domElement
    if(view.gpu.hdr)throw Error('The JPEG motion checks require SDR')
    const pixels=new Uint8Array(width*height*4)
    await view.gpu.read(null,0,0,width,height,pixels)
    const canvas=document.createElement('canvas')
    canvas.width=width
    canvas.height=height
    const ctx=canvas.getContext('2d',{alpha:false})
    const image=ctx.createImageData(width,height)
    const stride=width*4
    for(let y=0;y<height;y++){
      const i=y*stride
      image.data.set(pixels.subarray(i,i+stride),(height-y-1)*stride)
    }
    ctx.putImageData(image,0,0)
    return canvas.toDataURL('image/jpeg',quality).split(',')[1]
  }
}
