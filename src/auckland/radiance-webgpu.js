import {lightShader} from './radiance-wgsl.js'

const f=Math.fround
const absolute=Math.abs
const major=([x,z,y])=>absolute(y)>=Math.max(absolute(x),absolute(z))?2:absolute(z)>=absolute(x)?1:0
const roundStep=v=>v<0?-Math.round(-v):Math.round(v)

// The major component advances by exactly one on each plane. A side
// component occasionally advances too, adding a new line along one
// edge. Describe these extra rows just once for the fixed quadrature.
// A corner is included with the first side only. This partitions every
// voxel into one monotone ray for this angle, without padding or atomics.
export function beamPlan(options,angles){
  const {n,h,first,last,ratio,below}=options
  if(![n,h,first,last,below].every(Number.isInteger)||n<8||n>160||n%2||h<8||h>96||
    first<1||last<1||first+last>256||angles.length!==6*(first+last)||
    !(ratio>=2&&Number.isFinite(ratio))||below<1||below>=h)throw Error('Unsupported radiance grid')
  const size=[n,n,h],table=[],rays=[]
  for(let i=0;i<angles.length;i+=6){
    const v=angles.subarray(i,i+3)
    const m=major(v),a=m===0?1:0,b=m===2?1:2
    const length=size[m],weight=absolute(v[m])
    if(!weight||!Number.isFinite(weight))throw Error('Invalid diffuse direction')
    const slope=[f(v[0]/weight),f(v[1]/weight),f(v[2]/weight)]
    const moves=table.length/4
    let x=0,z=0,y=0
    for(let k=1;k<=length;k++){
      const u=roundStep(f(k*slope[0])),w=roundStep(f(k*slope[1])),t=roundStep(f(k*slope[2]))
      table.push(u-x,w-z,t-y,0)
      x=u;z=w;y=t
    }
    const rows=table.length/4
    const origin=[0,0,0],edge=j=>v[j]>0?size[j]-1:0
    function row(k,j,len){
      table.push(...origin,k|(j<<8)|(len<<10))
    }
    origin[m]=edge(m)
    for(let l=0;l<size[b];l++){
      origin[b]=l
      row(0,a,size[a])
    }
    for(let k=1;k<length;k++){
      const du=table[4*(moves+k)+a],dv=table[4*(moves+k)+b]
      origin[m]=v[m]>0?size[m]-1-k:k
      if(du){
        origin[a]=edge(a)
        origin[b]=0
        row(k,b,size[b])
      }
      if(dv){
        origin[a]=du<0?1:0
        origin[b]=edge(b)
        row(k,a,size[a]-absolute(du))
      }
    }
    rays.push({moves,rows,length,height:table.length/4-rows})
  }
  return {options,rays,plan:new Int32Array(table),size,count:n*n*h}
}

// Dynamic uniforms keep dispatch state independent of submission order.
// Only the sun, sky colours and ordering of sunlight planes change.
// For a stationary sky timelapse both voxel volumes stay on the device.
export function lightStages(layout,alignment=256){
  const {size,options:{n,h,first,last},rays,count}=layout
  const stride=Math.ceil(48/alignment)*alignment
  const buffer=new ArrayBuffer(stride*(2*(Math.max(n,h)+first+last)+4))
  const uint=new Uint32Array(buffer),values=new Float32Array(buffer)
  const attenuation=new Float32Array(256)
  const jobs=[]
  function prepare(angles,source){
    let length=0
    const solar=source.slice(0,3).map(f)
    let l2=0
    for(const u of solar)l2=f(l2+f(u*u))
    if(!(l2>1e-9&&Number.isFinite(l2)&&solar[2]>=0))throw Error('Invalid solar direction')
    const inv=f(1/f(Math.sqrt(l2)))
    const sun=solar.map(v=>f(v*inv))
    const m=major(sun),a=m===0?1:0,b=m===2?1:2
    const weight=absolute(sun[m]),exp=f(1/weight)
    for(let i=0;i<250;i++)attenuation[i]=f(Math.pow(f(1-f(i/250)),exp))
    const interpolation=[absolute(sun[a])/weight,absolute(sun[b])/weight,0,0]
    const factor=f(f(8.52)/f(Math.PI))
    const beam=[f(source[3])*factor,f(f(source[4])*f(.956))*factor,f(f(source[5])*f(.863))*factor,0]
    function add(kernel,x,y,c0,c1,c2,c3,dir,flux){
      const offset=length*stride,k=offset/4
      const job=jobs[length]??={offset}
      job.kernel=kernel;job.x=x;job.y=y
      uint[k]=c0;uint[k+1]=c1;uint[k+2]=c2;uint[k+3]=c3
      values.set(dir,k+4)
      values.set(flux,k+8)
      length++
    }
    for(let level=1;level>=0;level--){
      for(let j=0;j<size[m];j++){
        add('sunlight',Math.ceil(size[a]/8),Math.ceil(size[b]/8),level,m,j,0,sun,interpolation)
      }
    }
    for(let i=0;i<first+last;i++){
      if(!i||i===first)add('scatter',Math.ceil(2*count/128),1,i,0,0,0,sun,beam)
      const j=i*6,dir=angles.subarray(j,j+3)
      const sky=[angles[j+3]*f(source[6]),angles[j+4]*f(source[7]),angles[j+5]*f(source[8]),dir[2]>0?1:0]
      const {height,moves,rows,length:steps}=rays[i]
      for(let level=1;level>=0;level--)add('trace',Math.ceil(Math.max(n,h)/64),height,level,moves,rows,steps,dir,sky)
    }
    add('reconstruct',Math.ceil(count/128),1,0,0,0,0,sun,beam)
    add('finish',Math.ceil(count/256),1,0,0,0,0,sun,beam)
    jobs.length=length
    return jobs
  }
  return {buffer,attenuation,prepare}
}

// Validation and allocation failures can be asynchronous. A successful
// map alone does not imply that the encoders and submission were valid.
async function checked(device,run){
  for(const type of ['internal','out-of-memory','validation'])device.pushErrorScope(type)
  try{return await run()}
  finally{
    const errors=await Promise.all([device.popErrorScope(),device.popErrorScope(),device.popErrorScope()])
    for(const error of errors)if(error)throw Error(error.message||error.name)
  }
}

export async function openLightGPU(gpu,options,angles,failed=()=>{}){
  const adapter=await gpu?.requestAdapter()
  if(!adapter)throw Error('No WebGPU adapter')
  const device=await adapter.requestDevice()
  let closed=false,pending
  function close(error){
    if(closed)return
    closed=true
    device.destroy()
    if(error){
      pending?.(error)
      failed(error)
    }
  }
  device.lost.then(info=>close(Error(info.message||'WebGPU device lost')))
  device.addEventListener('uncapturederror',event=>{
    event.preventDefault()
    close(Error(event.error.message||'WebGPU error'))
  })
  try{
    const {limits,queue}=device
    const layout=beamPlan(options,angles),{count,plan}=layout
    const stages=lightStages(layout,limits.minUniformBufferOffsetAlignment)
    const outputBytes=16*count
    if(count*64>Math.min(limits.maxStorageBufferBindingSize,limits.maxBufferSize)){
      throw Error('Radiance grid exceeds device buffer limit')
    }
    const backend=await checked(device,async()=>{
      const usage=GPUBufferUsage
      const bindLayout=device.createBindGroupLayout({entries:[
        {type:'uniform',hasDynamicOffset:true,minBindingSize:48},{type:'read-only-storage'},
        {type:'storage'},{type:'storage'},{type:'storage'},{type:'read-only-storage'},{type:'uniform'}
      ].map((buffer,binding)=>({binding,visibility:GPUShaderStage.COMPUTE,buffer}))})
      const pipelineLayout=device.createPipelineLayout({bindGroupLayouts:[bindLayout]})
      const module=device.createShaderModule({label:'Auckland diffuse transport',code:lightShader(options)})
      const pipelines={}
      await Promise.all(['sunlight','scatter','trace','reconstruct','finish'].map(async entryPoint=>{
        pipelines[entryPoint]=await device.createComputePipelineAsync({label:entryPoint,
          layout:pipelineLayout,compute:{module,entryPoint}})
      }))
      const make=(label,size,usage)=>device.createBuffer({label,size,usage})
      const storage=usage.STORAGE,upload=usage.COPY_DST
      const frames=make('Light dispatches',stages.buffer.byteLength,usage.UNIFORM|upload)
      const voxels=make('Survey geometry',count*8,storage|upload)
      const source=make('Outgoing light',count*32,storage)
      const sums=make('Angular sums',count*64,storage)
      const output=make('Ray transfer and atlas',outputBytes,storage|usage.COPY_SRC)
      const paths=make('Digital rays',plan.byteLength,storage|upload)
      const opacity=make('Transmission',1024,usage.UNIFORM|upload)
      const readback=make('Lighting readback',outputBytes,usage.MAP_READ|upload)
      const buffers=[frames,voxels,source,sums,output,paths,opacity]
      const group=device.createBindGroup({layout:bindLayout,entries:buffers.map((buffer,binding)=>
        ({binding,resource:binding?{buffer}:{buffer,size:48}}))})
      queue.writeBuffer(paths,0,plan)
      let loaded=false
      async function solve(near,far,rays,illumination,reused=false){
        if(closed||pending)throw Error('WebGPU lighting unavailable')
        let timer
        try{
          const aborted=new Promise((_,reject)=>{
            pending=reject
            timer=setTimeout(()=>reject(Error('WebGPU lighting timed out')),4000)
          })
          const work=checked(device,async()=>{
            const jobs=stages.prepare(rays,illumination)
            if(!reused||!loaded){
              queue.writeBuffer(voxels,0,near)
              queue.writeBuffer(voxels,count*4,far)
              loaded=true
            }
            queue.writeBuffer(opacity,0,stages.attenuation)
            queue.writeBuffer(frames,0,stages.buffer)
            // Keep only a bounded amount of lighting work ahead of the
            // renderer. Retire after whole pairs of coarse and fine beams
            // without changing the angular integration order. No CPU
            // readback or per-batch data uploads between submissions.
            const limit=2*Math.max(1,Math.floor(7*1024*1024/count))
            let cursor=0
            while(cursor<jobs.length){
              if(closed)throw Error('Lighting device closed')
              const encoder=device.createCommandEncoder()
              const pass=encoder.beginComputePass()
              let previous,traces=0
              while(cursor<jobs.length){
                const {kernel,x,y,offset}=jobs[cursor++]
                if(previous!==kernel)pass.setPipeline(pipelines[kernel])
                previous=kernel
                pass.setBindGroup(0,group,[offset])
                pass.dispatchWorkgroups(x,y)
                if(kernel==='trace'&&++traces===limit&&jobs[cursor]?.kernel!=='reconstruct')break
              }
              pass.end()
              if(cursor===jobs.length)encoder.copyBufferToBuffer(output,0,readback,0,outputBytes)
              queue.submit([encoder.finish()])
              if(cursor<jobs.length)await queue.onSubmittedWorkDone()
            }
            await readback.mapAsync(GPUMapMode.READ)
            try{return new Uint8Array(readback.getMappedRange()).slice()}
            finally{readback.unmap()}
          })
          return await Promise.race([work,aborted])
        }catch(error){
          close(error)
          throw error
        }finally{
          clearTimeout(timer)
          pending=null
        }
      }
      const bytes=buffers.reduce((n,b)=>n+b.size,readback.size)
      return {solve,close,bytes}
    })
    if(closed)throw Error('WebGPU lighting device lost during setup')
    return backend
  }catch(error){
    close()
    throw error
  }
}
