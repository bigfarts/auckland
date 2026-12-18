import * as T from '../../vendor/three/three.module.js'
import {wetGeometry,rainSites} from './rain-common.js'
import {rainCoverGLSL} from './rain-cover.js'
import {coachGLSL,coachCover} from './rain-coach.js'
import {vesselGLSL} from './rain-vessel.js'

// The render camera sees the rain. The road, glass and vehicle reflection
// cameras must not each generate another eye-centred rain volume.
const mainEye=27
const varyings=`
varying vec4 streak;
varying vec4 lens;
varying vec3 dropRay;
varying float clearance;
`
const shader=`
${varyings}
uniform vec2 pixel;
uniform vec2 windVector;
uniform vec2 rainOffset;
uniform vec3 eyeSpeed;
uniform float rainLevel;
uniform float wetness;
uniform float weatherTime;
${rainCoverGLSL}
${coachGLSL}
${vesselGLSL}
attribute vec4 site;
attribute vec4 form;
#ifdef SPLASH
${wetGeometry}
${rainSites}
#endif

void main(){
  // All four vertices of an inactive drop collapse outside the frustum.
  gl_Position=vec4(2.,2.,2.,1.);
  vec3 positionM,velocity;
  float size,exposure,opacity;
  float seed=site.w;
  float box=form.x;
  #ifdef CROWN
    vec2 cell=floor(cameraPosition.xz/impactSpan)+site.xy;
    vec4 hit=rainImpact(cell,weatherTime,rainLevel);
    float life=hit.z/(.049+.029*seed);
    if(hit.w<=.036||life>1.)return;
    vec4 floorMap=textureLod(rainCapture,showerUV(hit.xy),0.);
    vec3 centre=vec3(hit.x,heightAbove(floorMap),hit.y)-cameraPosition;
    if(rainHulls>0){
      vec3 deck=vesselRoof(centre.xz,hit.z);
      if(deck.y>centre.y)centre=vec3(centre.x+deck.x,deck.y,centre.z+deck.z);
    }
    float reach=length(centre);
    if(reach>abs(site.z))return;
    if(rainCars>0&&cabinClearance(centre)<.018)return;
    // An expanding annulus with a ragged raised rim. The crest reaches
    // a few millimetres above the asphalt before folding back down.
    float phase=rainHash(cell)*6.2831853;
    vec2 axis=mat2(cos(phase),sin(phase),-sin(phase),cos(phase))*position.xz;
    float finger=rainHash(cell+position.xz*19.723);
    float arch=4.*life*(1.-life);
    float radius=(.0028+.019*sqrt(life))*(.748+.252*position.y);
    vec2 offset=axis*radius+windVector*(hit.z*.0065);
    float height=.0012+position.y*(.004+.0132*finger*finger)*arch;
    vec3 relative=centre+vec3(offset.x,height,offset.y);
    float limb=abs(dot(axis,centre.xz))/max(.01,reach);
    float brightness=arch*hit.w*(1.-smoothstep(.54,.997,reach/abs(site.z)));
    brightness*=1.-.362*smoothstep(.043,.183,floorMap.b);
    streak=vec4(limb,position.y,brightness,finger);
    dropRay=relative;
    lens=vec4(centre.y/max(.01,reach),0.,0.,0.);
    clearance=1.;
    gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*relative,1.);
  #else
  #ifdef SPLASH
    vec2 cell=floor(cameraPosition.xz/impactSpan)+site.xy;
    // One satellite also provides the last part of the incoming
    // trajectory, ending at the origin of the crown and its ripples.
    float lead=site.z<0.?.081:0.;
    vec4 hit=rainImpact(cell,weatherTime+lead,rainLevel);
    hit.z-=lead;
    if(hit.w<=.025||hit.z>.293)return;
    float ground=showerHeight(showerUV(hit.xy));
    if(rainHulls>0){
      vec3 deck=vesselRoof(hit.xy-cameraPosition.xz,max(hit.z,0.));
      if(deck.y+cameraPosition.y>ground){
        ground=deck.y+cameraPosition.y;
        hit.xy+=deck.xz;
      }
    }
    if(hit.z<0.){
      velocity=vec3(.389*windVector.x,-6.31-1.81*form.y,.389*windVector.y);
      positionM=vec3(hit.x,ground,hit.y)+velocity*hit.z-cameraPosition;
      size=.00172+.00077*form.z;
      exposure=.0118;
      opacity=.169*hit.w*smoothstep(-.081,-.053,hit.z);
    }else{
      float t=hit.z-.004-form.w*.017;
      float vertical=(.491+.819*form.x)*(.77+.29*hit.w);
      if(t<0.||t>vertical*.204)return;
      float a=(seed+rainHash(cell+floor((weatherTime-hit.z)*.831)))*6.2831853;
      vec2 speed=vec2(cos(a),sin(a))*(.161+form.y*.496)+windVector*.011;
      vec2 flow=hit.xy+t*speed;
      float height=t*(vertical-4.905*t);
      positionM=vec3(flow.x,ground+height+.007,flow.y)-cameraPosition;
      velocity=vec3(speed.x,vertical-9.81*t,speed.y);
      size=.00087+form.z*.00191;
      exposure=.009;
      opacity=hit.w*(.164+.153*seed)*(1.-smoothstep(.755,1.,t*4.905/vertical));
    }
    if(dot(positionM,positionM)>site.z*site.z)return;
    opacity*=1.-smoothstep(.6,.93,length(positionM)/abs(site.z));
  #else
    // Atlas terminal velocity for equivalent drop diameter in mm. The
    // small drops follow more of the wind than the heavier drops do.
    float diameter=.615+1.97*form.y*form.y;
    float downward=9.65-10.3*exp(-.6*diameter);
    float drag=.296+.219*(1.-form.y)+.083*seed;
    // Keep enough precision for smooth sub-centimetre motion on long
    // walks. An integral number of cells cross each repeating period.
    downward=floor(downward*512./box+.5)*box/512.;
    drag=floor(drag*16384./box+.5)*box/16384.;
    float phase=weatherTime*(1.61+form.z)+seed*47.1;
    vec2 drift=drag*rainOffset+.052*vec2(sin(phase),cos(phase));
    vec2 current=drag*windVector+.052*(1.61+form.z)*vec2(cos(phase),-sin(phase));
    velocity=vec3(current.x,-downward,current.y);
    // Three nested, independently sampled volumes. Wrapping is radial,
    // outside the fade zone. Drops are world-locked through camera moves.
    vec3 path=vec3(drift.x,-mod(weatherTime,512.)*downward,drift.y);
    positionM=mod(site.xyz*box+path-cameraPosition+box*.5,box)-box*.5;
    float dist=length(positionM);
    if(dist>box*.487||dist<.224||dist<form.w*.517)return;
    float visible=(1.-smoothstep(.383,.484,dist/box))
                   *smoothstep(max(.23,form.w*.524),max(.713,form.w*.882),dist);
    size=diameter*.001;
    exposure=.0101+.0061*seed;
    opacity=visible*mix(.109,.268,seed)*(.343+.657*form.y);
    opacity*=.279+.721*smoothstep(.011,.618,rainLevel);
  #endif
  if(opacity<.0008)return;
  vec3 center=mat3(viewMatrix)*positionM;
  if(center.z>-.181)return;
  float lengthM=max(.078,-center.z);
  vec3 motion=mat3(viewMatrix)*(velocity-eyeSpeed)*exposure;
  vec3 sight=normalize(center);
  vec3 ribbon=motion-sight*dot(motion,sight);
  float blur=max(.00001,length(ribbon));
  vec3 along=blur>.0001?ribbon/blur:vec3(0.,1.,0.);
  vec3 side=normalize(cross(sight,along));
  float pixelM=2.*lengthM*pixel.y/projectionMatrix[1][1];
  float focus=.00171*(1.-smoothstep(.24,2.79,lengthM));
  float halfWidth=.676*size+focus+.687*pixelM;
  vec3 offset=side*(position.x*halfWidth)+(.5*motion+along*halfWidth)*position.y;
  vec3 vertex=center+offset;
  vec3 corner=positionM+transpose(mat3(viewMatrix))*offset;
  vec3 point=cameraPosition+corner;
  vec2 uv=showerUV(point.xz);
  float edge=max(abs(uv.x-.5),abs(uv.y-.5));
  vec4 roof=textureLod(rainCapture,uv,0.);
  clearance=rainBox.z<=0.?1.:point.y-heightAbove(roof);
  // Dense crowns screen direct rain, while larger drips below the
  // leaves still glint after a sustained downpour. Preserve the rain
  // above tree height for an observer looking up or flying overhead.
  float depthM=51.*roof.b;
  float amount=smoothstep(1.46,8.43,depthM)*(1.-smoothstep(.394,.494,edge))*step(.001,rainBox.z);
  float below=amount*(1.-smoothstep(.28,1.,clearance/max(.1,depthM)));
  #ifdef SPLASH
    clearance=1.;
    opacity*=1.-below*(.58-.316*wetness);
  #else
    // Follow the wind back up to the drip edge. Some fine rain can
    // drift beneath a veranda, while its lee is quieter than the road.
    if(edge<.484&&rainBox.z>.001&&clearance> -3.38){
      float rise=clamp(-clearance,.689,2.81);
      vec2 travel=velocity.xz*(rise/-velocity.y);
      vec2 from=uv+travel*vec2(-1.,1.)*rainBox.z;
      float obstacle=showerHeight(from)-point.y;
      if(clearance<0.&&obstacle<0.){
        opacity*=.67*(1.-smoothstep(.61,1.27,length(travel)));
        clearance=.113;
      }else if(clearance>0.){
        // A drop that clears the lip may already have crossed a wall
        // or the high edge of a roof farther up its trajectory. Compare
        // the rain height at both distances, softening the wind shadow.
        float blocked=smoothstep(.591,.896,obstacle);
        vec2 upwind=uv+2.731*(from-uv);
        float margin=max(abs(upwind.x-.5),abs(upwind.y-.5));
        float back=showerHeight(upwind)-point.y;
        float shadow=.888*smoothstep(1.725,2.15,back)*(1.-smoothstep(.418,.495,margin));
        opacity*=1.-.914*max(blocked,shadow);
      }
    }
    float drip=smoothstep(.51,.92,form.y)*wetness;
    opacity*=1.-below*(.834-.416*drip);
    if(rainHulls>0)clearance=min(clearance,corner.y-vesselRoof(corner.xz,0.).y);
  #endif
  if(rainCars>0)clearance=min(clearance,cabinClearance(corner));
  float sampleWeight=min(1.,.84*size/halfWidth);
  #ifdef SPLASH
    opacity*=pow(sampleWeight,.613);
  #else
    opacity*=pow(sampleWeight,.681);
  #endif
  streak=vec4(position.xy,opacity,seed);
  dropRay=positionM;
  lens=vec4(positionM.y/max(.06,length(positionM)),blur,size,halfWidth);
  gl_Position=projectionMatrix*vec4(vertex,1.);
  #endif
}`

const fragment=`
${varyings}
uniform float rainLevel;
uniform float nightLevel;
uniform highp sampler3D dropLight;
uniform vec3 dropCentre;
uniform float lampPower;
uniform vec3 sceneGrade;
void main(){
  if(clearance<-.008)discard;
  float u=streak.x,v=streak.y,seed=streak.w;
  #ifdef CROWN
  float filament=smoothstep(.021,.55,v)*(.127+.451*smoothstep(.476,1.,v));
  float attenuation=(.931-.364*u)*(.329+.756*seed);
  #else
  // A motion-integrated line with a defocused cross section. The
  // refracted highlights occupy bands along the drop's shutter path.
  float fade=clamp(2.7*lens.w/max(.0001,lens.y+2.*lens.w),.121,.893);
  float filament=exp2(-4.87*u*u)*(1.-smoothstep(1.-fade,1.,abs(v)));
  float bright=sin((seed+.446)*v*8.2+seed*27.);
  float caustic=pow(max(0.,bright),6.);
  float attenuation=.651+.248*bright+.44*caustic;
  #endif
  vec3 colour=mix(vec3(.723,.831,.899),vec3(.983,1.024,1.046),seed);
  // Sky pixels arrive at the display with their physical luminance
  // already applied. Avoid glowing daylight streaks above the horizon.
  vec3 sky=mix(vec3(1.),sceneGrade,smoothstep(.018,.254,lens.x)*nightLevel);
  colour*=sky;
  #ifdef SPLASH
    colour*=1.647;
    attenuation+=.128;
  #endif
  // A drop passing in front of a distant sign receives the light
  // around its own trajectory, even during a fast turn or tiled still.
  if(lampPower>.001){
    vec3 at=.5+(cameraPosition-dropCentre+dropRay)*vec3(1./70.,1./26.,1./70.);
    float fade=(1.-smoothstep(18.,28.,length(dropRay)))*(1.-smoothstep(6.,9.,abs(dropRay.y)));
    vec3 glow=textureLod(dropLight,at,0.).rgb*(.6*lampPower*fade);
    colour+=glow*(.461+.72*seed)*sky/max(sceneGrade,vec3(.019));
  }
  float alpha=streak.z*filament*attenuation;
  alpha*=smoothstep(-.008,.018,clearance);
  gl_FragColor=vec4(colour,clamp(alpha,0.,.57));
}`

function streaks(view,uniforms,count,grid=0,crown=false){
  let state=grid?3223157:7852173
  const random=()=>{
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return state/4294967296
  }
  const sites=new Float32Array(4*count)
  const form=new Float32Array(4*count)
  for(let i=0;i<count;i++){
    const a=i*4
    if(grid){
      const j=i%(grid*grid)
      sites[a]=j%grid-(grid>>1)
      sites[a+1]=Math.floor(j/grid)-(grid>>1)
      sites[a+2]=grid*(i<grid*grid?-.186:.186)
      form[a]=random()
      form[a+3]=random()
    }else{
      sites[a]=random()
      sites[a+1]=random()
      sites[a+2]=random()
      const shell=random()
      form[a]=shell<.287?7.68:shell<.719?24.75:66.21
      form[a+3]=shell<.287?0:shell<.719?4.21:13.65
    }
    sites[a+3]=random()
    form[a+1]=random()
    form[a+2]=random()
  }
  const geometry=new T.InstancedBufferGeometry()
  const defines=grid?{SPLASH:1}:{}
  if(crown){
    defines.CROWN=1
    const ring=[],indices=[],sides=13
    for(let j=0;j<sides;j++){
      const x=Math.cos(j*2*Math.PI/sides),z=Math.sin(j*2*Math.PI/sides)
      ring.push(x,0,z,x,1,z)
      const a=2*j,b=2*((j+1)%sides)
      indices.push(a,b,a+1,b,b+1,a+1)
    }
    geometry.setIndex(indices)
    geometry.setAttribute('position',new T.Float32BufferAttribute(ring,3))
  }else{
    geometry.setIndex([0,1,2,0,2,3])
    geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  }
  geometry.setAttribute('site',new T.InstancedBufferAttribute(sites,4))
  geometry.setAttribute('form',new T.InstancedBufferAttribute(form,4))
  geometry.instanceCount=count
  const material=new T.ShaderMaterial({
    uniforms,defines,vertexShader:shader,fragmentShader:fragment,
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    // Blend radiance, leaving the actual receiver's motion and material
    // tags in the HDR target intact for temporal and wet-surface passes.
    blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor
  })
  const node=new T.Mesh(geometry,material)
  node.name=crown?'Auckland splash crowns':grid?'Auckland splash droplets':'Auckland rainfall'
  node.frustumCulled=false
  node.layers.set(mainEye)
  node.renderOrder=470
  node.visible=false
  view.scene.add(node)
  return node
}

export function precipitation(view,quality,cover){
  const {weather,uniforms,camera,info}=view
  const velocity={value:new T.Vector3()},previous=new T.Vector3(),step=new T.Vector3()
  const drift=new T.Vector2()
  const coaches=coachCover()
  const sources={...weather,...cover,...coaches.uniforms,eyeSpeed:velocity,rainOffset:{value:drift},pixel:uniforms.pixel,
    dropCentre:uniforms.dropCentre,dropLight:uniforms.dropLight,lampPower:uniforms.lampPower}
  const count=[12000,36000,63000][quality]
  const size=[31,51,63][quality]
  const splashCount=size*size*[2,3,4][quality]
  const rim=[15,25,31][quality]
  let drops,impacts,crowns,last=-1
  const wrap=x=>x-16384*Math.round(x/16384)
  function update(enabled){
    const t=weather.weatherTime.value
    if(!enabled){
      if(drops)drops.visible=impacts.visible=crowns.visible=false
      velocity.value.setScalar(0)
      info.drops=0
      last=-1
      return
    }
    if(!drops){
      camera.layers.enable(mainEye)
      drops=streaks(view,sources,count)
      impacts=streaks(view,sources,splashCount,size)
      crowns=streaks(view,sources,rim*rim,rim,true)
    }
    const d=t-last
    // Accelerated clocks move the weather systems. Nearby drops and
    // their shutter streaks still travel with the physical local wind.
    if(last>=0&&d>0){
      drift.addScaledVector(weather.windVector.value,d)
      drift.set(wrap(drift.x),wrap(drift.y))
    }
    if(last>=0&&d>0&&d<.24){
      step.subVectors(camera.position,previous).multiplyScalar(1/d)
      if(step.lengthSq()>16900)step.setScalar(0)
      velocity.value.lerp(step.clampLength(0,16),1-Math.exp(-d*13.91))
    }else velocity.value.setScalar(0)
    previous.copy(camera.position)
    last=t
    const trains=view.region?.trains
    coaches.update(trains?.fleet,camera.position)
    // Inside a cab or saloon, glaze over the exterior rain. On land it
    // is in front of the windows and must still pass over the glass.
    const inside=trains?.aboard||info.rainCabin>.32
    drops.renderOrder=impacts.renderOrder=crowns.renderOrder=inside?-1:470
    drops.visible=true
    impacts.visible=(view.region?.flyHeight||0)<14
    crowns.visible=(view.region?.flyHeight||0)<6
    const amount=weather.rainLevel.value
    drops.geometry.instanceCount=info.drops=Math.ceil(count*Math.pow(amount,.681))
    impacts.geometry.instanceCount=size*size*Math.ceil(splashCount/(size*size)*Math.sqrt(amount))
  }
  return {update}
}
