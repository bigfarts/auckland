import {context} from './context.js'
import {readPixels} from './read-pixels.js'
import {frames} from './frames.js'
import {textures} from './webgpu-textures.js'
import {buffers} from './gpu-buffers.js'
import {programs,readLibrary} from './programs.js'
import {fetchAsset} from '../asset-load.js'
import {asset} from '../materials.js'
import {revision} from './revision.js'

// Three owns the scene graph, light lists, per-view sorting and material
// parameters. This adapter encodes its draw stream on the WebGPU device.
const blendFactors={
  0:'zero',1:'one',768:'src',769:'one-minus-src',770:'src-alpha',771:'one-minus-src-alpha',
  772:'dst-alpha',773:'one-minus-dst-alpha',774:'dst',775:'one-minus-dst',776:'src-alpha-saturated',
  32769:'constant',32770:'one-minus-constant',32771:'constant',32772:'one-minus-constant'
}
const operations={32774:'add',32778:'subtract',32779:'reverse-subtract',32775:'min',32776:'max'}
const tests=['never','less','equal','less-equal','greater','not-equal','greater-equal','always']
const primitives=['point-list','line-list',null,'line-strip','triangle-list','triangle-strip']
const stride={5121:1,5123:2,5125:4}
function configure(gl,device,canvas,library,hdr,flags){
  const stats={active:true,modules:0,pipelines:0,frames:0,draws:0,commands:0,missed:0,unknown:[],errors:[]}
  const diagnostic=flags.has('debug')&&flags.has('gpuDebug')
  const record=diagnostic&&flags.has('recordShaders')?new Map():null
  let encoder,current
  function fail(value){
    const msg=String(value?.message||value)
    if(!stats.active)return
    if(stats.errors.length<16&&!stats.errors.includes(msg)){
      stats.errors.push(msg)
      console.warn('Auckland WebGPU',msg.slice(0,1024))
    }
    if(!diagnostic&&stats.active){
      window.dispatchEvent(new CustomEvent('walk-load-failure',{detail:{
        message:'WebGPU stopped rendering. Reload to restart the walk.',retry:false
      }}))
      queueMicrotask(disable)
    }
  }
  function stop(){
    if(current){current.pass.end();current=null}
  }
  function recording(){
    return encoder??=device.createCommandEncoder({label:'Auckland streets'})
  }
  function submit(){
    if(!encoder)return
    stop()
    shaders.upload()
    device.queue.submit([encoder.finish()])
    mesh.submitted()
    maps.submitted()
    stats.commands++
    encoder=null
  }
  const maps=textures(gl,device,submit,fail,()=>{stop();return recording()})
  const mesh=buffers(gl,device,submit,fail)
  const shaders=programs(gl,device,library,maps,fail,stats,record)
  const targets=frames(gl,device,canvas,maps,submit,stop,fail,hdr)
  const enabled=new Set()
  let depth=gl.LESS,writeDepth=true,mask=15,back=gl.BACK,front=gl.CCW
  let slope=0,bias=0
  let blendRGB=gl.FUNC_ADD,blendAlpha=gl.FUNC_ADD,a=gl.ONE,b=gl.ZERO,c=a,d=b
  let cached=''
  function changed(){cached=''}
  const mirror={
    ...mesh.hooks,...maps.hooks,...shaders.hooks,...targets.hooks,
    enable(cap){enabled.add(cap);changed()},
    disable(cap){enabled.delete(cap);changed()},
    depthMask(flag){writeDepth=flag;changed()},
    depthFunc(test){depth=test;changed()},
    frontFace(q){front=q;changed()},
    cullFace(q){back=q;changed()},
    colorMask(r,g,b,a){mask=+r+2*g+4*b+8*a;changed()},
    polygonOffset(f,u){slope=f;bias=Math.round(u);changed()},
    blendEquation(op){blendRGB=blendAlpha=op;changed()},
    blendEquationSeparate(rgb,alpha){blendRGB=rgb;blendAlpha=alpha;changed()},
    blendFunc(x,y){a=c=x;b=d=y;changed()},
    blendFuncSeparate(x,y,z,w){a=x;b=y;c=z;d=w;changed()}
  }
  function key(){
    if(!cached)cached=[enabled.has(gl.DEPTH_TEST)?depth:0,writeDepth?1:0,mask,
      enabled.has(gl.CULL_FACE)?back:0,front,enabled.has(gl.POLYGON_OFFSET_FILL)?slope+','+bias:0,
      enabled.has(gl.BLEND)?[blendRGB,blendAlpha,a,b,c,d].join(','):0].join('/')
    return cached
  }
  function descriptor(mode,geo,frame){
    const topology=primitives[mode]
    if(!topology)throw Error('Primitive '+mode)
    const cullMode=!enabled.has(gl.CULL_FACE)?'none':back===gl.FRONT?'front':'back'
    const primitive={topology,frontFace:front===gl.CCW?'cw':'ccw',cullMode}
    if(topology.endsWith('strip'))primitive.stripIndexFormat=geo.indexFormat
    const result={primitive,vertex:{buffers:geo.buffers},fragment:{targets:[]}}
    if(frame.depth){
      const test=enabled.has(gl.DEPTH_TEST)
      const z=result.depthStencil={format:frame.depth,depthCompare:test?tests[depth-gl.NEVER]:'always',
        depthWriteEnabled:test&&writeDepth}
      if(enabled.has(gl.POLYGON_OFFSET_FILL)&&mode>=gl.TRIANGLES){
        z.depthBias=bias
        z.depthBiasSlopeScale=slope
      }
    }
    if(frame.format){
      const colour={format:frame.format,writeMask:mask}
      if(enabled.has(gl.BLEND)&&mask)colour.blend={
        color:{srcFactor:blendFactors[a],dstFactor:blendFactors[b],operation:operations[blendRGB]},
        alpha:{srcFactor:blendFactors[c],dstFactor:blendFactors[d],operation:operations[blendAlpha]}
      }
      result.fragment.targets.push(colour)
    }
    return result
  }
  function issue(mode,count,instances,type,offset){
    if(!stats.active||!count||!instances)return
    const p=shaders.ready()
    if(!p){stats.missed++;return}
    if(shaders.full())submit()
    const g=mesh.layout(p.handle,p.attributes,count,instances,type)
    if(!g)return
    const read=shaders.reads(p)
    if(!read)return
    const frame=current??=targets.start(recording,0)
    const pass=frame.pass
    if(!targets.extent(frame,enabled.has(gl.SCISSOR_TEST)))return
    const pipelineKey=frame.format+'|'+frame.depth+'|'+mode+'|'+key()+'|'+(g.indexFormat||'')+'|'+g.key
    let pipeline=p.pipelines.get(pipelineKey)
    if(!pipeline)pipeline=shaders.pipeline(p,descriptor(mode,g,frame),pipelineKey)
    pass.setPipeline(pipeline)
    mesh.bind(pass,g,!!type)
    shaders.bind(pass,p,read)
    if(type)pass.drawIndexed(count,instances,offset/stride[type],0,0)
    else pass.draw(count,instances,offset,0)
    stats.draws++
  }
  const draw={
    clear(bits){
      stop()
      current=targets.start(recording,bits)
    },
    drawElements:(mode,n,t,u)=>issue(mode,n,1,t,u),
    drawElementsInstanced:(mode,n,t,u,count)=>issue(mode,n,count,t,u),
    drawArrays:(mode,u,n)=>issue(mode,n,1,0,u),
    drawArraysInstanced:(mode,u,n,count)=>issue(mode,n,count,0,u),
    flush:submit,finish:submit
  }
  // Resource identities are ordinary objects. Neither the scene traversal
  // nor any render pass asks the browser for a WebGL context.
  for(const kind of ['Buffer','Framebuffer','Texture','Renderbuffer','VertexArray','Sampler']){
    gl['create'+kind]=()=>({})
  }
  Object.assign(gl,mirror,draw)
  function disable(){
    if(!stats.active)return
    stats.active=false
    stop()
    encoder=null
    mesh.dispose()
    maps.dispose()
    targets.dispose()
    shaders.dispose()
    device.destroy()
  }
  device.addEventListener('uncapturederror',e=>{
    e.preventDefault()
    fail(e.error)
  })
  device.lost.then(e=>{if(stats.active)fail('Adapter lost '+e.message)})
  function present(){
    if(!stats.active)return
    try{
      stop()
      targets.present(recording())
      submit()
      stats.frames++
    }catch(err){fail(err)}
  }
  const api={context:gl,stats,record,present,disable,get hdr(){return targets.hdr},setHDR:targets.setHDR,limits:device.limits}
  const attachments={get:key=>key?maps.get(key):targets.screen()}
  api.read=(target,x,y,w,h,data,layer=0,mip=0)=>{
    const handle=target?api.renderer.properties.get(target.texture).__webglTexture:null
    if(target&&!handle)return Promise.reject(Error('Render target has no surface'))
    return readPixels(device,attachments,submit,handle,x,y,w,h,data,layer,mip)
  }
  return api
}

export async function backend(canvas,opts,quality){
  const request=async()=>{
    if(!navigator.gpu||!globalThis.isSecureContext)return null
    const adapter=await navigator.gpu.requestAdapter({powerPreference:'high-performance'})
    if(!adapter)return null
    const options=['float32-filterable','float32-blendable','texture-compression-bc','texture-compression-etc2','texture-compression-astc']
    return adapter.requestDevice({label:'Auckland city',requiredFeatures:options.filter(name=>adapter.features.has(name))})
  }
  let device
  try{device=await request()}catch(e){console.warn('WebGPU device unavailable',e)}
  if(!device)throw Object.assign(Error('WebGPU unavailable'),{unavailable:true})
  const libraryURL=asset('webgpu/programs.bin')
  const response=await fetchAsset(/^https?:/.test(libraryURL)?libraryURL+'?v='+revision:libraryURL)
  if(!response.ok)throw Error('Could not read Auckland shader library')
  const library=readLibrary(await response.arrayBuffer())
  const hdr=quality>0&&opts.get('display')!=='sdr'&&(opts.get('display')==='hdr'||matchMedia('(dynamic-range: high)').matches)
  return configure(context(canvas,device),device,canvas,library,hdr,opts)
}
