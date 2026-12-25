import {fetchAsset} from '../asset-load.js'
import * as T from '../../vendor/three/three.module.js'
import {LightingWorker} from './workers.js'
import {parameters,lightingSource,relight,skySamples} from './sky-samples.js'
import {lightDay} from './canopy-calendar.js'
import {asset} from '../materials.js'

const refreshRange=8.2

// Keep a bounded queue. A fast walk may request another field while rays
// are being traced. Retain only the newest request, never a trail of jobs.
export class Radiance{
  constructor(view,archive,quality,opts){
    this.view=view
    this.id=0
    this.active=null
    this.next=null
    const uniforms=view.overview
    this.uniforms=uniforms
    uniforms.cityLight={value:null}
    uniforms.fineGrid={value:new T.Vector4(0,0,0,0)}
    uniforms.wideGrid={value:new T.Vector4(0,0,0,0)}
    const compute=opts.get('compute')
    this.options={...parameters[quality],quality,webgpu:compute!=='wasm'&&compute!=='0',adaptive:compute!=='webgpu'}
    const {first,last,n,h}=this.options
    const sky=view.scene.children.find(v=>v.renderOrder===100&&v.material?.uniforms?.sky)?.material.uniforms.sky.value
    this.stats=view.info.bounces={enabled:false,count:0,grid:[n,n,h],directions:[first,last]}
    const gl=view.renderer.getContext()
    if(opts.get('bounce')==='0'||opts.get('trace')==='0'||!sky||gl.getParameter(gl.MAX_3D_TEXTURE_SIZE)<h*4)return
    const worker=this.worker=new LightingWorker()
    worker.onmessage=({data})=>{
      if(data.error)return this.fail(data.error)
      const job=this.active
      if(!job||job.id!==data.id)return
      this.active=null
      if(!this.next||Math.hypot(this.next.centre.x-data.centre.x,this.next.centre.z-data.centre.z)<32){
        this.day=job.day
        this.source=job.source
        this.install(data)
      }
      job.done?.()
      if(this.next){
        this.active=this.next
        this.next=null
        this.run()
      }
    }
    worker.onerror=e=>this.fail(e.message)
    this.setup=fetchAsset(asset('light/diffuse.wasm')).then(async response=>{
      if(!this.worker)return
      if(!response.ok)throw Error('Missing diffuse transport module')
      const bytes=await response.arrayBuffer()
      if(!this.worker)return
      const module=await WebAssembly.compile(bytes)
      if(!this.worker)return
      const angles=skySamples(sky,first,last)
      worker.postMessage({task:'setup',module,angles,options:this.options,
        bridges:archive.bridges,freeways:archive.freeways},[angles.buffer])
    }).catch(e=>this.fail(e))
  }
  fail(e){
    if(!this.worker)return
    console.warn('Using hemisphere illumination',e)
    this.worker.terminate()
    this.worker=null
    this.stats.error=String(e)
    this.active?.done?.()
    this.next?.done?.()
    this.active=this.next=null
    this.uniforms.fineGrid.value.w=0
    this.stats.enabled=false
  }
  install({pixels,ms,build,near,far,centre,reused,backend,gpuStatus,gpuError}){
    const {n,h}=this.options
    const {cityLight,fineGrid,wideGrid}=this.uniforms
    if(!cityLight.value){
      const map=new T.Data3DTexture(pixels,n,n,h*4)
      map.magFilter=map.minFilter=T.LinearFilter
      cityLight.value=map
    }else cityLight.value.image.data=pixels
    cityLight.value.needsUpdate=true
    for(const [v,g] of [[fineGrid,near],[wideGrid,far]])v.value.set(g.x0,g.z0,g.y0,1/g.step)
    this.centre=centre
    this.changed=true
    Object.assign(this.stats,{enabled:true,day:this.day,source:this.source,backend,gpuStatus,gpuError,reused,ms:Math.round(ms),build:Math.round(build),centre,count:this.stats.count+1})
  }
  async run(){
    await this.setup
    if(!this.active||!this.worker)return
    const {centre,id,source,day}=this.active
    this.worker.postMessage({task:'light',centre,id,source,day})
  }
  update(x,z,y,wait=false,aheadX=0,aheadZ=0){
    if(!this.worker)return
    const {spacing,ratio}=this.options
    const step=spacing*ratio
    const snap=u=>step*Math.round(u/step)
    const last=this.next||this.active
    const old=last?.centre||this.centre
    const same=old&&Math.abs(x-old.x)<(wait?step:refreshRange)&&Math.abs(z-old.z)<(wait?step:refreshRange)&&Math.abs(y-old.y)<(wait?step:4.6)
    const source=lightingSource(this.uniforms)
    const day=lightDay(this.uniforms.canopyDay?.value)
    if(same&&(last?.day??this.day??46)===day&&!relight(last?.source||this.source,source))
      return wait?last?.ready:undefined
    // Centre the next light field a short way along the route. The
    // current eye stays inside the same 8.2 m refresh threshold even
    // after rounding the centre to the coarse lattice.
    const lead=Math.min(.32,(refreshRange-.1-step*.5)/Math.max(1,Math.hypot(aheadX,aheadZ)))
    const job={id:++this.id,source,day,centre:same?old:{
      x:snap(x+lead*aheadX),z:snap(z+lead*aheadZ),y:snap(y)
    }}
    job.ready=new Promise(resolve=>job.done=resolve)
    if(this.active){
      this.next?.done()
      this.next=job
    }else{
      this.active=job
      this.run()
    }
    if(wait)return job.ready
  }
}
