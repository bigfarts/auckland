// The photographic survey is optional. Only resolve the blocks in front
// of a settled camera. It cannot delay opening a street, supply collision
// geometry or change a film half way through its tile sequence.
import * as T from '../../vendor/three/three.module.js'
import {flightField,flightPlans} from './flight-projection.js'
import {home} from './archive.js'
import {FlightImages,flightWindow,pitch} from './flight-raster.js'

function enabled(quality,opts){
  const override=opts.get('native')
  if(override==='0'||opts.get('surface')==='0'||opts.get('aerial')==='0')return false
  if(typeof OffscreenCanvas==='undefined'||typeof createImageBitmap==='undefined')return false
  if(override==='1')return true
  return quality>0&&/^https?:$/.test(globalThis.location?.protocol)&&
    !globalThis.navigator?.connection?.saveData
}

async function mosaic(area,files,signal){
  if(!files.size)return
  const canvas=new OffscreenCanvas(area.w,area.h)
  const ctx=canvas.getContext('2d',{alpha:true,willReadFrequently:true})
  // A missing strip stays transparent. Trim the padded fringe of the
  // final TIFF column and row without filtering or resampling any block.
  for(const b of area.blocks){
    const file=files.get(b.id)
    if(!file)continue
    signal.throwIfAborted()
    const bitmap=await createImageBitmap(file,{colorSpaceConversion:'none'})
    try{
      if(bitmap.width!==512||bitmap.height!==512)throw Error('Invalid flight block size')
      ctx.drawImage(bitmap,0,0,b.w,b.h,b.x,b.y,b.w,b.h)
    }finally{bitmap.close()}
  }
  signal.throwIfAborted()
  const pixels=ctx.getImageData(0,0,area.w,area.h).data
  return {image:canvas.transferToImageBitmap(),pixels}
}

export class FlightDetail{
  constructor(quality,opts,changed){
    this.active=enabled(quality,opts)
    this.count=quality===2?3:2
    this.changed=changed
    this.source=new FlightImages()
    this.stats=Object.assign(this.source.stats,{runs:0,displayed:0,misses:0,stale:0})
    this.uniforms={flightPlan:{value:null},flightPhoto:{value:null},flightArea:{value:new T.Vector4(0,0,0,0)}}
    this.cooldown=0
    this.next=0
  }

  step(x,z,camera,height,busy,world){
    if(!this.active)return
    const now=performance.now()
    if(now<this.next&&!this.ready)return
    this.next=now+110
    if(height>104||busy||document.hidden||navigator.onLine===false){
      this.abandon()
      return
    }
    const direction=camera.rotation.y+home.angle
    const down=Math.max(0,-camera.rotation.x)
    const reach=height>3&&down>.2?Math.min(34,Math.max(1,height-2)/Math.tan(down)):19
    const cx=x-reach*Math.sin(direction),cz=z-reach*Math.cos(direction)
    if(!this.target||Math.hypot(cx-this.cx,cz-this.cz)>5){
      const target=flightWindow(cx,cz,this.count)
      this.cx=cx
      this.cz=cz
      if(!target||!target.blocks.length){this.abandon();return}
      if(this.target?.id!==target.id){
        if(this.pending&&this.pending.area.id!==target.id)this.pending.abort.abort()
        this.world=world
        this.target=target
        this.after=now+740
      }
    }
    if(this.ready)this.install()
    if(now>this.after)this.schedule(now)
  }

  abandon(){
    this.target=null
    this.world=null
    this.pending?.abort.abort()
    this.ready?.image.close()
    this.ready=null
  }
  schedule(now){
    if(this.pending||this.ready||!this.target||this.target.id===this.current||this.target.id===this.empty||now<this.cooldown)return
    const abort=new AbortController()
    const job=this.pending={area:this.target,abort}
    this.cooldown=now+2340
    this.stats.runs++
    job.promise=this.load(job)
  }

  async load({area,abort}){
    const timeout=setTimeout(()=>abort.abort(new DOMException('Flight timeout','TimeoutError')),13000)
    try{
      // Return control to schedule before resolving an empty job.
      await Promise.resolve()
      abort.signal.throwIfAborted()
      const plans=flightPlans(this.world,area)
      if(!plans.length){this.empty=area.id;return}
      const data=await this.source.load(area,abort.signal)
      const decodeStart=performance.now()
      const result=await mosaic(area,data,abort.signal)
      if(!result){this.empty=area.id;return}
      this.stats.decodeTime=performance.now()-decodeStart
      const {image,pixels}=result
      if(abort.signal.aborted||this.target?.id!==area.id){image.close();return}
      try{
        const start=performance.now()
        const field=flightField(area,plans,pixels,this.source.directories)
        this.stats.refined=field.refined
        this.stats.plans=field.count
        this.stats.aligned=field.aligned
        this.stats.planTime=performance.now()-start
        this.ready={area,image,field}
      }catch(error){
        image.close()
        throw error
      }
    }catch(error){
      if(abort.signal.aborted&&abort.signal.reason?.name==='AbortError'){
        this.stats.stale++
      }else{
        // A server without range or CORS support must never block the walk
        // or retry continuously when the network is unavailable.
        this.cooldown=performance.now()+60000
        this.stats.lastError=error?.message
        this.stats.misses++
      }
    }finally{
      clearTimeout(timeout)
      this.pending=null
    }
  }
  install(){
    const {area,image,field}=this.ready
    this.ready=null
    if(this.target?.id!==area.id){image.close();return}
    const {flightPhoto,flightArea,flightPlan}=this.uniforms
    const projection=new T.DataTexture(field.data,field.w,field.h,T.RGBAFormat,T.HalfFloatType)
    projection.minFilter=projection.magFilter=T.LinearFilter
    projection.needsUpdate=true
    flightPlan.value?.dispose()
    flightPlan.value=projection
    const previous=flightPhoto.value
    const texture=new T.Texture(image)
    texture.flipY=false
    texture.colorSpace=T.SRGBColorSpace
    texture.anisotropy=4
    texture.needsUpdate=true
    flightPhoto.value=texture
    flightArea.value.set(area.x,area.z,1/(area.w*pitch),1/(area.h*pitch))
    previous?.dispose()
    previous?.image.close()
    this.current=area.id
    this.stats.displayed++
    this.changed()
  }

  async forCapture(signal){
    if(!this.active||!this.target||this.current===this.target.id)return
    signal?.throwIfAborted()
    this.schedule(performance.now())
    if(this.pending){
      let timer,stop
      const limit=new Promise(resolve=>{
        stop=()=>resolve()
        timer=setTimeout(stop,3000)
        signal?.addEventListener('abort',stop,{once:true})
      })
      try{
        await Promise.race([this.pending.promise,limit])
      }finally{
        signal?.removeEventListener('abort',stop)
        clearTimeout(timer)
      }
    }
    signal?.throwIfAborted()
    if(this.ready)this.install()
  }
}
