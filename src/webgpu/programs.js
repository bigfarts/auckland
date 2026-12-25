import {createLibrary} from '../wgsl/index.js'
import {NormalBlending,CustomBlending,AddEquation,ZeroFactor,OneFactor,SrcAlphaFactor,
  OneMinusSrcAlphaFactor,LessEqualDepth} from '../../vendor/three/three.core.js'

// Predict the standard district target without changing the live pass.
// Only a byte-for-byte matching descriptor can use a prepared pipeline.
function streetState(p,m,buffers,format){
  if(m.depthFunc!==LessEqualDepth||!m.colorWrite||!m.depthTest||m.wireframe)return
  const colour={format,writeMask:15}
  if(m.transparent){
    const ordinary=m.blending===NormalBlending
    if(!ordinary&&(m.blending!==CustomBlending||m.blendEquation!==AddEquation||
       m.blendEquationAlpha!=null&&m.blendEquationAlpha!==AddEquation||m.blendSrc!==SrcAlphaFactor||m.blendDst!==OneMinusSrcAlphaFactor||
       m.blendSrcAlpha!==ZeroFactor||m.blendDstAlpha!==OneFactor))return
    colour.blend={
      color:{srcFactor:m.premultipliedAlpha?'one':'src-alpha',dstFactor:'one-minus-src-alpha',operation:'add'},
      alpha:{srcFactor:ordinary?'one':'zero',dstFactor:ordinary?'one-minus-src-alpha':'one',operation:'add'}
    }
  }
  const depthStencil={format:'depth24plus',depthCompare:'less-equal',depthWriteEnabled:m.depthWrite}
  if(m.polygonOffset){
    depthStencil.depthBias=Math.round(m.polygonOffsetUnits)
    depthStencil.depthBiasSlopeScale=m.polygonOffsetFactor
  }
  return {
    primitive:{topology:'triangle-list',frontFace:p.flip?'ccw':'cw',cullMode:p.both?'none':'back'},
    vertex:{buffers},fragment:{targets:[colour]},depthStencil
  }
}

const round=n=>(n+255)&-256
const unit=type=>type==='float'||type==='bool'||type==='int'||type==='uint'?1:Number(type.at(-1))
const dimension=t=>t.includes('Cube')?'cube':t.endsWith('3D')?'3d':t.endsWith('Array')?'2d-array':'2d'

function destinations(p,name){
  let list=p.locations.get(name)
  if(!list){
    list=[]
    p.locations.set(name,list)
    if(name.endsWith('[0]'))p.locations.set(name.slice(0,-3),list)
  }
  return list
}
function blockData(p,block){
  if(!block)return null
  const data=new ArrayBuffer(round(block.byteLength))
  const bytes=new Uint8Array(data)
  const f=new Float32Array(data),i=new Int32Array(data)
  const part={block,bytes,dirty:true,offset:-1,stamp:0}
  for(const field of block.fields){
    const {name,type,offset,count,arrayStride,matrixStride}=field
    const span=unit(type),column=matrixStride/4,step=arrayStride/4
    const dst=type==='int'||type==='bool'||type==='uint'?i:f
    const start=offset/4
    if(!span||!Number.isInteger(start))throw Error('Invalid uniform '+name)
    destinations(p,name).push((args,bulk,matrix)=>{
      const src=bulk?args[matrix?2:1]:args
      const base=bulk?(args[matrix?3:2]||0):1
      const cap=Math.min(count,Math.floor((src.length-base)/(matrix?span*span:span)))
      let at=base
      for(let row=0;row<cap;row++){
        const point=start+step*row
        if(column)for(let a=0;a<span;a++)for(let b=0;b<span;b++)dst[point+a*column+b]=src[at++]
        else for(let j=0;j<span;j++)dst[point+j]=src[at++]
      }
      part.dirty=true
    })
  }
  return part
}

export function programs(gl,device,textures,fail,stats,record){
  const library=createLibrary()
  const {VERTEX,FRAGMENT}=GPUShaderStage
  const programs=new WeakMap()
  const families=new WeakMap()
  const provisional=new Map(),anticipated=[]
  let stopped=false,cancel
  const modules=new WeakMap(),bindLayouts=new Map()
  const limit=4*1024*1024,staging=new Uint8Array(limit)
  const uniforms=device.createBuffer({label:'Auckland draw uniforms',size:limit,
    usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
  let cursor=0,stamp=1,active=null
  const hooks={}
  const memoLayout=(entries)=>{
    const key=JSON.stringify(entries)
    let item=bindLayouts.get(key)
    if(!item){
      item=device.createBindGroupLayout({entries})
      bindLayouts.set(key,item)
    }
    return item
  }
  const module=(stage,key,early)=>{
    let cached=modules.get(stage)??provisional.get(stage)
    if(!cached){
      cached=device.createShaderModule({label:key,code:stage.code})
      if(early)provisional.set(stage,cached)
      // Async pipeline creation reports compilation failure through its
      // promise. A speculative descriptor cannot interrupt the walk.
      if(!early)cached.getCompilationInfo().then(info=>{
        if(stopped)return
        for(const {type,lineNum,message} of info.messages)if(type==='error')fail(key+' line '+lineNum+' '+message)
      },error=>{if(!stopped)fail(error)})
      stats.modules++
    }
    if(!early)modules.set(stage,cached)
    return cached
  }
  function prepare(p){
    const [vert,frag]=p.pair
    const groups=[[],[]]
    const entries=[]
    p.blocks=[]
    p.sample=[]
    p.lastGroup=null
    p.textures=new Map()
    for(const stage of [vert,frag]){
      const {block,textures}=stage,visibility=stage===vert?VERTEX:FRAGMENT
      if(block){
        groups[0].push({binding:block.binding,visibility,buffer:{type:'uniform',hasDynamicOffset:true,minBindingSize:block.byteLength}})
        entries.push({binding:block.binding,resource:{buffer:uniforms,size:block.byteLength}})
        p.blocks.push(blockData(p,block))
      }
      for(const spec of textures){
        const {binding,sampler,kind,comparison,depth}=spec
        const sampleType=comparison||depth?'depth':kind.startsWith('i')?'sint':kind.startsWith('u')?'uint':sampler==null?'unfilterable-float':'float'
        groups[1].push({binding,visibility,texture:{sampleType,viewDimension:dimension(kind)}})
        if(sampler!=null)groups[1].push({binding:sampler,visibility,sampler:{type:comparison?'comparison':depth?'non-filtering':'filtering'}})
        const value={unit:0,spec,slot:null}
        p.sample.push(value)
        destinations(p,spec.name).push((args,bulk)=>{value.unit=bulk?args[1][0]:args[1]})
      }
    }
    const layouts=groups.map(memoLayout)
    p.uniforms=device.createBindGroup({layout:layouts[0],entries})
    // Only immutable pipeline objects can cross Three program handles.
    // Offsets, sampled textures, uniforms and vertex bindings stay local.
    let byFragment=families.get(vert)
    if(!byFragment)families.set(vert,byFragment=new WeakMap())
    let family=byFragment.get(frag)
    if(!family){
      const layout=device.createPipelineLayout({bindGroupLayouts:layouts})
      byFragment.set(frag,family={layout,compiled:new Map(),users:0})
    }
    family.users++
    p.family=family
    p.textureLayout=layouts[1]
    p.attributes=vert.attributes
    p.offsets=new Uint32Array(p.blocks.length)
  }
  // Three still performs the scene traversal, uniform dispatch and
  // shader specialisation. The active parameters and vertex slots are
  // taken from the exact, validated WGSL modules used for this draw.
  const types={
    float:gl.FLOAT,vec2:gl.FLOAT_VEC2,vec3:gl.FLOAT_VEC3,vec4:gl.FLOAT_VEC4,
    int:gl.INT,bool:gl.BOOL,mat3:gl.FLOAT_MAT3,mat4:gl.FLOAT_MAT4,
    sampler2D:gl.SAMPLER_2D,samplerCube:gl.SAMPLER_CUBE,sampler3D:gl.SAMPLER_3D,
    sampler2DShadow:gl.SAMPLER_2D_SHADOW,sampler2DArray:gl.SAMPLER_2D_ARRAY
  }
  function reflect(handle,pair){
    handle.attributes=[]
    handle.fields=[]
    if(!pair)return
    const seen=new Map()
    function field(name,type,size=1){
      const tag=types[type]
      if(!tag)throw Error('Unhandled uniform '+type+' '+name)
      const old=seen.get(name)
      if(old){
        if(old.type!==tag)throw Error('Conflicting stages for '+name)
        old.size=Math.max(old.size,size)
        return
      }
      const def={name,type:tag,size}
      handle.fields.push(def)
      seen.set(name,def)
    }
    for(const a of pair[0].attributes){
      const type=types[a.type]
      if(!type)throw Error('Unhandled input '+a.type+' '+a.name)
      handle.attributes.push({name:a.name,type,location:a.location,size:1})
    }
    for(const stage of pair){
      if(stage.block)for(const u of stage.block.fields)field(u.name,u.type,u.count)
      for(const t of stage.textures)field(t.name,t.kind)
    }
  }
  hooks.createWGSLProgram=parameters=>{
    const {key,pair}=library.select(parameters)
    const handle={stages:pair}
    const p={key,handle,pair,locations:new Map(),pipelines:new Map(),
      both:parameters.doubleSided,flip:parameters.flipSided}
    if(record&&!record.has(key)){
      const [v,f]=pair||[]
      record.set(key,{vert:v?.code,frag:f?.code,known:!!pair})
    }
    if(!pair){
      stats.unknown.push(key)
      fail('Unknown WGSL program '+key)
    }
    programs.set(handle,p)
    reflect(handle,pair)
    if(pair)prepare(p)
    return handle
  }
  hooks.getProgramParameter=(handle,k)=>{
    if(k===gl.ACTIVE_UNIFORMS)return handle.fields.length
    if(k===gl.ACTIVE_ATTRIBUTES)return handle.attributes.length
    throw Error('Program parameter '+k)
  }
  hooks.getActiveUniform=(handle,i)=>handle.fields[i]
  hooks.getActiveAttrib=(handle,i)=>handle.attributes[i]
  hooks.getAttribLocation=(handle,name)=>handle.attributes.find(a=>a.name===name)?.location??-1
  hooks.getUniformLocation=(handle,name)=>programs.get(handle).locations.get(name)??null
  hooks.deleteProgram=handle=>{
    if(active?.handle===handle)active=null
    const family=programs.get(handle)?.family
    if(family&&!--family.users)family.compiled.clear()
    programs.delete(handle)
  }
  for(const type of ['1f','2f','3f','4f','1i','2i','3i','4i','1ui','2ui','3ui','4ui',
    '1fv','2fv','3fv','4fv','1iv','2iv','3iv','4iv','1uiv','2uiv','3uiv','4uiv','Matrix2fv','Matrix3fv','Matrix4fv']){
    const bulk=type.endsWith('v'),matrix=type.startsWith('M')
    hooks['uniform'+type]=function(){
      const targets=arguments[0]
      if(!targets)return
      for(let i=0;i<targets.length;i++)targets[i](arguments,bulk,matrix)
    }
  }
  hooks.useProgram=handle=>{active=programs.get(handle)}
  function ready(){
    if(!active?.pair){
      fail('Unregistered shader '+(active?.key||'?'))
      return
    }
    return active
  }
  function spec(p,descriptor,early){
    const [v,f]=p.pair
    return {
      ...descriptor,label:'Auckland '+p.key,layout:p.family.layout,
      vertex:{...descriptor.vertex,module:module(v,p.key+' / vertex',early),entryPoint:v.entry},
      fragment:{...descriptor.fragment,module:module(f,p.key+' / fragment',early),entryPoint:f.entry}
    }
  }
  function pipeline(p,descriptor,key){
    // This is only reached on the first use of a local draw signature.
    // The device pipeline ignores non-strip index width and material identity.
    const table=p.family.compiled
    const signature=JSON.stringify(descriptor)
    let entry=table.get(signature)
    if(!entry?.pipeline){
      entry={pipeline:device.createRenderPipeline(spec(p,descriptor))}
      table.set(signature,entry)
      stats.pipelines++
    }else if(entry.prepared){
      for(const stage of p.pair)if(provisional.has(stage))modules.set(stage,provisional.get(stage))
      stats.warm.used++
      entry.prepared=false
    }
    p.pipelines.set(key,entry.pipeline)
    return entry.pipeline
  }
  // Keep predictions only through the first frame. A time-out, disposal,
  // or synchronous draw can retire a request before the driver resolves.
  function release(){
    cancel?.()
    for(const {table,signature,entry} of anticipated){
      if(entry.prepared&&table.get(signature)===entry)table.delete(signature)
    }
    anticipated.length=0
    provisional.clear()
  }
  // Three has picked the shader pairs by this point. Compile the
  // sun-shadowed materials on the actual loaded meshes while workers
  // are generating the remaining blocks. No changes to scene or GL state.
  async function prewarm(scene,renderer,preview,format){
    if(!device.createRenderPipelineAsync||stopped||stats.frames||stats.warm)return
    const start=performance.now()
    const counts=stats.warm={started:0,used:0,failed:0,ms:0}
    // Limit provisional driver allocations in unusually complex districts.
    const jobs=[],seen=new Set(),budget=64
    let open=true,timer
    const timeout=new Promise(resolve=>{
      cancel=()=>{open=false;resolve()}
      timer=setTimeout(()=>{counts.timeout=true;cancel()},12000)
    })
    async function submit(p,descriptor){
      const table=p.family.compiled
      const signature=JSON.stringify(descriptor)
      if(table.has(signature))return
      const entry={prepared:true}
      table.set(signature,entry)
      anticipated.push({entry,signature,table})
      counts.started++
      try{
        const pipeline=await device.createRenderPipelineAsync(spec(p,descriptor,true))
        if(open&&table.get(signature)===entry){
          entry.pipeline=pipeline
          stats.pipelines++
        }
      }catch{
        if(open)counts.failed++
        if(table.get(signature)===entry)table.delete(signature)
      }
    }
    try{
      scene.traverse(mesh=>{
        const m=mesh.material
        if(!mesh.isMesh||!m?.visible||seen.has(m)||counts.started>=budget)return
        const props=renderer.properties.get(m)
        if(!props.programs)return
        seen.add(m)
        for(const {program} of props.programs.values()){
          if(counts.started>=budget)break
          const p=programs.get(program)
          if(!p?.pair?.[1].block?.fields.some(f=>f.name==='solarDisc'))continue
          try{
            const buffers=preview(mesh,p.attributes)
            const descriptor=buffers&&streetState(p,m,buffers,format)
            if(descriptor)jobs.push(submit(p,descriptor))
          }catch{counts.failed++}
        }
      })
      await Promise.race([Promise.all(jobs),timeout])
    }catch{
      counts.failed++
    }finally{
      open=false
      cancel=null
      clearTimeout(timer)
      counts.ms=Math.round(performance.now()-start)
    }
  }
  function dispose(){
    stopped=true
    release()
    uniforms.destroy()
  }
  function reads(p){
    // Consecutive pieces of one material normally share every texture.
    // Resolve each one to track reads and pending writes, but avoid a
    // new string and hash lookup while their bindings remain identical.
    const samples=p.sample
    for(let i=0;i<samples.length;i++){
      const q=samples[i],slot=textures.resolve(q.unit,q.spec)
      if(q.slot!==slot){q.slot=slot;p.lastGroup=null}
      if(!slot)return null
    }
    if(p.lastGroup)return p.lastGroup
    let key=''
    for(const q of samples)key+=q.slot.key+'/'
    let group=p.textures.get(key)
    if(!group){
      const entries=[]
      for(const {slot,spec} of p.sample){
        entries.push({binding:spec.binding,resource:slot.view})
        if(spec.sampler!=null)entries.push({binding:spec.sampler,resource:slot.sampler})
      }
      group=device.createBindGroup({layout:p.textureLayout,entries})
      if(p.textures.size>95)p.textures.clear()
      p.textures.set(key,group)
    }
    p.lastGroup=group
    return group
  }
  function bind(pass,p,sampled){
    for(let k=0;k<p.blocks.length;k++){
      const part=p.blocks[k]
      if(part.dirty||part.stamp!==stamp){
        part.offset=cursor
        staging.set(part.bytes,cursor)
        cursor+=part.bytes.length
        part.dirty=false
        part.stamp=stamp
      }
      p.offsets[k]=part.offset
    }
    pass.setBindGroup(0,p.uniforms,p.offsets,0,p.offsets.length)
    if(sampled)pass.setBindGroup(1,sampled)
  }
  function upload(){
    if(cursor)device.queue.writeBuffer(uniforms,0,staging,0,cursor)
    cursor=0
    stamp++
  }
  return {ready,hooks,reads,pipeline,prewarm,release,bind,upload,full:()=>cursor+4096>limit,dispose}
}
