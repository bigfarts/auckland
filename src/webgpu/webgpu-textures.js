// Keep the WebGPU textures in camera row order. Mipmaps and render
// targets never introduce another vertical flip.
const T2=0x0de1,T3=0x806f,TA=0x8c1a,TC=0x8513,POS_X=0x8515
const MIN=0x2801,MAG=0x2800,WRAP_S=0x2802,WRAP_T=0x2803,WRAP_R=0x8072
const BASE=0x813c,MAX=0x813d,MIN_LOD=0x813a,MAX_LOD=0x813b,ANISO=0x84fe,COMPARE=0x884d
const NEAREST=0x2600,LINEAR=0x2601,NMN=0x2700,LMN=0x2701,NML=0x2702,LML=0x2703
const BYTE=0x1401,FLOAT=0x1406,HALF=0x140b,UINT=0x1405,USHORT=0x1403
const RGBA=0x1908,RGB=0x1907,RED=0x1903,RG=0x8227,DEPTH=0x1902
const PACK4444=0x8033,PACK5551=0x8034,PACK565=0x8363
const ALIGN=0x0cf5,ROW=0x0cf2,HEIGHT=0x806e,SKIP_X=0x0cf4,SKIP_Y=0x0cf3,SKIP_Z=0x806d
const FLIP=0x9240,PREMULTIPLY=0x9241
const comparison=['never','less','equal','less-equal','greater','not-equal','greater-equal','always']
const cubeFace=t=>t>=POS_X&&t<POS_X+6
// Each unit may bind all four target types at once. Use contiguous
// slots instead of sparse properties indexed by the interface enums.
const slot=t=>t===T2?0:t===TC?1:t===TA?2:3
const dimension=t=>t===T3?'3d':t===TC?'cube':t===TA?'2d-array':'2d'
const wrap=n=>n===0x812f?'clamp-to-edge':n===0x8370?'mirror-repeat':'repeat'
const levels=(w,h,d=1)=>1+Math.floor(Math.log2(Math.max(w,h,d)))
const shrink=(n,l)=>Math.max(1,n>>l)
const compressed=new Map([
  [0x83f0,['bc1-rgba-unorm',8]],[0x83f1,['bc1-rgba-unorm',8]],
  [0x83f2,['bc2-rgba-unorm',16]],[0x83f3,['bc3-rgba-unorm',16]],
  [0x8c4c,['bc1-rgba-unorm-srgb',8]],[0x8c4d,['bc1-rgba-unorm-srgb',8]],
  [0x8c4e,['bc2-rgba-unorm-srgb',16]],[0x8c4f,['bc3-rgba-unorm-srgb',16]],
  [0x9274,['etc2-rgb8unorm',8]],[0x9275,['etc2-rgb8unorm-srgb',8]],
  [0x9278,['etc2-rgba8unorm',16]],[0x9279,['etc2-rgba8unorm-srgb',16]],
  [0x93b0,['astc-4x4-unorm',16]],[0x93d0,['astc-4x4-unorm-srgb',16]]
])

function gpuFormat(internal,type){
  switch(internal){
    case RED:case RG:case RGB:case RGBA:
      return (internal===RED?'r':internal===RG?'rg':'rgba')+(type===FLOAT?'32float':type===HALF?'16float':'8unorm')
    case 0x8229:return 'r8unorm'
    case 0x822b:return 'rg8unorm'
    case 0x8051:case 0x8056:case 0x8057:case 0x8058:case 0x8d62:return 'rgba8unorm'
    case 0x8c41:case 0x8c43:return 'rgba8unorm-srgb'
    case 0x822d:return 'r16float'
    case 0x822f:return 'rg16float'
    case 0x881b:case 0x881a:return 'rgba16float'
    case 0x822e:return 'r32float'
    case 0x8230:return 'rg32float'
    case 0x8815:case 0x8814:return 'rgba32float'
    case 0x8232:return 'r8uint'
    case 0x8234:return 'r16uint'
    case 0x8236:return 'r32uint'
    case 0x8d7c:return 'rgba8uint'
    case DEPTH:case 0x81a6:return 'depth24plus'
    case 0x81a5:return 'depth16unorm'
    case 0x8cac:return 'depth32float'
    case 0x84f9:case 0x88f0:return 'depth24plus-stencil8'
    default:return compressed.get(internal)?.[0]
  }
}

const fullscreen=`
struct V { @builtin(position) pos:vec4f, @location(0) uv:vec2f }
@vertex fn vs(@builtin(vertex_index) i:u32)->V {
  let uv=vec2f(f32((i<<1u)&2u),f32(i&2u));
  return V(vec4f(uv*vec2f(2.0,-2.0)+vec2f(-1.0,1.0),0.0,1.0),uv);
}
`
const downsample=fullscreen+`
@group(0) @binding(0) var src:texture_2d<f32>;
@group(0) @binding(1) var linearSampler:sampler;
@fragment fn fs(v:V)->@location(0) vec4f {
  return textureSampleLevel(src,linearSampler,v.uv,0.0);
}
`
const depthRead=fullscreen+`
@group(0) @binding(0) var src:texture_depth_2d;
@fragment fn fs(v:V)->@location(0) f32 {
  return textureLoad(src,vec2i(v.pos.xy),0);
}
`

// Array layers are independent images. A true volume also downsamples z.
// Use one dispatch per mip rather than a render pass per slice.
function layeredMip(array,format){
  const dim=array?'2d_array':'3d'
  const extent=array?'vec3u(textureDimensions(dst),textureNumLayers(dst))':'textureDimensions(dst)'
  const coord=array?'uv.xy,i32(id.z)':'uv'
  return `
    @group(0) @binding(0) var src:texture_${dim}<f32>;
    @group(0) @binding(1) var linearSampler:sampler;
    @group(0) @binding(2) var dst:texture_storage_${dim}<${format},write>;
    @compute @workgroup_size(8,8,1)
    fn cs(@builtin(global_invocation_id) id:vec3u){
      let size=${extent};
      if(any(id>=size)){return;}
      let uv=(vec3f(id)+vec3f(0.5))/vec3f(size);
      let value=textureSampleLevel(src,linearSampler,${coord},0.0);
      textureStore(dst,${array?'vec2i(id.xy),i32(id.z)':'vec3i(id)'},value);
    }`
}

// The citywide street overlay arrives as normalized RGBA4 words.
// Convert once before mip generation. Transferring the original packed
// page halves the upload and keeps the expansion off the walking thread.
const unpackPage=`
@group(0) @binding(0) var rows:texture_2d<u32>;
@group(0) @binding(1) var page:texture_storage_2d<rgba8unorm,write>;
@compute @workgroup_size(8,8)
fn cs(@builtin(global_invocation_id) id:vec3u){
  if(any(id.xy>=textureDimensions(page))){return;}
  let p=vec2i(id.xy);
  let word=textureLoad(rows,p,0).r;
  let rgba=(vec4u(word)>>vec4u(12u,8u,4u,0u)) & vec4u(15u);
  textureStore(page,p,vec4f(rgba)/15.);
}
`

export function blits(device){
  const programs=new Map()
  let sampler
  function program(kind,format){
    const key=kind+format
    if(programs.has(key))return programs.get(key)
    const compute=kind==='array'||kind==='volume'||kind==='page'
    const code=kind==='page'?unpackPage:compute?layeredMip(kind==='array',format):kind==='depth'?depthRead:downsample
    const label='Auckland '+kind+' '+format
    const module=device.createShaderModule({label,code})
    const pipeline=compute?
      device.createComputePipeline({label,layout:'auto',compute:{module,entryPoint:'cs'}}):
      device.createRenderPipeline({label,layout:'auto',vertex:{module,entryPoint:'vs'},
        fragment:{module,entryPoint:'fs',targets:[{format}]}})
    programs.set(key,pipeline)
    return pipeline
  }
  function bindings(layout,resources){
    return device.createBindGroup({layout,
      entries:resources.map((resource,binding)=>({resource,binding}))})
  }
  function face(texture,layer,mip,depth=false){
    return texture.createView({dimension:'2d',baseArrayLayer:layer,arrayLayerCount:1,
      baseMipLevel:mip,mipLevelCount:1,aspect:depth?'depth-only':'all'})
  }
  // A repeated camera, lens or water target keeps the same subresources
  // until resized. Reuse their descriptors, views and bind groups. A
  // one-shot uploaded photograph need not retain an entire mip pyramid
  // of bindings after its initial conversion.
  function plan(r,destination){
    const depth=!!destination,to=destination||r,vol=r.dimension==='3d'
    const kind=depth?'depth':r.compute?(vol?'volume':'array'):'mipmap'
    const pipeline=program(kind,to.format)
    const layout=pipeline.getBindGroupLayout(0)
    const steps=[]
    if(!sampler)sampler=device.createSampler({magFilter:'linear',minFilter:'linear'})
    const compute=r.compute&&!depth
    if(compute){
      const view=mip=>r.texture.createView({dimension:vol?'3d':'2d-array',baseMipLevel:mip,mipLevelCount:1})
      let prev=view(0)
      for(let i=1;i<r.mipLevelCount;i++){
        const next=view(i)
        steps.push({group:bindings(layout,[prev,sampler,next]),
          w:Math.ceil(shrink(r.width,i)/8),h:Math.ceil(shrink(r.height,i)/8),
          d:vol?shrink(r.layers,i):r.layers})
        prev=next
      }
    }else{
      for(let layer=0;layer<r.layers;layer++){
        let src=depth?null:face(r.texture,layer,0)
        for(let i=depth?0:1;i<to.mipLevelCount;i++){
          if(depth)src=face(r.texture,layer,i,true)
          const dst=face(to.texture,layer,i)
          steps.push({group:bindings(layout,depth?[src]:[src,sampler]),
            pass:{colorAttachments:[{view:dst,loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]}]}})
          src=dst
        }
      }
    }
    return {pipeline,compute,steps,kind}
  }
  function run(r,destination,shared){
    const task=r.mipPlan||plan(r,destination)
    if(r.rendered||r.generated)r.mipPlan=task
    r.generated=true
    const encoder=shared||device.createCommandEncoder({label:'Auckland '+task.kind})
    if(task.compute){
      const pass=encoder.beginComputePass()
      pass.setPipeline(task.pipeline)
      for(const step of task.steps){
        pass.setBindGroup(0,step.group)
        pass.dispatchWorkgroups(step.w,step.h,step.d)
      }
      pass.end()
    }else{
      for(const step of task.steps){
        const pass=encoder.beginRenderPass(step.pass)
        pass.setPipeline(task.pipeline)
        pass.setBindGroup(0,step.group)
        pass.draw(3)
        pass.end()
      }
    }
    if(!shared)device.queue.submit([encoder.finish()])
  }
  let page,source
  function unpack(r,data,row,usage){
    const {width,height}=r
    if(!page||page.width<width||page.height<height){
      page?.destroy()
      page=device.createTexture({label:'Auckland packed streets',size:[width,height,1],
        format:'r16uint',dimension:'2d',mipLevelCount:1,usage:usage.COPY_DST|usage.TEXTURE_BINDING})
      source=page.createView({dimension:'2d',baseMipLevel:0,mipLevelCount:1})
    }
    // The command is submitted before the next page can reuse the source.
    device.queue.writeTexture({texture:page},data,{bytesPerRow:row},[width,height,1])
    const p=program('page',r.format)
    const dst=r.texture.createView({dimension:'2d',baseMipLevel:0,mipLevelCount:1})
    const encoder=device.createCommandEncoder({label:'Auckland street overlay'})
    const pass=encoder.beginComputePass()
    pass.setPipeline(p)
    pass.setBindGroup(0,bindings(p.getBindGroupLayout(0),[source,dst]))
    pass.dispatchWorkgroups(Math.ceil(width/8),Math.ceil(height/8),1)
    pass.end()
    device.queue.submit([encoder.finish()])
  }
  function clear(){
    page?.destroy()
    page=source=null
    programs.clear()
  }
  return {run,unpack,clear}
}

// The scene driver marks writes (including clears) to each attachment.
// append() ends the current pass and returns the frame's command encoder.
export function textures(gl,device,flush,fail,append){
  const records=new Map(),defaults=new Map(),units=[],pixel={[ALIGN]:4}
  const samplers=new Map(),ops=blits(device),queue=device.queue
  const usage=globalThis.GPUTextureUsage||{COPY_SRC:1,COPY_DST:2,TEXTURE_BINDING:4,STORAGE_BINDING:8,RENDER_ATTACHMENT:16}
  const floatFilter=device.features?.has('float32-filterable')
  let active=0,serial=0,packed,epoch=1,mipPasses=0
  function record(t){
    return {target:t,dimension:t===T3?'3d':'2d',viewDimension:dimension(t),
      params:{[MIN]:NML,[MAG]:LINEAR,[ALIGN]:4},bindings:[],busy:0,revision:0}
  }
  function bound(t){return units[active+slot(cubeFace(t)?TC:t)]}
  // A queued CPU upload must follow earlier reads in this command buffer.
  // Previous submissions are already ordered. An epoch avoids visiting
  // every texture just to clear a pending bit on each submit.
  function submitted(){if(append)epoch++;mipPasses=0}
  function idle(r){
    if(r.busy===epoch)flush()
    r.busy=0
  }
  function blit(r,destination){
    // During a draw, first-time assets can be initialized independently
    // without interrupting the active render pass. Repeated attachments
    // stay in the frame encoder after their preceding writes.
    if(append&&(r.rendered||r.generated||r.busy===epoch)){
      // Offline captures and calibration can render hundreds of frames
      // without presenting. Bound the number of auxiliary passes kept
      // alive in a single command buffer.
      const passes=(r.compute?1:r.layers)*(r.mipLevelCount-(destination?0:1))
      if(mipPasses+passes>96)flush()
      ops.run(r,destination,append())
      mipPasses+=passes
      r.busy=epoch
    }else{
      idle(r)
      ops.run(r,destination)
    }
  }
  function clear(r){
    r.texture?.destroy()
    r.mirror?.texture.destroy()
    r.texture=r.mirror=r.view=r.mipPlan=null
    r.rendered=r.generated=false
    r.bindings.length=0
  }
  function allocate(r,format,width,height,layers,count,internal,keep=false){
    const cube=r.target===TC,volume=r.target===T3
    if(cube)layers=6
    width=Math.trunc(width);height=Math.trunc(height);layers=Math.trunc(layers)
    if(!format||width<1||height<1||layers<1||count<1){
      fail('Invalid texture '+[internal,width,height,layers,count].join('/'))
      return
    }
    const mipLevelCount=Math.min(Math.floor(count),levels(width,height,volume?layers:1))
    const depth=format.startsWith('depth')
    const block=compressed.get(internal)?.[1]
    // Reduce ground masks and street-atlas pages with the same kernel
    // as live cameras. Keep the render path for sRGB conversion.
    const layered=volume||r.target===TA||!r.immutable
    const compute=mipLevelCount>1&&(format==='rgba8unorm'||
      (layered&&(format==='rgba16float'||format==='rgba32float')))
    let flags=usage.COPY_SRC|usage.COPY_DST|usage.TEXTURE_BINDING
    if(!volume&&!block)flags|=usage.RENDER_ATTACHMENT
    if(compute)flags|=usage.STORAGE_BINDING
    idle(r)
    const texture=device.createTexture({label:'Auckland '+r.viewDimension+' '+format,
      size:[width,height,layers],format,dimension:r.dimension,mipLevelCount,usage:flags})
    if(keep&&r.texture){
      const enc=device.createCommandEncoder()
      for(let i=0;i<r.mipLevelCount;i++){
        enc.copyTextureToTexture({texture:r.texture,mipLevel:i},{texture,mipLevel:i},
          [shrink(width,i),shrink(height,i),volume?shrink(layers,i):layers])
      }
      queue.submit([enc.finish()])
    }
    clear(r)
    Object.assign(r,{texture,format,width,height,layers,mipLevelCount,internal,block,depth,compute,
      version:++serial,revision:keep?r.revision:1,dirty:true})
    return r
  }

  function storage(t,count,internal,w,h,d=1){
    const r=bound(t)
    if(!r)return
    r.immutable=true
    allocate(r,gpuFormat(internal),w,h,d,count,internal)
  }
  function mutable(t,l,internal,w,h,d,type){
    const r=bound(t)
    if(!r)return
    const format=gpuFormat(internal,type)
    const layers=r.target===TC?6:d,volume=r.target===T3
    const same=r.texture&&format===r.format&&shrink(r.width,l)===w&&shrink(r.height,l)===h&&
      (volume?shrink(r.layers,l):r.layers)===layers
    if(same&&l<r.mipLevelCount)return r
    const width=same?r.width:w*(2**l),height=same?r.height:h*(2**l)
    const n=same?r.layers:volume?d*(2**l):layers
    // Render targets are defined with texImage(...,null). Allocate all
    // requested faces and mips together so they remain valid attachments.
    const count=r.params[MIN]>=NMN?levels(width,height,volume?n:1):l+1
    r.immutable=false
    return allocate(r,format,width,height,n,count,internal,same)
  }
  function mark(handle){
    const r=records.get(handle)
    if(r){r.busy=epoch;r.rendered=true;r.revision++;r.dirty=true}
  }
  function generateRecord(r){
    if(!r?.texture||r.depth||r.block)return
    if(!r.immutable&&r.mipLevelCount===1){
      const count=levels(r.width,r.height,r.dimension==='3d'?r.layers:1)
      if(count>1)allocate(r,r.format,r.width,r.height,r.layers,count,r.internal,true)
    }
    // A new render target starts zero-filled at every level. There
    // is nothing to downsample until the first upload, draw or clear.
    if(r.mipLevelCount===1||(!r.immutable&&r.revision===1))return
    if(r.dimension==='3d'&&!r.compute)return fail('Unsupported volume mip format '+r.format)
    blit(r)
  }
  function generate(handle){generateRecord(records.get(handle))}
  function get(handle){
    const r=records.get(handle)
    if(!r?.texture)return
    r.busy=epoch
    return r
  }

  function parameter(t,key,value){
    const r=bound(t)
    if(!r||r.params[key]===value)return
    r.params[key]=value
    if(key===BASE||key===MAX){r.view=null;if(r.mirror)r.mirror.view=null}
    r.bindings.length=0
  }
  // A plain depth sample needs a non-filtering sampler. Shadow maps
  // retain their own comparison/filter settings on the same view.
  function samplerFor(r,shadow,nearest){
    const p=r.params,mag=!nearest&&p[MAG]===LINEAR?'linear':'nearest'
    const f=nearest?NEAREST:p[MIN],min=f===LINEAR||f===LMN||f===LML?'linear':'nearest'
    const mip=f===NML||f===LML?'linear':'nearest'
    const max=f>=NMN?Math.min(32,Math.max(0,p[MAX_LOD]??32)):0
    const low=Math.min(max,Math.max(0,p[MIN_LOD]||0))
    const u=wrap(p[WRAP_S]),v=wrap(p[WRAP_T]),w=wrap(p[WRAP_R])
    const compare=shadow?comparison[(p[COMPARE]??515)-512]:undefined
    const aniso=mag===min&&min===mip&&mip==='linear'?Math.min(16,Math.max(1,Math.floor(p[ANISO]||1))):1
    const key=[u,v,w,mag,min,mip,low,max,compare,aniso].join('/')
    let q=samplers.get(key)
    if(!q){
      const sampler=device.createSampler({addressModeU:u,addressModeV:v,addressModeW:w,
        magFilter:mag,minFilter:min,mipmapFilter:mip,lodMinClamp:low,lodMaxClamp:max,
        maxAnisotropy:aniso,compare})
      samplers.set(key,q={sampler,id:++serial})
    }
    return q
  }
  function fallback(t,depth,integer){
    const format=depth?'depth24plus':integer===1?'rgba8uint':integer===2?'rgba8sint':'rgba8unorm'
    const key=t+format
    let r=defaults.get(key)
    if(!r){
      r=record(t)
      r.params[MIN]=r.params[MAG]=NEAREST
      r.params[COMPARE]=519
      allocate(r,format,1,1,1,1,0)
      defaults.set(key,r)
    }
    return r
  }
  function colourCopy(r){
    if(!r.mirror){
      const mirror=record(r.target)
      allocate(mirror,floatFilter?'r32float':'r16float',r.width,r.height,r.layers,r.mipLevelCount,0)
      r.mirror=mirror
    }
    if(r.dirty){
      blit(r,r.mirror)
      r.dirty=false
    }
    return r.mirror
  }
  function resolve(unit,spec){
    const kind=spec.kind
    const t=kind==='sampler2D'||kind==='sampler2DShadow'?T2:kind.includes('Cube')?TC:kind.includes('Array')?TA:kind.includes('3D')?T3:T2
    const shadow=!!spec.comparison,depth=shadow||!!spec.depth
    let r=units[unit*4+slot(t)]
    if(!r?.texture||(depth&&!r.depth)){
      const integer=kind.startsWith('u')?1:kind.startsWith('i')?2:0
      r=fallback(t,depth,integer)
    }
    const src=r.depth&&!depth?colourCopy(r):r
    r.busy=epoch
    const loadOnly=spec.sampler===null
    const index=(shadow?2:depth?1:0)+(loadOnly?3:0)
    let q=r.bindings[index]
    if(!q){
      if(!src.view){
        const base=Math.min(src.mipLevelCount-1,Math.max(0,r.params[BASE]||0))
        const last=Math.max(base,Math.min(src.mipLevelCount-1,r.params[MAX]??Infinity))
        src.view=src.texture.createView({dimension:src.viewDimension,baseMipLevel:base,
          mipLevelCount:last-base+1,aspect:src.depth?'depth-only':'all'})
        src.viewId=++serial
      }
      const s=loadOnly?null:samplerFor(r,shadow,depth&&!shadow)
      q=r.bindings[index]={view:src.view,sampler:s?.sampler??null,key:src.viewId+'.'+(s?.id??0)}
    }
    return q
  }

  function upload(r,level,x,y,z,width,height,layers,format,type,source,srcOffset=0){
    if(!r?.texture||source==null||!width||!height||!layers)return
    if(typeof source==='number')return fail('Pixel unpack buffers are not mirrored')
    idle(r)
    r.dirty=true
    r.revision++
    const origin=[x,y,z],size=[width,height,layers]
    const dest={texture:r.texture,mipLevel:level,origin}
    const layered=r.target===TA||r.target===T3
    const sx=pixel[SKIP_X]||0,sy=pixel[SKIP_Y]||0,sz=layered?pixel[SKIP_Z]||0:0
    const flip=!!pixel[FLIP],alpha=!!pixel[PREMULTIPLY]
    if(!ArrayBuffer.isView(source)){
      // An ImageBitmap already has its creation-time orientation. This
      // matters for the low-memory path that preflips the photo atlas.
      const bitmap=source.constructor?.name==='ImageBitmap'
      for(let i=0;i<layers;i++){
        const oy=sy+(i+sz)*(pixel[HEIGHT]||height)
        queue.copyExternalImageToTexture({source,origin:[sx,oy],flipY:!bitmap&&flip},
          {...dest,origin:[x,y,z+i],premultipliedAlpha:!bitmap&&alpha},[width,height])
      }
      return
    }
    const inputOffset=srcOffset*source.BYTES_PER_ELEMENT
    if(r.block){
      // The compressed WebGL source already consists of 4x4 blocks.
      const cols=Math.ceil(width/4),rows=Math.ceil(height/4)
      queue.writeTexture(dest,source,{offset:inputOffset,bytesPerRow:cols*r.block,rowsPerImage:rows},
        [cols*4,rows*4,layers])
      return
    }
    const channels=format===RED||format===0x8d94||format===DEPTH?1:format===RG?2:format===RGB?3:4
    const small=type===PACK4444||type===PACK5551||type===PACK565
    const bytes=type===FLOAT||type===UINT?4:type===HALF||type===USHORT?2:1
    const stride=small?2:channels*bytes
    const align=pixel[ALIGN]||1,row=Math.ceil((pixel[ROW]||width)*stride/align)*align
    const rows=layered?pixel[HEIGHT]||height:height
    const start=inputOffset+sx*stride+(sy+sz*rows)*row
    const span=((layers-1)*rows+height-1)*row+width*stride
    if(start<0||start+span>source.byteLength)return fail('Short GL texture data '+[start,span,source.byteLength])
    if(r.depth)return fail('Direct depth data uploads need a fragment depth pass')
    if(type===FLOAT&&r.format.endsWith('16float'))return fail('Expected binary16 texture data')
    if(!small&&channels!==3&&!flip&&!(alpha&&channels===4)){
      // writeTexture accepts the GL row alignment directly. The 256-byte
      // alignment requirement applies only to encoder buffer copies.
      const bytes=new Uint8Array(source.buffer,source.byteOffset+start,span)
      queue.writeTexture(dest,bytes,{bytesPerRow:row,rowsPerImage:rows},size)
      return
    }
    const bpp=small?4:channels===3?bytes*4:stride
    const count=width*height*layers
    if(type===PACK4444&&r.compute&&r.target===T2&&r.format==='rgba8unorm'&&!flip&&!alpha&&
      !level&&!x&&!y&&width===r.width&&height===r.height&&count>=512*512){
      ops.unpack(r,new Uint8Array(source.buffer,source.byteOffset+start,span),row,usage)
      return
    }
    if(small){
      // The aerial context atlas uses UNSIGNED_SHORT_4_4_4_4. Expand its
      // normalised channels once on upload. WebGPU has no RGBA4 format.
      if(!packed||packed.length<count)packed=new Uint32Array(count)
      const src=new Uint16Array(source.buffer,source.byteOffset+start,Math.floor(span/2))
      let p=0
      for(let layer=0;layer<layers;layer++)for(let j=0;j<height;j++){
        let i=(layer*rows+(flip?height-j-1:j))*row/2
        if(type===PACK4444&&!alpha){
          for(let u=0;u<width;u++){
            const v=src[i++]
            packed[p++]=((v>>>12)|(v&0xf00)|((v&0xf0)<<12)|((v&15)<<24))*17
          }
        }else for(let u=0;u<width;u++){
          const v=src[i++]
          let red,green,blue,a=255
          if(type===PACK4444){
            red=17*(v>>>12);green=17*((v>>>8)&15);blue=17*((v>>>4)&15);a=17*(v&15)
          }else{
            const f=type===PACK5551
            red=Math.round(255*(v>>>11)/31)
            green=Math.round(255*((v>>>(f?6:5))&(f?31:63))/(f?31:63))
            blue=Math.round(255*((v>>>(f?1:0))&31)/31)
            if(f)a=v&1?255:0
          }
          if(alpha){red=Math.round(red*a/255);green=Math.round(green*a/255);blue=Math.round(blue*a/255)}
          packed[p++]=red|(green<<8)|(blue<<16)|(a<<24)
        }
      }
      queue.writeTexture(dest,packed.subarray(0,count),{bytesPerRow:width*4,rowsPerImage:height},size)
      return
    }
    if((channels===3||alpha&&channels===4)&&type!==BYTE)return fail('Unsupported non-byte alpha unpack')
    const src=new Uint8Array(source.buffer,source.byteOffset+start,span)
    // A vertically flipped 4K half-float panorama is 64 MiB. The queue
    // snapshots each write synchronously, so reuse a small strip instead
    // of allocating another image while the GL upload is still live.
    if(flip&&!alpha&&channels!==3&&count*bpp>4194304){
      const line=width*bpp,step=Math.min(height,Math.max(1,Math.floor(4194304/line)))
      const band=new Uint8Array(step*line)
      for(let layer=0;layer<layers;layer++)for(let first=0;first<height;first+=step){
        const n=Math.min(step,height-first)
        for(let j=0;j<n;j++){
          const i=(layer*rows+height-first-j-1)*row
          band.set(src.subarray(i,i+line),j*line)
        }
        queue.writeTexture({...dest,origin:[x,y+first,z+layer]},band.subarray(0,n*line),
          {bytesPerRow:line,rowsPerImage:n},[width,n,1])
      }
      return
    }
    const data=new Uint8Array(count*bpp)
    for(let layer=0,k=0;layer<layers;layer++)for(let j=0;j<height;j++){
      let i=(layer*rows+(flip?height-j-1:j))*row
      if(channels===3||alpha&&channels===4){
        for(let u=0;u<width;u++){
          const a=channels===4?src[i+3]:255
          data[k++]=Math.round(src[i]*a/255)
          data[k++]=Math.round(src[i+1]*a/255)
          data[k++]=Math.round(src[i+2]*a/255)
          data[k++]=a
          i+=channels
        }
      }else{
        data.set(src.subarray(i,i+width*stride),k)
        k+=width*stride
      }
    }
    queue.writeTexture(dest,data,{bytesPerRow:width*bpp,rowsPerImage:height},size)
  }

  function size(source){
    return [source.videoWidth||source.naturalWidth||source.displayWidth||source.width,
      source.videoHeight||source.naturalHeight||source.displayHeight||source.height]
  }
  function deleteTexture(handle){
    const r=records.get(handle)
    if(!r)return
    idle(r)
    for(let i=slot(r.target);i<units.length;i+=4)if(units[i]===r)units[i]=null
    records.delete(handle)
    clear(r)
  }
  const hooks={
    activeTexture(unit){active=(unit-0x84c0)*4},
    bindTexture(t,handle){
      let r=handle==null?null:records.get(handle)
      if(!r&&handle!=null){r=record(t);records.set(handle,r)}
      units[active+slot(t)]=r
    },
    pixelStorei(key,value){pixel[key]=value},
    texParameteri:parameter,texParameterf:parameter,
    texStorage2D:storage,texStorage3D:storage,
    texImage2D(t,l,internal,w,h,border,fmt,type,data,offset){
      if(arguments.length===6){data=border;fmt=w;type=h;[w,h]=size(data)}
      upload(mutable(t,l,internal,w,h,1,type),l,0,0,cubeFace(t)?t-POS_X:0,w,h,1,fmt,type,data,offset)
    },
    texSubImage2D(t,l,x,y,w,h,fmt,type,data,offset){
      if(arguments.length===7){data=fmt;fmt=w;type=h;[w,h]=size(data)}
      upload(bound(t),l,x,y,cubeFace(t)?t-POS_X:0,w,h,1,fmt,type,data,offset)
    },
    texImage3D(t,l,internal,w,h,d,border,fmt,type,data,offset){
      upload(mutable(t,l,internal,w,h,d,type),l,0,0,0,w,h,d,fmt,type,data,offset)
    },
    texSubImage3D(t,l,x,y,z,w,h,d,fmt,type,data,offset){
      upload(bound(t),l,x,y,z,w,h,d,fmt,type,data,offset)
    },
    compressedTexImage2D(t,l,fmt,w,h,border,data,offset){
      upload(mutable(t,l,fmt,w,h,1),l,0,0,cubeFace(t)?t-POS_X:0,w,h,1,fmt,BYTE,data,offset)
    },
    compressedTexSubImage2D(t,l,x,y,w,h,fmt,data,offset){
      upload(bound(t),l,x,y,cubeFace(t)?t-POS_X:0,w,h,1,fmt,BYTE,data,offset)
    },
    compressedTexImage3D(t,l,fmt,w,h,d,border,data,offset){
      upload(mutable(t,l,fmt,w,h,d),l,0,0,0,w,h,d,fmt,BYTE,data,offset)
    },
    compressedTexSubImage3D(t,l,x,y,z,w,h,d,fmt,data,offset){
      upload(bound(t),l,x,y,z,w,h,d,fmt,BYTE,data,offset)
    },
    generateMipmap(t){generateRecord(bound(t))},
    deleteTexture
  }
  function dispose(){
    flush()
    for(const r of records.values())clear(r)
    for(const r of defaults.values())clear(r)
    records.clear()
    defaults.clear()
    units.length=0
    samplers.clear()
    ops.clear()
    packed=null
  }
  return {hooks,get,resolve,mark,generate,submitted,dispose}
}
