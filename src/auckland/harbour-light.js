import * as T from '../../vendor/three/three.module.js'
import {spanSignature} from './span-layout.js'
import {payload} from './archive.js'
import {sunDir} from '../materials.js'
import {bridgeLights} from './night-lamps-landmarks.js'

// A narrow solar view of the entire crossing. A camera-centred
// cascade alone breaks the shadow across the open channel. Its long
// axis follows the truss as projected onto the plane normal to the sun.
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
    }
  }
  bridgeLights(m,kind)
}
