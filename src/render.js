import * as T from '../vendor/three/three.module.js'
import {FullScreenQuad} from '../vendor/three/Pass.js'
import {solarAperture,sunlightGlare} from './auckland/sun-glare.js'
import {fallenLeavesVisible} from './auckland/canopy-calendar.js'
import {Climate} from './auckland/climate.js'
import {climateLight,celestialLighting} from './auckland/weather-light.js'
import {weatherUniforms,weatherGLSL} from './auckland/weather-uniforms.js'
import {createSky} from './auckland/sky-weather.js'
import {createRain,rainGLSL} from './auckland/rain.js'
import {nightPass,createLamps} from './auckland/night-lamps.js'
import {cloudGLSL} from './auckland/cloud-screen.js'
import {exposureMeter,exposureRange} from './exposure.js'
import {photograph} from './photograph.js'
import {optics,temporalGLSL,filmCurve,reconstruction} from './resolve.js'
import {streetCapture,probeOrigin} from './reflections.js'
import {V} from './mesh.js'
import {sunDir,reflectedStreet,advanceWind} from './materials.js'

// HDR scene → depth-based contact shadows and aerial perspective → film curve.
// Reconstruct positions using the projection rather than a second normals pass.
const process=`
varying vec2 uv0;
uniform sampler2D frame;
uniform sampler2D depth;
uniform sampler2D previous;
uniform sampler2D highlights;
uniform highp sampler2DShadow canopy;
uniform highp sampler2DShadow districtSun;
uniform mat4 viewToDistrict;
uniform float history;
uniform float sampleOffset;
uniform bool travelFrame;
uniform bool reconstruct;
uniform mat4 viewToSun;
uniform vec2 pixel;
uniform vec2 span;
uniform vec4 region;
uniform vec2 clip;
uniform float exposure;
uniform sampler2D exposureValue;
uniform bool linearOutput;
uniform vec3 light;
float zAt(vec2 uv){
  float d=texture2D(depth,uv).r;
  // Preserve the far plane exactly. Subtracting a 72 mm near clip
  // from 19.7 km in float32 otherwise places the sky inside the haze.
  return clip.x*clip.y/(clip.y*(1.-d)+d*clip.x);
}
vec3 positionAt(vec2 uv){return vec3((uv*region.zw+region.xy-.5)*span,1.)*zAt(uv);}
float noise(vec2 xy){return fract(52.982*fract(dot(xy,vec2(.06711,.005837))));}
float ao(vec3 p,float angle){
  vec3 a=positionAt(uv0+vec2(pixel.x,0.))-p,b=p-positionAt(uv0-vec2(pixel.x,0.));
  vec3 c=positionAt(uv0+vec2(0.,pixel.y))-p,d=p-positionAt(uv0-vec2(0.,pixel.y));
  vec3 normal=normalize(cross(abs(c.z)<abs(d.z)?c:d,abs(a.z)<abs(b.z)?a:b));
  vec2 radius=1./(span*region.zw)*min(.19,.86/p.z);
  if(linearOutput&&region.z<1.)radius*=min(1.,134./max(.01,radius.x/pixel.x));
  if(linearOutput&&region.w<1.)radius*=min(1.,134./max(.01,radius.y/pixel.y));
  vec2 v=vec2(cos(angle),sin(angle));
  float occ=0.;
  int taps=travelFrame?max(4,SAMPLES/2):SAMPLES;
  for(int i=0;i<taps;i++){
    float r=(float(i)+.5)/float(taps);
    vec3 delta=positionAt(uv0+v*radius*(.075+.925*r*r))-p;
    float len=length(delta);
    occ+=max(dot(normal,delta)/(len+.0001)-.098,0.)*(1.-smoothstep(.04,1.03,len));
    v=mat2(-.73737,.67549,-.67549,-.73737)*v;
  }
  return clamp(1.-(3.1/float(taps))*occ,.27,1.);
}
${filmCurve}
${temporalGLSL}
${cloudGLSL}
${weatherGLSL}
${climateLight}
${sunlightGlare}
${rainGLSL}
${nightPass}
void main(){
  vec3 p=positionAt(uv0);
  float n=fract(noise(gl_FragCoord.xy+round(region.xy/(region.zw*pixel)))+sampleOffset);
  vec4 shadedPixel=texture2D(frame,uv0);
  vec3 incoming=shadedPixel.rgb;
  if(any(isnan(incoming))||any(isinf(incoming)))incoming=vec3(0.);
  float visibility=1.;
  if(p.z<65.)visibility=mix(ao(p,n*6.28318),1.,smoothstep(27.,65.,p.z));
  if(isnan(visibility)||isinf(visibility))visibility=1.;
  vec3 ray=normalize(p);
  float sunlight=max(dot(ray,light),0.);
  float reach=length(p);
  // Clear maritime air. Keep a long extinction length in the first
  // kilometres, then lose contrast into blue air at the distant ranges.
  // The solar side has an additional, strongly forward-scattering veil.
  float optical=.000022*min(160.,reach)+.0000196*clamp(reach-160.,0.,3070.)+
                .0000604*max(0.,reach-3230.);
  float haze=p.z<clip.y*.999&&weatherMode<.5?1.-exp(-optical):0.;
  float horizon=smoothstep(10550.,19850.,reach);
  float aureole=.082*pow(sunlight,4.)+.534*pow(sunlight,14.);
  visibility*=1.-haze;
  vec3 inscatter=mix(vec3(.099,.192,.353),vec3(.56,.699,.963),horizon);
  vec3 veil=(inscatter+vec3(1.,.927,.845)*aureole)*haze;
  // March the finite sunlit portion of the view ray in shadow space.
  // Jitter prevents banding. Resting views integrate more samples over time.
  #if SAMPLES > 6
    // The live weather sky replaces the veil outright below.
    if(weatherMode<=.5||p.z<clip.y*.999){
      float lengthM=min(reach,43.);
      vec3 origin=viewToSun[3].xyz;
      vec3 delta=mat3(viewToSun)*(ray*vec3(1.,1.,-1.))*lengthM;
      vec3 wideOrigin=viewToDistrict[3].xyz;
      vec3 wideDelta=mat3(viewToDistrict)*(ray*vec3(1.,1.,-1.))*lengthM;
      float scattered=0.;
      int steps=travelFrame?4:12;
      for(int i=0;i<steps;i++){
        float u=(float(i)+n)/float(steps);
        // Stay inside the near frustum for all camera positions on the
        // snapped grid, including just before a shadow-map refresh.
        if(lengthM*u<24.5)scattered+=texture(canopy,origin+delta*u);
        else scattered+=texture(districtSun,wideOrigin+wideDelta*u);
      }
      // Average visibility before integrating over metres. Summing the
      // samples directly would change the veil and exposure with motion.
      scattered*=1./float(steps);
      veil+=vec3(1.,.91,.66)*(.000056*lengthM*scattered)*(.48+4.5*pow(sunlight,6.));
    }
  #endif
  // The low-frequency aerial survey already includes diffuse daylight.
  // Restore the contrast in sheltered far surfaces without clipping the
  // linear, high-luminance sky or altering the calibrated street exposure.
  float diffuse=dot(incoming,vec3(.222,.671,.107));
  float reachGrade=smoothstep(497.,1640.,reach)*(1.-smoothstep(7200.,14300.,reach));
  float contrast=mix(.704,.926,smoothstep(.187,.775,diffuse));
  visibility*=mix(1.,contrast,reachGrade);
  vec3 sourceGain=vec3(1.);
  if(weatherMode>.5){
    if(p.z<clip.y*.999){
      vec3 point=(eyeToWorld*vec4(p.xy,-p.z,1.)).xyz;
      if(abs(shadedPixel.a-.775)>.029){
        sourceGain=sceneGrade*localCloudShade(point,reach,diffuse);
        incoming*=sourceGain;
      }
      if(wetness>.001)incoming=wetSurface(incoming,p,shadedPixel.a,n);
      maritimeAir(p,reach,sunlight,visibility,veil);
    }else veil=vec3(0.);
    veil+=veilingLight(ray,reach);
    incoming+=lampLight(uv0,p,incoming);
  }else if(shadowGain>0.&&reach>145.&&p.z<clip.y*.999){
    incoming*=cloudTransmission(p,reach,diffuse);
  }
  if(stationGloss&&abs(shadedPixel.a-.28125)<.006)incoming=stoneSurface(incoming,p,n);
  vec3 col=incoming*visibility+veil;
  if(!linearOutput){
    #if SAMPLES > 6
      float lod=clamp(log2(1./(pixel.y*1080.)),-.5,2.);
      vec3 lightSpill=
        .51*textureLod(highlights,uv0,1.1+lod).rgb+
        .31*textureLod(highlights,uv0,2.8+lod).rgb+
        .18*textureLod(highlights,uv0,4.9+lod).rgb;
      veil+=.0167*lightSpill*mix(sceneGrade,vec3(1.),smoothstep(.998,.999,p.z/clip.y));
    #endif
    vec2 corner=uv0-.5;
    vec3 gain=exposure*texture2D(exposureValue,vec2(.5)).r*${exposureRange}.0*
              (1.-.215*dot(corner,corner))*vec3(1.036,.995,.991);
    col=display((incoming*visibility+veil)*gain);
    if(moving&&!reconstruct&&shadedPixel.a>.2){
      // Apply the same local sky attenuation to the neighbourhood
      // bounds, avoiding a daylight fringe around moving night edges.
      vec3 extra=(incoming-shadedPixel.rgb*sourceGain)*visibility;
      col=accumulate(p,col,gain*visibility*sourceGain,(veil+extra)*gain);
    }
    col+=(n-.5)*.009;
  }
  if(any(isnan(col))||any(isinf(col)))col=vec3(0.);
  float depthCode=linearOutput?1.:packDistance(p.z);
  if(reconstruct&&shadedPixel.a<=.2)depthCode=0.;
  if(history>0.){
    vec4 prior=texture2D(previous,uv0);
    float hold=history;
    // A still camera can look through several moving layers of leaves.
    // Shorten the exposure where a close blade changes colour or reveals
    // the next spray. Retain full sampling on calm days and film tiles.
    if(!linearOutput&&weatherMode>.5&&reach<16.&&abs(shadedPixel.a-.6875)<.011){
      float flex=smoothstep(.73,18.,dot(windVector,windVector));
      float shift=smoothstep(.091,.231,reach)*(1.-smoothstep(3.5,16.,reach));
      float delta=dot(abs(prior.rgb-col),vec3(.238,.632,.13));
      float change=smoothstep(.037,.157,delta);
      float layer=smoothstep(.004,.031,abs(prior.a-depthCode));
      float edge=(1.-smoothstep(.517,1.13,reach))*smoothstep(.012,.093,delta);
      hold*=1.-shift*flex*max(.262+.384*change+.163*layer,.927*edge);
    }
    col=mix(col,prior.rgb,hold);
  }
  gl_FragColor=vec4(col,depthCode);
}`
export function rendererFor(canvas,quality){
  const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false,alpha:false})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(63,1,.072,19700)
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
  // Angular radius of the solar disc in near-shadow UV per metre.
  const solarDisc={value:new T.Vector3(quality?.00465/(2*extent):0,4.1/194,0)}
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
    renderer.setRenderTarget(sink)
    renderer.render(scene,emptyView)
    renderer.setRenderTarget(null)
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
  const meter=exposureMeter(renderer,target,uniforms.exposureValue,weather)
  const post=new FullScreenQuad(new T.ShaderMaterial({
    uniforms,defines:{SAMPLES:[6,12,16][quality]},depthWrite:false,depthTest:false,
    vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:process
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
  const info={hdr}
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
  function resize(factor=1){
    const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
    const dpr=Math.min(window.devicePixelRatio,[1.65,1.65,2][quality],Math.sqrt([1.5e6,3.8e6,8.3e6][quality]/(w*h)))*factor
    const W=Math.max(1,Math.round(w*dpr)),H=Math.max(1,Math.round(h*dpr))
    valid=false
    renderer.setSize(W,H,false)
    travelTicks=0
    workingSize(W,H)
    view.presentation?.resize()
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
      solarDisc.value.y=4.1/(depth-sun.shadow.camera.near)
      if(sun.shadow.camera.far!==depth){
        sun.shadow.camera.far=depth
        sun.shadow.camera.updateProjectionMatrix()
        sun.shadow.bias=-.000019
      }
      sun.position.copy(sun.target.position).addScaledVector(sunDir,340)
      renderer.shadowMap.needsUpdate=true
    }
    updateProbe(p,altitude>42?79:quality===2?11:quality?16:25,film||!dt)
    view.reflectSea?.(sample,breeze,film)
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
      view.presentation?.present()
    }
    info.reconstructed=reconstruct
    info.sample=sample
    info.breeze=breeze
    return history[current]
  }
  // The camera shares framing and aperture sampling across EXR and JPEG.
  const photo=options=>photograph({renderer,camera,target,history,draw,quality,hdr,lens,uniforms,sky:view.sky},options)
  const view={renderer,scene,camera,overview,weather,photo,draw,resize,prepareShadow,invalidate:()=>{valid=false},info,uniforms,samples,animate,meter}
  resize()
  let pendingPrograms
  function prime(materials){
    if(pendingPrograms){
      // Three queries uniforms lazily on first use. Doing so mid-frame
      // synchronizes the CPU with all preceding draws. Resolve linked
      // programs between batches, while the workers fill in the city.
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
      renderer.compile(street,camera,scene)
      filter.compileCubemapShader()
      pendingPrograms=new Set(renderer.info.programs)
    }finally{
      scene.environment=environment
      renderer.setRenderTarget(old)
    }
  }
  view.prime=prime
  view.startAtmosphere=opts=>{
    view.climate=new Climate(view,opts)
    view.lighting=celestialLighting(view,sun,skyLight)
    view.sky=createSky(view,quality)
    view.lamps=createLamps(view,quality)
    view.rain=createRain(view,quality)
    view.weatherDirty=true
  }
  view.resetEnvironment=()=>{
    nextFace=0
    lastProbe.setScalar(1e8)
    scene.environment=null;reflectedStreet.value=empty
  }
  view.refreshSun=()=>{overview.worldSun.value=null;last.setScalar(9999)}
  return view
}
