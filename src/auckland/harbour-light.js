import * as T from '../../vendor/three/three.module.js'
import {spanSignature} from './span-layout.js'
import {payload} from './archive.js'
import {sunDir} from '../materials.js'
import {bridgeLights} from './night-lamps-landmarks.js'

// A narrow solar view of the entire crossing. A camera-centred
// cascade alone breaks the shadow across the open channel. Its long
// axis follows the truss as projected onto the plane normal to the sun.
export const spanShadow=`
uniform highp sampler2DShadow spanDepth;
uniform mat4 spanClip;
uniform float spanTexel;
float crossingBeam(vec3 pos,vec3 normal){
  if(spanTexel==0.)return 1.;
  vec3 q=(spanClip*vec4(pos+normal*spanTexel*.764,1.)).xyz;
  if(any(greaterThan(abs(q-.5),vec3(.498))))return 1.;
  q.z-=spanTexel*.000626;
  vec2 a=vec2(.553,.243)/vec2(textureSize(spanDepth,0));
  vec2 b=vec2(-.243,.553)/vec2(textureSize(spanDepth,0));
  return .25*(texture(spanDepth,q+vec3(a,0.))+texture(spanDepth,q-vec3(a,0.))
             +texture(spanDepth,q+vec3(b,0.))+texture(spanDepth,q-vec3(b,0.)));
}`
export function spanSun(view,quality){
  const u=view.spanLight={spanReady:{value:false},spanDepth:{value:null},spanClip:{value:new T.Matrix4()},spanTexel:{value:0}}
  return bridge=>{
    const {renderer}=view
    const w=Math.min(renderer.capabilities.maxTextureSize,[2048,4096,8192][quality])
    const h=Math.ceil(w/9)
    const cam=new T.OrthographicCamera(-842,842,94,-94,1,1173)
    const along=new T.Vector3(0,0,-1).applyQuaternion(bridge.quaternion)
    const target=bridge.localToWorld(new T.Vector3(-16.5,31,-797))
    const scene=new T.Scene()
    const depth=new T.DepthTexture(w,h,T.UnsignedIntType)
    depth.compareFunction=T.LessEqualCompare
    depth.minFilter=depth.magFilter=T.LinearFilter
    const rt=new T.WebGLRenderTarget(w,h,{depthTexture:depth,format:T.RedFormat})
    const opaque=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})
    scene.position.copy(bridge.position)
    scene.quaternion.copy(bridge.quaternion)
    for(const n of bridge.children){
      if(!n.castShadow||n.material.transparent||n.userData.limit<500)continue
      const mesh=new T.Mesh(n.geometry,opaque)
      mesh.matrixAutoUpdate=false
      scene.add(mesh)
    }
    // A low winter sun can look along the entire truss. Widen the
    // depth interval to retain the far approach and its shadow on water.
    const axis=new T.Vector3()
    view.refreshSpan=()=>{
      if(axis.equals(sunDir))return
      if(u.spanDepth.value&&view.camera.position.distanceToSquared(target)>6400**2)return
      axis.copy(sunDir)
      const depth=Math.max(585,174+Math.abs(along.dot(axis))*848)
      cam.up.crossVectors(axis,along).normalize()
      cam.position.copy(target).addScaledVector(axis,depth)
      cam.far=2*depth+3
      cam.updateProjectionMatrix()
      cam.lookAt(target)
      cam.updateMatrixWorld()
      const previous=renderer.getRenderTarget()
      const update=renderer.shadowMap.needsUpdate
      try{
        renderer.shadowMap.needsUpdate=false
        renderer.setRenderTarget(rt)
        renderer.render(scene,cam)
      }finally{
        renderer.setRenderTarget(previous)
        renderer.shadowMap.needsUpdate=update
      }
      u.spanClip.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1)
        .multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse)
      u.spanDepth.value=depthTexture
      u.spanTexel.value=1684/w
    }
    const depthTexture=depth
    view.refreshSpan()
    return rt
  }
}

// The paint and concrete receive most of their skylight from the sides.
// Darken the underside and bring up the green-blue bounce off the sea.
// These terms use the coordinates of the crossing, even in reflections.
const localLight=`
  float chain=-spanPoint.z;
  float db=abs(chain-792.1);
  float road=db<122.?46.26-.05*db*db/244.:43.21-.05*(db-122.);
  float below=road-spanPoint.y;
  float rim=abs(spanPoint.x);
  float centre=1.-smoothstep(6.,18.,rim);
  float shade=smoothstep(.16,1.28,below)*(1.-smoothstep(4.,31.,below));
  float ambient=(1.-shade*(.355+.371*centre))*(.975-.23*centre*smoothstep(-.1,3.,below));
  vec3 bounce=vec3(.016,.048,.051)*smoothstep(.4,3.,below)*(1.-smoothstep(2.,34.,spanPoint.y));
  reflectedLight.indirectDiffuse=reflectedLight.indirectDiffuse*ambient*vec3(.85,.95,1.012)+diffuseColor.rgb*bounce;
  float viewRange=length(vViewPosition);
  float distant=smoothstep(62.,240.,viewRange);
  if(spanReady){
    // The four channels hold square-root encoded RGB irradiance and
    // solar visibility. Resolve shadow edges in screen space up close.
    vec3 incoming=1.21*spanIrradiance.rgb*spanIrradiance.rgb;
    float access=mix(spanIrradiance.a,1.,spanClimate);
    // Indirect light from the two sides of an exposed member stays cool
    // even where a sample at its end falls inside a connection plate.
    vec3 indirect=incoming*mix(vec3(1.09,1.126,1.189),vec3(.907,.991,1.062),distant);
    indirect+=mix(vec3(.037,.045,.057),vec3(.008,.011,.015),distant);
    reflectedLight.indirectDiffuse=diffuseColor.rgb*indirect;
    reflectedLight.indirectSpecular*=clamp(.062+2.59*incoming.g,.09,.94);
    reflectedLight.directDiffuse*=mix(.914+.086*access,.592+.356*access,distant);
    reflectedLight.directSpecular*=.518+.41*access;
  }
  // The low-angle light reaching the vertical webs is markedly lower
  // than the top flanges and the bright road. Keep the exposed edges,
  // while retaining the blue-black silhouette of the sheltered steel.
  vec3 spanNormal=transpose(mat3(viewMatrix))*normal;
  float edgeLight=smoothstep(.23,.947,spanNormal.y);
  float frontLight=smoothstep(.075,.57,dot(spanNormal,solarAxis));
  float elevation=max(edgeLight,frontLight*.79);
  float web=mix(.447,.828,elevation);
  float occlusion=mix(.284,.622,elevation);
  #ifdef CROSSING_CONCRETE
    float skirt=smoothstep(1.,14.,spanPoint.y);
    web=mix(.156,.718,elevation)*mix(.681,1.,skirt);
    occlusion=mix(.148,.555,elevation)*mix(.562,1.,skirt);
    reflectedLight.indirectDiffuse*=vec3(.782,.936,.997);
  #elif defined(CROSSING_ROAD)
    web=.939;
    occlusion=.721;
    reflectedLight.directDiffuse*=mix(vec3(1.),vec3(1.197,1.038,.942),distant);
  #endif
  // The static photograph has a near-overhead emitter. A low sun
  // reaches between the truss chords and illuminates the sides of
  // the piers. Retain the ambient occlusion from the traced samples,
  // with indirect light reflected from the open water under the span.
  if(spanClimate>.5){
    float low=1.-smoothstep(.095,.647,solarAxis.y);
    float openWater=smoothstep(3.,23.,below);
    float side=1.-.93*abs(spanNormal.y);
    float skyAccess=.32+.68*sqrt(clamp(2.02*dot(spanIrradiance.rgb,spanIrradiance.rgb),0.,1.));
    web=mix(web,1.,mix(.475,.926,low));
    occlusion=mix(occlusion,.907,.67+low*.242);
    vec3 spill=vec3(.179,.217,.247)*side*(.342+.658*openWater);
    #ifdef CROSSING_CONCRETE
      spill*=1.47;
      spill+=vec3(.163,.131,.077)*low*(.26+.74*frontLight);
    #endif
    reflectedLight.indirectDiffuse+=spill*diffuseColor.rgb*skyAccess;
    reflectedLight.directDiffuse*=1.+low*.382*side;
    // Near the horizon the narrow direct light underestimates the bright
    // sky flanking the sun and its image on the sea. Each visible face
    // receives a different part of these two broad sources.
    float dawn=(1.-smoothstep(.032,.248,spanSource.y))*smoothstep(-.023,.013,spanSource.y);
    dawn*=1.-smoothstep(.433,.873,spanCloud);
    float exposed=pow(smoothstep(-.823,.632,dot(spanNormal,spanSource)),1.38);
    float tidal=smoothstep(.27,3.44,spanPoint.y);
    float litChannel=smoothstep(4.,26.,below);
    vec3 bounceLow=vec3(1.,.593,.112)*dawn*(.069+exposed*.931);
    #ifdef CROSSING_CONCRETE
      bounceLow*=mix(.121,1.09,tidal)*mix(.344,1.058,litChannel)*side;
      reflectedLight.indirectDiffuse+=bounceLow*sqrt(diffuseColor.rgb)*skyAccess;
      reflectedLight.indirectDiffuse+=vec3(.074,.082,.101)*skyAccess*tidal*diffuseColor.rgb;
    #else
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*(.435*bounceLow+.12*dawn)*skyAccess;
      float polished=pow(max(.0,dot(spanNormal,normalize(spanSource+normalize(transpose(mat3(viewMatrix))*vViewPosition)))),12.);
      reflectedLight.directSpecular+=vec3(.854,.647,.316)*polished*dawn*skyAccess;
    #endif
  }
  reflectedLight.directDiffuse*=mix(1.,web,distant);
  reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(.87,.965,1.)*occlusion,distant);
  #ifdef CROSSING_CONCRETE
    reflectedLight.indirectSpecular*=1.-.812*distant;
  #else
    reflectedLight.indirectSpecular*=1.-.542*distant;
  #endif
  reflectedLight.directSpecular*=1.-.322*distant;
  #ifdef CROSSING_TARMAC
    // The lamp pass uses the linear image as its diffuse response. At
    // night retain the epoxy wear, tyre paths and fine stone texture,
    // without projecting the moon's truss shadow into every LED beam.
    if(spanNight>.174){
      float afterglow=smoothstep(.174,.871,spanNight);
      float cover=clamp(dot(spanIrradiance.rgb,vec3(.462,1.47,.207)),0.,1.);
      vec3 mineral=diffuseColor.rgb*vec3(.614,.628,.651)*(.873+.127*cover);
      reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,mineral,afterglow);
      reflectedLight.directDiffuse*=1.-.961*afterglow;
      reflectedLight.directSpecular*=1.-.908*afterglow;
      reflectedLight.indirectSpecular*=1.-.874*afterglow;
    }
  #endif
`
const steelFinish=`
  vec3 site=spanPoint;
  float depth=abs(abs(site.x)-16.45);
  float runs=riverNoise(vec2(site.z*4.24+site.x*.774,site.y*.24));
  float oxide=riverNoise(site.xz*1.36+site.y*.76);
  float grime=smoothstep(.49,.932,runs*.764+oxide*.34);
  float line=fract((-site.z+2.4)/12.192);
  float pixel=min(.5,fwidth(site.z)/12.192);
  float joint=(1.-smoothstep(.002,.005+pixel,min(line,1.-line)))*(1.-smoothstep(.0,.049,pixel));
  diffuseColor.rgb*=mix(vec3(.94,.956,.961),vec3(.627,.534,.451),grime*.627);
  diffuseColor.rgb*=1.-.31*joint*(1.-smoothstep(.115,.49,depth));
`
const pierLight=`
  vec3 q=spanPoint;
  float v=q.y;
  float u=q.x+.463*q.z;
  float salt=riverNoise(q.xz*1.74+v*.186);
  float wet=1.-smoothstep(1.29,1.71,v+.37*(salt-.4));
  float tidal=1.-smoothstep(.37,1.05,v+.29*salt);
  float seam=abs(fract((v+.34)*.785)-.5);
  float joint=1.-smoothstep(.002,.017+fwidth(v)*.41,seam);
  float fine=riverNoise(q.xz*vec2(3.72,4.33)+vec2(1.,.2)*v*.043);
  float rain=.66*riverNoise(vec2(u*3.22,v*.134))+.34*riverNoise(vec2(u*10.,v*.489));
  float drip=smoothstep(.612,.854,rain)*smoothstep(1.47,7.5,v);
  diffuseColor.rgb*=mix(vec3(.757,.732,.687),vec3(.289,.202,.127),wet)*
     (1.-.53*tidal)*(.867+.173*salt+.072*fine)*(1.-.271*drip);
  diffuseColor.rgb*=1.-.195*joint*(1.-smoothstep(.015,.34,fwidth(v)));
`
const noise=`
float riverHash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.113,.125,.109));
  q+=dot(q,q.yzx+13.877);
  return fract((q.x+q.z)*q.y);
}
float riverNoise(vec2 p){
  vec2 f=fract(p),i=floor(p);
  f=f*f*(3.-2.*f);
  return mix(mix(riverHash(i),riverHash(i+vec2(1,0)),f.x),
             mix(riverHash(i+vec2(0,1)),riverHash(i+1.),f.x),f.y);
}`
export async function crossingTransport(view,group){
  const data=await payload('iron')
  const header=new DataView(data.buffer,data.byteOffset,8)
  const n=group.children.reduce((n,node)=>n+node.geometry.attributes.position.count,0)
  if(header.getUint32(0,true)!==0x31424841||header.getUint32(4,true)!==spanSignature(group)||data.byteLength!==8+4*n)
    throw Error('Harbour light transport does not match this crossing')
  let start=8
  for(const node of group.children){
    const g=node.geometry,end=start+4*g.attributes.position.count
    if(node.material.userData.span){
      g.setAttribute('transfer',new T.BufferAttribute(data.subarray(start,end),4,true))
    }
    start=end
  }
  view.info.bridgeSamples=n
  view.spanLight.spanReady.value=true
  if(view.region)view.region.worldChanged=true
  view.invalidate()
}

export function lightCrossing(m,u,kind){
  m.userData.span=true
  m.defaultAttributeValues={transfer:[0,0,0,1]}
  const hook=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+' crossing '+kind
  m.onBeforeCompile=(s,r)=>{
    hook.call(m,s,r)
    Object.assign(s.uniforms,u)
    s.uniforms.spanClimate=s.uniforms.weatherMode||{value:0}
    s.uniforms.spanSource=s.uniforms.sunVector||{value:sunDir}
    s.uniforms.spanCloud=s.uniforms.cloudCover||{value:0}
    if(kind==='concrete')s.defines={...s.defines,CROSSING_CONCRETE:1}
    else if(kind==='coating')s.defines={...s.defines,CROSSING_ROAD:1}
    if(kind==='coating'&&s.uniforms.stoneGrain){
      s.defines.CROSSING_TARMAC=1
      s.uniforms.spanNight=s.uniforms.nightLevel||{value:0}
      s.fragmentShader='uniform float spanNight;\n'+s.fragmentShader
    }
    s.vertexShader='attribute vec4 transfer; varying vec4 spanIrradiance; varying vec3 spanPoint;\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nspanPoint=position;spanIrradiance=transfer;')
    s.fragmentShader='uniform vec3 spanSource; uniform float spanCloud; uniform float spanClimate; uniform bool spanReady; varying vec4 spanIrradiance; varying vec3 spanPoint;\n'+spanShadow+'\n'+noise+'\n'+s.fragmentShader
      .replace('if(bound>=.5)return 1.;',`float farBeam=crossingBeam(districtPosition(),n*sign(ns));
        if(bound>=.5)return farBeam;`)
      .replace('mix(shaded,1.,smoothstep(.467,.498,bound))','mix(shaded,farBeam,smoothstep(.415,.488,bound))')
      .replace('#include <color_fragment>','#include <color_fragment>\n'+(kind==='concrete'?pierLight:kind==='steel'?steelFinish:''))
      .replace('#include <aomap_fragment>',localLight+'\n#include <aomap_fragment>')
  }
  bridgeLights(m,kind)
}
