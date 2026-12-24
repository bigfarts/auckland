import {turnWindow,paintColumns,gentlePitch} from './sky-turn.js'
import {projectLayers,cloudField,iceTurn} from './sky-weather-strata.js'
import * as T from '../../vendor/three/three.module.js'
import {asset} from '../materials.js'
import {FullScreenQuad} from '../../vendor/three/Pass.js'
import {airRows} from './sky-weather-air.js'
import {weatherNoise} from './sky-weather-noise.js'
import {starLight} from './sky-weather-stars.js'
import {nearbyLight,urbanEmission} from './sky-weather-urban.js'

const seaLevel=-55.54
function surface(w,h,type,label,mips=false,repeat=false){
  const rt=new T.WebGLRenderTarget(w,h,{
    depthBuffer:false,type,generateMipmaps:mips,magFilter:T.LinearFilter,
    minFilter:mips?T.LinearMipmapLinearFilter:T.LinearFilter,
    wrapS:repeat?T.RepeatWrapping:T.ClampToEdgeWrapping
  })
  rt.texture.name=label
  return rt
}
function pass(wgslProgram,uniforms,defines={}){
  return new FullScreenQuad(new T.ShaderMaterial({
    wgslProgram,
    uniforms,defines,depthWrite:false,depthTest:false
  }))
}

export function createSky(view,quality){
  const {renderer,camera,scene,weather:w}=view
  const sphere=scene.children.find(n=>n.renderOrder===100)
  const preview=sphere?.material
  if(!preview)throw new Error('Sky hemisphere missing')
  const observer=new T.Vector3(),cityGlow={value:0},pathLight={value:null}
  const pupil=new T.Vector4(),directionGrid=new T.Matrix3(),windowMatrix=new T.Matrix3().multiplyScalar(0)
  const inputs={...w,observer:{value:observer},pathLight,cityGlow,directionGrid:{value:directionGrid},
    mirrorGain:{value:new T.Vector3(1,1,1)},
    turnAngles:{value:new T.Vector4(0,0,0,0)},turnOffset:{value:0},
    skyWindow:{value:windowMatrix},skyFocus:{value:null},windowShift:{value:pupil},detailedView:{value:false}}
  const type=view.info.hdr?T.HalfFloatType:T.UnsignedByteType
  const n=[1024,1440,1856][quality],size=[256,384,512][quality]
  const disk=24576
  const lastObserver=new T.Vector3(),lastSun=new T.Vector3(),lastMoon=new T.Vector3(),lastWind=new T.Vector2()
  const lastLook=new T.Quaternion(),x=new T.Vector3(),y=new T.Vector3(),z=new T.Vector3()
  const physical=new T.Vector2(),motion=new T.Vector3()
  let fov=0,aspect=1
  let scatter,lookup,air,picture,shade,focus
  let solarPass,multiPass,airPass,skyPass,shadePass
  let ready=false,pending=false,closed=false,stamp=-1e5,serial=0,revision=-1
  let base=0,cover=0,rain=0,deferredShade
  const stars=starLight(view,inputs,asset('atmosphere/stars.bin'))
  const sampler=new T.TextureLoader(),surveys=[]
  function survey(id,name,flag){
    inputs[id]={value:null}
    inputs[flag]={value:0}
    surveys.push(()=>{
      const data=sampler.load(asset('atmosphere/'+name),texture=>{
        if(closed){texture.dispose();return}
        inputs[id].value=texture
        inputs[flag].value=1
        stamp=-1e5
        view.invalidate?.()
      })
      data.flipY=false
      if(id!=='sunrise'){
        data.wrapS=T.RepeatWrapping
        if(id==='stratus')data.wrapT=T.RepeatWrapping
        data.format=T.RedFormat
      }
      data.name=name
    })
  }
  function requestSurveys(){
    for(const load of surveys)load()
    surveys.length=0
  }
  survey('sunrise','sunrise.png','solarTable')
  survey('cirrus','cirrus.webp','fibreTable')
  survey('stratus','stratus.webp','stratusTable')
  survey('galaxy','galaxy.webp','galaxyTable')
  survey('lunar','lunar.webp','lunarTable')
  inputs.urbanLight={value:null}
  surveys.push(()=>{
    new T.FileLoader().setResponseType('arraybuffer').load(asset('atmosphere/urban.bin'),buffer=>{
      if(closed)return
      inputs.urbanLight.value=urbanEmission(buffer)
      stamp=-1e5
      view.invalidate?.()
    })
  })
  if(w.weatherMode.value>.5)requestSurveys()
  // Three caches the active uniforms per material. A preview may have
  // already drawn this sphere with only the photograph inputs bound.
  const material=sphere.material=new T.ShaderMaterial({
    wgslProgram:preview.wgslProgram,side:preview.side,depthWrite:preview.depthWrite,
    uniforms:{...preview.uniforms,...inputs}
  })
  // Snapshot mutable weather parameters together. When the camera turns
  // between keyframes its new rays still hit the same, advected volume.
  const lastLayers=new T.Vector4(0,0,0,0),lowerCover={value:0}
  const sampled={
    windOffset:{value:lastWind},weatherTime:{value:0},cloudField:{value:new T.Vector3()},
    iceTurn:{value:new T.Vector2()},
    sunVector:{value:lastSun},moonVector:{value:lastMoon},solarScale:{value:1},
    cloudBase:{value:0},cloudCover:{value:0},cloudLayers:{value:new T.Vector4(0,0,0,0)},
    rainLevel:{value:0},mistDensity:{value:0},fogHeight:{value:27.7}
  }
  function prepare(){
    if(surveys.length)requestSurveys()
    lookup=surface(320,96,type,'Atmosphere transmittance')
    scatter=surface(96,42,type,'Atmosphere diffuse field')
    air=surface(448,airRows,type,'Auckland sky luminance',false,true)
    picture=surface(n,n>>1,type,'Waitematā sky',true,true)
    shade=surface(size,size,T.UnsignedByteType,'Cloud shadow',true)
    inputs.weatherVolume={value:weatherNoise()}
    pathLight.value=lookup.texture
    inputs.skyMultiple={value:scatter.texture}
    inputs.skyBlue={value:air.texture}
    solarPass=pass('sky/transmittance',inputs)
    multiPass=pass('sky/multiple',inputs)
    const panorama={...inputs,...sampled}
    airPass=pass('sky/atmosphere',panorama)
    // The atmospheric solution sees total attenuation. The lower volume
    // has its own areal coverage when the forecast resolves three strata.
    const vapour={...panorama,cloudCover:lowerCover}
    skyPass=pass('sky/clouds',vapour,{TRACE_STEPS:[58,102,147][quality],ENV_STEPS:[39,44,56][quality]})
    shadePass=pass('sky/shade',vapour,{SHADOW_STEPS:[8,12,16][quality]})
    draw(lookup,solarPass)
    draw(scatter,multiPass)
    ready=true
  }
  function draw(target,quad){
    renderer.setRenderTarget(target)
    quad.render(renderer)
  }
  // Read a small solar footprint without synchronizing the CPU and GPU.
  function sampleShade(instant){
    const light=w.sunVector.value
    const veil=lastLayers.w<1&&lowerCover.value>0&&lowerCover.value<1&&light.y>.036
    const elevated=veil||lastLayers.w>.001&&(lastLayers.y>.001||lastLayers.z>.001)
    const below=lowerCover.value<=.066||base>44000*light.y+152
    if(light.y<.003||(!elevated&&below)){
      pending=false
      serial++
      w.sunOcclusion.value=0
      return
    }
    if(pending&&!instant)return
    const id=++serial,data=new Uint8Array(16)
    const c=camera.position,b=w.cloudShadowBox.value
    const scale=(c.y-b.w)/Math.max(.035,light.y)
    const lower=d=>Math.min(size-2,Math.max(0,Math.round((.5+d*b.z)*size)-1))
    const ix=lower(c.x-b.x-scale*light.x),iz=lower(c.z-b.y-scale*light.z)
    pending=true
    view.gpu.read(shade,ix,iz,2,2,data).then(()=>{
      if(closed||w.weatherMode.value<.5||id!==serial)return
      const raw=(data[0]+data[4]+data[8]+data[12])/(4*255)
      const next=w.sunOcclusion.value+(raw-w.sunOcclusion.value)*(instant?1:.54)
      // A pending GPU read may complete between two film tiles. Hold
      // the response until this exposure has finished or been cancelled.
      if(releaseExposure)deferredShade=next
      else w.sunOcclusion.value=next
    }).catch(()=>{}).finally(()=>{if(id===serial)pending=false})
  }
  // Preserve the full-sphere texture for glass, water and turns. The main
  // camera's solid angle gets a second pass with longer ray integrations
  // and a full-resolution grid cropped just below the apparent horizon.
  let releaseExposure
  let rolling,lastYaw,lastPitch,frameYaw,turning
  function drawFocus(still,reuse=false){
    const look=camera.quaternion,{y:yaw,x:pitch}=camera.rotation
    const turn=Math.abs(Math.sin((yaw-lastYaw)*.5)),tilt=Math.abs(pitch-lastPitch)
    const rollingView=!still&&(reuse||rolling&&turning)&&cover>.066&&turn>.004&&turn<.24&&
      tilt<gentlePitch&&camera.fov===fov&&camera.aspect===aspect
    inputs.turnAngles.value.set(0,0,0,0)
    inputs.turnOffset.value=0
    if(!still){
      lastLook.copy(look)
      lastYaw=yaw
      lastPitch=pitch
      fov=camera.fov
      aspect=camera.aspect
    }
    const margin=still?1.093:1.221
    const rise=Math.tan(Math.PI*camera.fov/360)*margin
    x.set(rise*camera.aspect,0,0).applyQuaternion(look)
    y.set(0,rise,0).applyQuaternion(look)
    z.set(0,0,-1).applyQuaternion(look)
    const crop=y.y>.01?T.MathUtils.clamp(.5-.5*(z.y+Math.abs(x.y)+.032)/y.y,0,1):z.y<0?1:0
    if(crop>.987){
      if(!still)rolling=undefined
      windowMatrix.multiplyScalar(0)
      return
    }
    z.sub(x).addScaledVector(y,2*crop-1)
    x.multiplyScalar(2)
    y.multiplyScalar(2*(1-crop))
    directionGrid.set(x.x,y.x,z.x,x.y,y.y,z.y,x.z,y.z,z.z)
    windowMatrix.copy(directionGrid).invert()
    let target
    if(still){
      // Project the entire film gate once, before camera.setViewOffset
      // selects any individual tile. Allocate only the visible sky, with
      // a small guard band for filtering and a bounded memory footprint.
      const w=still.width*margin,h=still.height*margin*(1-crop)
      const limit=renderer.capabilities.maxTextureSize
      const cap=[3.6,8.8,16.7][quality]*1e6
      const scale=Math.min(1.144,limit/w,limit/h,Math.sqrt(cap/(w*h)))
      const width=Math.max(16,Math.round(w*scale)),height=Math.max(16,Math.round(h*scale))
      target=still.target=surface(width,height,type,'Photographic sky')
    }else{
      renderer.getDrawingBufferSize(physical)
      const cap=[.46,1.28,2.46][quality]*1e6
      const density=[.71,1.15,1.36][quality]
      // Looking steeply up can fill the entire frame with cloud.
      const fraction=Math.max(.588,1-crop)
      const pixels=Math.min(cap,physical.x*physical.y*density*density*fraction)
      const width=Math.max(64,Math.round(Math.sqrt(pixels*aspect/fraction)))
      const height=Math.max(36,Math.round(pixels/width))
      if(!focus)focus=surface(width,height,type,'Sky detail',false,true)
      else if(Math.abs(width-focus.width)>.17*width||Math.abs(height-focus.height)>.17*height){
        focus.setSize(width,height)
      }
      target=focus
      rolling=rollingView?turnWindow(camera,target.width,target.height,reuse?rolling:null,guardAngle()):undefined
      if(rolling&&tilt>=rolling.pitchRoom)rolling=undefined
      if(rolling){
        const {centre,bottom,span,vertical,first}=rolling
        inputs.turnAngles.value.set(centre,bottom,span,vertical)
        inputs.turnOffset.value=first/target.width
      }
    }
    inputs.skyFocus.value=target.texture
    inputs.detailedView.value=true
    try{paintColumns(renderer,target,still?null:rolling,()=>draw(target,skyPass))}
    finally{inputs.detailedView.value=false}
  }
  // A low-resolution panorama keeps ordinary reflections inexpensive.
  // On film a foreground window can span thousands of pixels and look
  // in exactly the opposite direction to the main cloud window. Trace
  // that part of the same sky once, with the same frozen wind and light.
  function reflectedFocus(mirror,width,height){
    if(!ready||closed||!releaseExposure||w.weatherMode.value<.5)return
    const m=mirror.projectionMatrix.elements
    const top=(1+m[9])/m[5],left=(m[8]-1)/m[0]
    const bottom=Math.max(-.055,(m[9]-1)/m[5])
    if(top<=bottom+.005)return
    const h=height*(top-bottom)*m[5]*.5
    const density=Math.min(.93,Math.sqrt(1780000/(width*h)))
    const target=surface(Math.max(32,Math.round(width*density)),Math.max(16,Math.round(h*density)),
      type,'Cloud detail in glass')
    const restore=saveFocus()
    function release(){
      restore()
      target.dispose()
    }
    try{
      const forward=new T.Vector3(left,bottom,-1).applyQuaternion(mirror.quaternion)
      const across=new T.Vector3(2/m[0],0,0).applyQuaternion(mirror.quaternion)
      const rise=new T.Vector3(0,top-bottom,0).applyQuaternion(mirror.quaternion)
      directionGrid.set(across.x,rise.x,forward.x,across.y,rise.y,forward.y,across.z,rise.z,forward.z)
      windowMatrix.copy(directionGrid).invert()
      inputs.turnAngles.value.setScalar(0)
      inputs.turnOffset.value=0
      inputs.detailedView.value=true
      offscreen(()=>draw(target,skyPass))
      inputs.skyFocus.value=target.texture
      return release
    }catch(error){
      release()
      throw error
    }finally{inputs.detailedView.value=false}
  }
  function saveFocus(){
    const angles=inputs.turnAngles.value.clone(),offset=inputs.turnOffset.value
    const matrix=windowMatrix.clone(),grid=directionGrid.clone(),texture=inputs.skyFocus.value
    return ()=>{
      inputs.turnAngles.value.copy(angles)
      inputs.turnOffset.value=offset
      windowMatrix.copy(matrix)
      directionGrid.copy(grid)
      inputs.skyFocus.value=texture
    }
  }
  function photograph(width,height){
    if(closed||!ready||releaseExposure||w.weatherMode.value<.5)return
    const still={width,height},restore=saveFocus()
    function release(){
      if(releaseExposure!==release)return
      releaseExposure=undefined
      if(deferredShade!==undefined){
        w.sunOcclusion.value=deferredShade
        deferredShade=undefined
      }
      restore()
      still.target?.dispose()
    }
    releaseExposure=release
    try{
      offscreen(()=>drawFocus(still))
      return release
    }catch(error){
      release()
      throw error
    }
  }
  function offscreen(render){
    const save=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel()
    try{return render()}
    finally{renderer.setRenderTarget(save,face,mip)}
  }
  // Reflections span all directions. They can reuse their last low-pass
  // sky through several fine updates of the camera's cloud window.
  // Cloud shade stays aligned to world-space texels as the camera moves.
  const probe=new T.Vector3(),shadowWind=new T.Vector2(),shadeSun=new T.Vector3()
  const shadowEye=new T.Vector3(),airEye=new T.Vector3()
  let probeTime=0
  function refreshMaps(jump,climateChanged,now,baseRange){
    const eye=camera.position
    const glow=nearbyLight(inputs.urbanLight.value,observer)
    const skyChange=jump||climateChanged||Math.abs(eye.y-airEye.y)>12||Math.abs(glow-cityGlow.value)>.011
    if(skyChange){
      cityGlow.value=glow
      airEye.copy(eye)
      draw(air,airPass)
    }
    const dx=eye.x-lastWind.x-probe.x,dz=eye.z-lastWind.y-probe.z
    const limit=T.MathUtils.clamp(baseRange*.018,9,57)
    if(skyChange||Math.abs(eye.y-probe.y)>limit*.5||dx*dx+dz*dz>limit*limit||now-probeTime>3.3){
      draw(picture,skyPass)
      probe.set(eye.x-lastWind.x,eye.y,eye.z-lastWind.y)
      probeTime=now
      w.weatherSky.value=picture.texture
    }
    drawFocus()
    const b=w.cloudShadowBox.value,cell=disk/size
    const centre=Math.max(Math.abs(eye.x-b.x),Math.abs(eye.z-b.y))
    const shadowRange=Math.max(.035,lastSun.y)
    const drift=shadeSun.distanceTo(lastSun)*base/(shadowRange*shadowRange)
    const moved=shadowWind.distanceTo(lastWind)+drift
    const shadeChange=jump||climateChanged||centre>disk*.098||moved>cell*.271
    if(shadeChange){
      const anchor=t=>Math.round(t/cell)*cell
      b.set(anchor(eye.x),anchor(eye.z),1/disk,seaLevel)
      draw(shade,shadePass)
      w.cloudShadow.value=shade.texture
      shadowWind.copy(lastWind)
      shadeSun.copy(lastSun)
    }
    if(shadeChange||shadowEye.distanceTo(eye)>cell*.265){
      sampleShade(jump)
      shadowEye.copy(eye)
    }
  }
  function guardAngle(){
    return .084*Math.min(1,aspect)*Math.sin(Math.min(90,fov)*Math.PI/180)
  }
  function update(force=false){
    if(closed||releaseExposure)return false
    stars.update()
    if(w.weatherMode.value<.5){
      w.sunOcclusion.value=0
      stamp=-1e5
      pending=false
      serial++
      return false
    }
    const now=w.weatherTime.value,mist=w.mistDensity?.value??0
    // A clock edit can change the weather field even if the new
    // sun and moon positions both fall inside the reuse threshold.
    const jump=stamp<0||force||revision!==w.clockRevision.value||lastObserver.distanceToSquared(camera.position)>32400
    const wind=w.windOffset.value
    motion.subVectors(camera.position,lastObserver)
    const layers=w.cloudLayers.value
    const elevated=lastLayers.w>.93&&lowerCover.value<.066
    const flow=elevated?(lastLayers.y>.015?1.47:1.88):1
    motion.x-=(wind.x-lastWind.x)*flow
    motion.z-=(wind.y-lastWind.y)*flow
    const deck=elevated?(lastLayers.y>.015?4120:8020):base
    const baseRange=Math.max(235,deck-(camera.position.y-seaLevel)+235)
    pupil.set(motion.x,motion.y,motion.z,cover<.066?0:1/baseRange)
    const threshold=cover<.066?39:Math.min(17,baseRange*.0074)
    const twilight=Math.abs(w.sunVector.value.y)<.126
    // Eased weather changes can end well below the usual sampling
    // threshold. Resolve the exact empty column in the panorama, high
    // resolution sky and shadows on the same frame as the controls.
    const empty=w.cloudCover.value===0&&layers.w*(layers.x+layers.y+layers.z)===0
    const wasEmpty=cover===0&&lastLayers.w*(lastLayers.x+lastLayers.y+lastLayers.z)===0
    const climateChanged=empty!==wasEmpty||Math.abs(w.cloudCover.value-cover)>=.008||
      Math.abs(w.cloudBase.value-base)>=14||
      Math.abs(layers.x-lastLayers.x)>.006||Math.abs(layers.y-lastLayers.y)>.006||
      Math.abs(layers.z-lastLayers.z)>.006||Math.abs(layers.w-lastLayers.w)>.006||
      (mist>.000064&&Math.abs(w.fogHeight.value-sampled.fogHeight.value)>.468)||
      Math.abs(w.rainLevel.value-rain)>=.024||Math.abs(mist-sampled.mistDensity.value)>.000005||
      lastSun.distanceToSquared(w.sunVector.value)>(twilight?.000003:.000012)||
      lastMoon.distanceToSquared(w.moonVector.value)>.000017
    const quiet=!jump&&!climateChanged&&motion.lengthSq()<threshold*threshold&&Math.abs(now-stamp)<1.65
    const angle=1.-Math.abs(lastLook.dot(camera.quaternion))
    turning=camera.rotation.y!==frameYaw
    frameYaw=camera.rotation.y
    const spare=guardAngle()
    const aligned=angle<spare*spare*.125&&Math.abs(fov-camera.fov)<fov*.034&&Math.abs(aspect-camera.aspect)<aspect*.043
    if(quiet&&aligned&&(!rolling||camera.fov===fov&&camera.aspect===aspect&&
      Math.abs(camera.rotation.x-rolling.pitch)<rolling.pitchRoom&&Math.abs(camera.rotation.z)<=.006))return false
    return offscreen(()=>{
      if(!ready)prepare()
      if(quiet){
        drawFocus(undefined,true)
        return true
      }
      observer.copy(camera.position)
      observer.y-=seaLevel
      observer.multiplyScalar(.001)
      sampled.weatherTime.value=now
      cloudField(w.epochMs.value,sampled.cloudField.value)
      iceTurn(w.epochMs.value,sampled.iceTurn.value)
      revision=w.clockRevision.value
      sampled.cloudBase.value=base=w.cloudBase.value
      sampled.cloudCover.value=cover=w.cloudCover.value
      lastLayers.copy(layers)
      const projected=projectLayers(layers,w.sunVector.value.y,sampled.cloudLayers.value)
      lowerCover.value=T.MathUtils.lerp(cover,projected.x,layers.w)
      sampled.rainLevel.value=rain=w.rainLevel.value
      sampled.mistDensity.value=mist
      sampled.fogHeight.value=w.fogHeight.value
      sampled.solarScale.value=w.solarScale.value
      lastSun.copy(w.sunVector.value)
      lastMoon.copy(w.moonVector.value)
      lastWind.copy(wind)
      refreshMaps(jump,climateChanged,now,baseRange)
      lastObserver.copy(camera.position)
      pupil.set(0,0,0,0)
      stamp=now
      return true
    })
  }
  function dispose(){
    if(closed)return
    closed=true
    releaseExposure?.()
    stars.dispose()
    sphere.material=preview
    material.dispose()
    w.sunOcclusion.value=0
    inputs.sunrise.value?.dispose()
    inputs.cirrus.value?.dispose()
    inputs.stratus.value?.dispose()
    inputs.galaxy.value?.dispose()
    inputs.lunar.value?.dispose()
    inputs.urbanLight.value?.dispose()
    if(!ready)return
    ready=false
    for(const rt of [lookup,scatter,air,picture,shade,focus])rt?.dispose()
    for(const q of [solarPass,multiPass,airPass,skyPass,shadePass])q.material.dispose()
    pathLight.value=w.weatherSky.value=w.cloudShadow.value=null
    w.cloudShadowBox.value.z=0
  }
  return {
    update,photograph,reflectedFocus,dispose,sunOcclusion:()=>w.sunOcclusion.value,
    get ready(){return ready&&stamp>=0&&inputs.solarTable.value===1&&inputs.fibreTable.value===1&&
      inputs.stratusTable.value===1&&inputs.galaxyTable.value===1&&inputs.lunarTable.value===1&&Boolean(inputs.urbanLight.value)&&stars.ready}
  }
}
