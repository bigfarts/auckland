import * as T from '../vendor/three/three.module.js'
import {FullScreenQuad} from '../vendor/three/Pass.js'
import {windowCapture} from './auckland/pane-reflection.js'
import {solarAperture} from './auckland/sun-glare.js'
import {fallenLeavesVisible} from './auckland/canopy-calendar.js'
import {Climate} from './auckland/climate.js'
import {celestialLighting} from './auckland/weather-light.js'
import {weatherUniforms} from './auckland/weather-uniforms.js'
import {createSky} from './auckland/sky-weather.js'
import {createRain} from './auckland/rain.js'
import {createLamps} from './auckland/night-lamps.js'
import {exposureMeter} from './exposure.js'
import {photograph} from './photograph.js'
import {optics,reconstruction} from './resolve.js'
import {streetCapture,probeOrigin} from './reflections.js'
import {V} from './mesh.js'
import {sunDir,reflectedStreet,advanceWind} from './materials.js'

// HDR scene → depth-based contact shadows and aerial perspective → film curve.
// Reconstruct positions using the projection rather than a second normals pass.
export function rendererFor(canvas,quality,gpu){
  // Use Three's scene sorting, material hooks, light and shadow orchestration
  // with our WebGPU command encoder. Never request a browser GL context.
  if(!gpu?.context)throw Error('Missing WebGPU scene driver')
  const renderer=new T.WebGLRenderer({canvas,context:gpu.context,antialias:false,alpha:false})
  // Three numbers all sampled uniforms of a linked program together.
  // Its cursor needs both stages' slots. WebGPU validates each stage's
  // real limit independently via the visibility of each binding.
  renderer.capabilities.maxTextures=gpu.context.getParameter(gpu.context.MAX_COMBINED_TEXTURE_IMAGE_UNITS)
  gpu.renderer=renderer
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(63,1,.072,19700)
  // The world root stays at the origin. Rebuilding its identity matrix
  // each pass forces every static descendant to multiply matrices too.
  // Children continue to update, including cameras, lights and traffic.
  scene.matrixAutoUpdate=false
  camera.rotation.order='YXZ'
  const sun=new T.DirectionalLight(0xfffaef,8.52)
  sun.castShadow=true
  const extent=quality===0?37:31
  sun.shadow.camera.up.set(0,0,-1)
  Object.assign(sun.shadow.camera,{left:-extent,right:extent,bottom:-extent,top:extent,near:1,far:195})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.setScalar(quality===0?2048:4096)
  sun.shadow.normalBias=.0145;sun.shadow.bias=-.000046;sun.shadow.radius=1.36
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  // One static view of the entire district, and a smaller, texel-snapped
  // cascade near the eye. Render both with the same cutout shadow materials.
  const wide=new T.DirectionalLight()
  wide.castShadow=true
  const weather=weatherUniforms(sunDir)
  // Solar radius in UV per metre, depth range in metres and sample angle.
  const solarDisc={value:new T.Vector3(quality?.00465/(2*extent):0,194,0)}
  // Keep the foliage handoff on the same sample as the shadow filter.
  weather.canopySample=solarDisc
  const overview={...weather,worldSun:{value:null},sunClip:{value:wide.shadow.matrix},solarDisc}
  wide.target.position.set(83,0,-63)
  wide.position.copy(wide.target.position).addScaledVector(sunDir,221)
  Object.assign(wide.shadow.camera,{left:-216,right:216,bottom:-166,top:166,near:1,far:445})
  wide.shadow.camera.up.set(0,0,-1)
  wide.shadow.camera.updateProjectionMatrix()
  wide.shadow.mapSize.set(quality?4096:2048,quality?3072:1536)
  const horizontal=V().crossVectors(sun.shadow.camera.up,sunDir).normalize()
  const vertical=V().crossVectors(sunDir,horizontal).normalize()
  const texel=2*extent/sun.shadow.mapSize.x
  const emptyView=new T.PerspectiveCamera(20,1,.1,2)
  emptyView.position.set(0,600,0)
  const sink=new T.WebGLRenderTarget(1,1)
  function prepareShadow(){
    if(!renderer.shadowMap.needsUpdate)return
    const environment=scene.environment,old=renderer.getRenderTarget()
    try{
      // Large instanced batches can still overlap the 1px view. Use the
      // same environment shader layout as the street while the probe loads.
      scene.environment??=blankProbe
      renderer.setRenderTarget(sink)
      renderer.render(scene,emptyView)
    }finally{
      scene.environment=environment
      renderer.setRenderTarget(old)
    }
  }
  function broadShadow(){
    sun.visible=false
    scene.add(wide,wide.target)
    renderer.shadowMap.needsUpdate=true
    prepareShadow()
    overview.worldSun.value=wide.shadow.map.depthTexture
    scene.remove(wide,wide.target)
    sun.visible=true
  }
  const skyLight=new T.HemisphereLight(0xe4efff,0xc3b899,1.26)
  scene.add(sun,sun.target,skyLight)
  const hdr=renderer.extensions.has('EXT_color_buffer_float')
  const target=new T.WebGLRenderTarget(1,1,{type:hdr?T.HalfFloatType:T.UnsignedByteType,
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),samples:0})
  const samples=[3,9,16][quality]
  const history=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{
    type:quality>0&&hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer:false
  }))
  const lens=optics(renderer,target,quality)
  const uniforms={...weather,moving:{value:false},oldClipFromView:{value:new T.Matrix4()},highlights:{value:lens.light.texture},
    linearOutput:{value:false},extended:{value:false},previous:{value:null},history:{value:0},sampleOffset:{value:0},travelFrame:{value:false},reconstruct:{value:false},
    eyeToWorld:{value:camera.matrixWorld},vapour:{value:null},shadowGain:{value:0},
    districtSun:overview.worldSun,viewToDistrict:{value:new T.Matrix4()},
    viewToSun:{value:new T.Matrix4()},canopy:{value:null},frame:{value:target.texture},depth:{value:target.depthTexture},
    clip:{value:new T.Vector2(camera.near,camera.far)},light:{value:V()},
    region:{value:new T.Vector4(0,0,1,1)},span:{value:new T.Vector2()},pixel:{value:new T.Vector2()},exposure:{value:1},exposureValue:{value:null}}
  const fresh=new T.WebGLRenderTarget(1,1,{type:target.texture.type,depthBuffer:false})
  const recover=reconstruction(uniforms,fresh)
  const aperture=solarAperture(renderer,uniforms)
  const meter=exposureMeter(renderer,target,uniforms.exposureValue,weather,gpu)
  const post=new FullScreenQuad(new T.ShaderMaterial({
    wgslProgram:'resolve/post',
    uniforms,defines:{SAMPLES:[6,12,16][quality]},depthWrite:false,depthTest:false
  }))
  const {camera:cube,probe,resolve}=streetCapture(renderer,quality,hdr)
  // Convert the captured street between draws. A lazy PMREM conversion
  // inside setProgram nests six renders inside material binding and can
  // restore the previous pass's texture cursor on a 16-unit GPU.
  const filter=new T.PMREMGenerator(renderer)
  let filteredProbe=null
  // A zero-intensity environment shares the lighting program layout
  // with the main view. The capture never samples its own render target.
  const blankProbe=new T.CubeTexture()
  blankProbe.isPMREMTexture=true
  for(let w=probe.width;w>=8;w/=2)blankProbe.mipmaps.push({width:w,height:w})
  const empty=reflectedStreet.value
  const lastProbe=V(1e8,1e8,1e8)
  let nextFace=0
  function updateProbe(p,range,instant){
    const distance=lastProbe.distanceTo(p)
    if(!nextFace&&distance<=range)return
    // Only the HDR path has an independent capture target. Leave both
    // reflection textures and their origin together until all faces are ready.
    const immediate=!hdr||!filteredProbe||distance>range*2||instant
    if(!nextFace||distance>range*2){
      nextFace=0
      lastProbe.copy(p)
      cube.position.copy(p)
      cube.position.y+=.063
      cube.updateMatrixWorld()
    }
    scene.environment=blankProbe
    scene.environmentIntensity=0
    reflectedStreet.value=empty
    if(immediate)cube.update(renderer,scene)
    else{
      const old=renderer.getRenderTarget()
      const end=Math.min(nextFace+2,6)
      // The first full update set the six cameras' coordinate system.
      // This scratch target is sampled at level zero by resolve().
      while(nextFace<end){
        renderer.setRenderTarget(cube.renderTarget,nextFace)
        renderer.render(scene,cube.children[nextFace++])
      }
      renderer.setRenderTarget(old)
    }
    if(immediate||nextFace===6){
      nextFace=0
      resolve()
      filteredProbe=filter.fromCubemap(probe.texture,filteredProbe)
      probeOrigin.value.copy(cube.position)
    }
    scene.environment=filteredProbe.texture
    reflectedStreet.value=probe.texture
    scene.environmentIntensity=.7
  }
  const last=V(9999)
  const info={hdr,webgpu:gpu.stats,photographing:false}
  const previousClip=new T.Matrix4(),previousPosition=V(),previousRotation=new T.Quaternion()
  let valid=false,current=0,phase=0
  // High keeps full-resolution history through motion. Light resolves
  // directly from the working buffer and Ultra never reduces the scene.
  let travelTicks=0,restTicks=0,settledSamples=0
  function workingSize(w,h){
    target.setSize(w,h)
    const hw=quality?canvas.width:w,hh=quality?canvas.height:h
    if(history[0].width!==hw||history[0].height!==hh){
      valid=false
      history.forEach(buffer=>buffer.setSize(hw,hh))
    }
    uniforms.pixel.value.set(1/w,1/h)
  }
  function travelSize(turn,still){
    if(turn){
      restTicks=0
      travelTicks=Math.min(3,travelTicks+1)
    }else if(still||++restTicks>=4||travelTicks<3)travelTicks=0
    const w=canvas.width,h=canvas.height
    const scale=travelTicks>=3?Math.min(1,Math.sqrt((quality?1.6e6:.88e6)/(w*h))):1
    workingSize(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)))
  }
  let deferredSize
  function resize(factor=1){
    if(info.photographing){deferredSize=factor;return}
    const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
    const dpr=Math.min(window.devicePixelRatio,[1.65,1.65,2][quality],Math.sqrt([1.5e6,3.8e6,8.3e6][quality]/(w*h)))*factor
    const W=Math.max(1,Math.round(w*dpr)),H=Math.max(1,Math.round(h*dpr))
    valid=false
    renderer.setSize(W,H,false)
    travelTicks=0
    workingSize(W,H)
    camera.aspect=W/H
    camera.updateProjectionMatrix()
  }
  function cull(){
    for(const node of scene.children){
      if(!node.isGroup&&!node.isMesh)continue
      const g=node.geometry,origin=node.userData.origin||g?.boundingSphere?.center||node.position
      const distance=origin.distanceTo(camera.position)
      if(node.isGroup&&(node.name===''||node.userData.vehicle)){
        node.visible=distance<(node.userData.vehicle?(quality===0?95:node.userData.longView?322:168):(quality===0?128:313))
        if(node.visible)for(const part of node.children){
          const {crown,cluster}=part.userData
          if(cluster){
            part.visible=camera.position.distanceToSquared(cluster.centre)<cluster.limit**2
            continue
          }
          part.visible=distance<(part.userData.limit||Infinity)*(quality===0&&!crown ? .64 : 1)
          if(part.visible&&crown)part.geometry=distance<crown.fine?crown.full:crown.far
        }
      }else if(node.userData.limit!==undefined&&node.material!==undefined&&!node.name.startsWith('Auckland CBD')){
        const limit=node.userData.longView?367:Math.min(node.userData.limit,quality===0?152:310)
        node.visible=distance<limit+(g?.boundingSphere?.radius||0)
      }
    }
  }
  const animate=quality>0&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let foliageDay
  function draw(sample=0,dt=0,film=null,breeze=0){
    const force=!!view.weatherDirty
    view.weatherDirty=false
    if(!film||force){
      const treeDay=view.weather?.canopyDay?.value
      // Two dates may have the same solar direction but different leaf
      // cover. Refresh both casts, including on a time-lapse rollover.
      if(view.lighting?.(force)||treeDay!==foliageDay){
        foliageDay=treeDay
        const leaves=view.region?.mat?.autumnLeaf
        if(leaves)leaves.visible=fallenLeavesVisible(treeDay)
        horizontal.crossVectors(sun.shadow.camera.up,sunDir).normalize()
        vertical.crossVectors(sunDir,horizontal).normalize()
        view.refreshSun()
        const far=view.region?.horizon?.outlook?.sun
        if(far){far.dirty++;far.time=0}
      }
      view.refreshSpan?.()
      view.sky?.update(force)
      view.lamps?.update(force)
    }
    if(animate)advanceWind(dt)
    view.vehicles?.(dt,film)
    if(!film||force)view.rain?.update(force)
    const jitter=(n,b)=>{
      let r=0,d=1
      while(n>0){d*=b;r+=(n%b)/d;n=Math.floor(n/b)}
      return r-.5
    }
    const p=camera.position
    // Move the near plane out while flying. This restores metre-scale
    // depth separation in the distant skyline on a 24-bit depth buffer.
    const altitude=view.region?.flyHeight||0
    const near=altitude>100?1.17:altitude>54?.632:altitude>18?.264:.072
    if(camera.near!==near){
      camera.near=near
      uniforms.clip.value.x=near
      camera.updateProjectionMatrix()
      valid=false
    }
    // Moving traffic needs velocity rejection on a stationary camera too.
    // Film tiles freeze the traffic clock and integrate all their samples.
    const traffic=!!(view.trafficActive||view.weather.weatherMode.value&&
      (view.weather.rainLevel.value>.001||view.weather.timeRate.value>1))&&!uniforms.linearOutput.value
    const distanceSq=p.distanceToSquared(previousPosition)
    const orientation=Math.abs(previousRotation.dot(camera.quaternion))
    const travelling=!film&&!sample&&dt>0&&(distanceSq>1e-8||orientation<.99999999)
    uniforms.travelFrame.value=quality<2&&travelling
    if(!film){
      if(quality<2)travelSize(travelling,sample>0||!dt)
      // Begin the settled sequence with a fully shaded sample, even if a
      // lower resolution frame is still available on the display grid.
      if(sample&&uniforms.reconstruct.value)valid=false
      settledSamples=valid&&sample?Math.min(sample,settledSamples+1):0
    }
    const reduced=target.width!==canvas.width||target.height!==canvas.height
    const reconstruct=uniforms.reconstruct.value=!film&&quality>0&&(travelling||reduced)
    // Reject history on large jumps. Traffic can request the inexpensive
    // colour resolve on a stationary camera without resizing the scene.
    const moving=valid&&quality>0&&(!sample||traffic)&&!uniforms.linearOutput.value&&
      distanceSq<2.25&&orientation>.991
    // Store unjittered projections. Reproject the pixel centres and let the
    // current and old, differently offset samples integrate their footprint.
    const index=breeze||sample||(moving?1+phase++%16:0)
    const scale=sample||reconstruct?1:.88
    // Standing in a breeze still calls for a range of sample locations.
    // A rank-one lattice evenly covers the pixel over each 32-frame cycle.
    const lattice=k=>(((k*breeze)%32)+.5)/32-.5
    const dx=breeze?lattice(13):index?scale*jitter(index,2):0
    const dy=breeze?lattice(9):index?scale*jitter(index,3):0
    if(film){
      camera.setViewOffset(film.width,film.height,film.x+dx,film.y+dy,target.width,target.height)
    }else if(index)camera.setViewOffset(target.width,target.height,dx,dy,target.width,target.height)
    else camera.clearViewOffset()
    view.drawLandscapeShadows?.(p)
    if(!overview.worldSun.value){
      const y=view.region.shadowBase??p.y
      wide.target.position.set(p.x,y+9,p.z)
      Object.assign(wide.shadow.camera,{left:-382,right:382,bottom:-316,top:316,near:1,far:814})
      wide.shadow.camera.updateProjectionMatrix()
      wide.position.copy(wide.target.position).addScaledVector(sunDir,414)
      broadShadow()
    }
    const update=p.distanceTo(last)>5.75
    if(quality)solarDisc.value.x=.00465305*weather.solarScale.value/(2*extent)
    // Motion holds sample at zero and a breeze keeps it at its limit.
    // Use the live jitter index, with a coprime stride for each cycle.
    const turn=breeze?5/32:moving?7/16:(quality*2+1)/(samples+1)
    solarDisc.value.z=film?sample*2.39996323:index*turn*2*Math.PI
    cull()
    if(update){
      last.copy(p)
      sun.target.position.copy(p)
      for(const axis of [horizontal,vertical]){
        const k=p.dot(axis)
        sun.target.position.addScaledVector(axis,Math.round(k/texel)*texel-k)
      }
      // Keep tall buildings between the sun and a pedestrian in the
      // inner cascade, even at the foot of a downtown tower.
      const depth=465
      solarDisc.value.y=depth-sun.shadow.camera.near
      if(sun.shadow.camera.far!==depth){
        sun.shadow.camera.far=depth
        sun.shadow.camera.updateProjectionMatrix()
        sun.shadow.bias=-.000019
      }
      sun.position.copy(sun.target.position).addScaledVector(sunDir,340)
      renderer.shadowMap.needsUpdate=true
    }
    windows.clear()
    updateProbe(p,altitude>42?79:quality===2?11:quality?16:25,film||!dt)
    view.reflectSea?.(sample,breeze,film)
    windows.reflect(travelling,film,force,distanceSq)
    renderer.setRenderTarget(target)
    renderer.render(scene,camera)
    info.triangles=renderer.info.render.triangles
    info.calls=renderer.info.render.calls
    view.lamps?.draw(target,camera)
    view.rain?.afterScene(film)
    if(!uniforms.linearOutput.value){
      meter.measure(camera,dt,sample)
      if(quality>0)lens.update()
    }
    if(index||film)camera.clearViewOffset()
    if(!film)aperture(camera)
    uniforms.moving.value=info.temporal=!!moving
    if(moving)uniforms.oldClipFromView.value.multiplyMatrices(previousClip,camera.matrixWorld)
    previousClip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    previousPosition.copy(p)
    previousRotation.copy(camera.quaternion)
    valid=!uniforms.linearOutput.value
    uniforms.light.value.copy(sunDir).transformDirection(camera.matrixWorldInverse)
    uniforms.light.value.z*=-1
    uniforms.span.value.set(2/camera.projectionMatrix.elements[0],2/camera.projectionMatrix.elements[5])
    uniforms.previous.value=history[current].texture
    current=1-current
    const count=film?sample:settledSamples
    uniforms.history.value=reconstruct||traffic||!count?0:breeze?Math.exp(-Math.min(.11,dt)/.29):count/(count+1)
    uniforms.sampleOffset.value=(index*.61803399)%1
    uniforms.viewToSun.value.multiplyMatrices(sun.shadow.matrix,camera.matrixWorld)
    uniforms.viewToDistrict.value.multiplyMatrices(wide.shadow.matrix,camera.matrixWorld)
    uniforms.canopy.value=sun.shadow.map.depthTexture
    if(reconstruct){
      fresh.setSize(target.width,target.height)
      renderer.setRenderTarget(fresh)
      post.render(renderer)
      renderer.setRenderTarget(history[current])
      recover(renderer,moving,dx,dy)
    }else{
      renderer.setRenderTarget(history[current])
      post.render(renderer)
    }
    renderer.setRenderTarget(null)
    if(!uniforms.linearOutput.value){
      lens.show(history[current].texture,reconstruct)
      gpu.present()
    }
    info.reconstructed=reconstruct
    info.sample=sample
    info.breeze=breeze
    return history[current]
  }
  // The camera shares framing and aperture sampling across EXR and JPEG.
  // Direct captures and toolbar saves both borrow the history targets.
  // A display refresh while a film tile is mapping would resize its
  // attachment before EXR readback and spoil the remaining exposure.
  async function photo(options){
    if(info.photographing)throw Error('A photograph is already in progress')
    info.photographing=true
    try{
      return await photograph({renderer,gpu,camera,target,history,draw,quality,hdr,lens,uniforms,sky:view.sky},options)
    }finally{
      info.photographing=false
      if(deferredSize!=null){
        const factor=deferredSize
        deferredSize=undefined
        resize(factor)
      }
    }
  }
  const view={renderer,gpu,scene,camera,overview,weather,photo,draw,resize,prepareShadow,invalidate:()=>{valid=false},info,uniforms,samples,animate,meter}
  const windows=windowCapture(view,quality)
  resize()
  let pendingPrograms
  function prime(materials){
    if(pendingPrograms){
      // Uniform reflection is separate from GPU pipeline compilation.
      // Resolve it between batches while the district workers are busy.
      const start=performance.now()
      for(const program of pendingPrograms){
        if(program.program){
          if(program.isReady&&!program.isReady())continue
          program.getUniforms()
        }
        pendingPrograms.delete(program)
        if(performance.now()-start>=6)break
      }
      return
    }
    // Submit the street programs while the district
    // workers are still filling the ring of lower-detail blocks.
    const old=renderer.getRenderTarget()
    const environment=scene.environment
    // Include both leaf tiers and their shadows. The nearest blocks
    // may not contain the same plants as the first reflection capture.
    const street=new T.Group(),shape=new T.PlaneGeometry()
    for(const key of ['treePlane0','treeLamina','treeCrown0','treeBlade','treeNeedles0','treeSpines',
      'treeBush','treeBushBlade','plantDuff','plantChip',
      'treeWood0','treeWoodPlane0','treeFlax0','treePlane1','treeCrown1','treeGarden1','treeBloom0',
      'treeWoodPalm0','treeFlaxPalm0','treeSilver0','treeNeedles1']){
      const m=materials[key]
      if(!m)continue
      for(const layer of [m,m.plantDepth])if(layer){
        const mesh=new T.InstancedMesh(shape,layer,1)
        mesh.setColorAt(0,new T.Color())
        street.add(mesh)
      }
    }
    for(const key of ['archPrint','twine','screenGlass','garden'])if(materials[key])street.add(new T.Mesh(shape,materials[key]))
    // The alpha-tested garden quads use Three's default double-sided
    // depth program, unlike the custom wind-deformed tree shadows.
    const garden=materials.garden
    if(garden)street.add(new T.Mesh(shape,new T.MeshDepthMaterial({
      map:garden.map,alphaTest:garden.alphaTest,side:T.DoubleSide
    })))
    try{
      renderer.setRenderTarget(target)
      scene.environment=blankProbe
      renderer.compile(scene,camera)
      view.compiling=gpu.prewarm?.(scene,hdr)
      renderer.compile(street,camera,scene)
      filter.compileCubemapShader()
      pendingPrograms=new Set(renderer.info.programs)
    }finally{
      scene.environment=environment
      renderer.setRenderTarget(old)
    }
  }
  view.prime=prime
  info.displayHDR=uniforms.extended.value=gpu.hdr
  view.startAtmosphere=opts=>{
    view.climate=new Climate(view,opts)
    view.lighting=celestialLighting(view,sun,skyLight)
    view.sky=createSky(view,quality)
    view.lamps=createLamps(view,quality)
    view.rain=createRain(view,quality)
    view.weatherDirty=true
  }
  view.resetEnvironment=()=>{
    windows.reset()
    nextFace=0
    lastProbe.setScalar(1e8)
    scene.environment=null;reflectedStreet.value=empty
  }
  view.refreshSun=()=>{overview.worldSun.value=null;last.setScalar(9999)}
  return view
}
