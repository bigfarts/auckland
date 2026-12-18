import * as T from '../../vendor/three/three.module.js'
import {rainBasin} from './rain-basin.js'

// Vertical precipitation clearance over the immediate streets. This is a
// separate depth view, independent of the direction of the sun (and usable
// at night). Keep texel positions locked to the survey when walking.
const top=308,bottom=352,depth=top+bottom

// This ground consists of an upper footpath layer and a lower chipseal
// layer. Respect both masks so the splash origin lies on the right one.
function groundMask(map){
  return new T.ShaderMaterial({
    wgslProgram:'rain/cover',
    uniforms:{layer:{value:map}},side:T.DoubleSide,colorWrite:false
  })
}

// Submit only opaque architectural and street solids. Shading instances,
// cloud meshes and the distant terrain use other transforms. A fine leaf
// should never project an opaque dry footprint through an entire crown.
function surfaceOf(object){
  if(!object.isMesh||object.isInstancedMesh||object.isSkinnedMesh||object.renderOrder>=78)return false
  // Scheduled ferries carry their own local profile through the survey.
  if(object.name.startsWith('Passenger ferry '))return false
  const m=object.material
  if(!m||m.isShaderMaterial||m.isRawShaderMaterial||m.visible===false||
    m.userData?.vegetation||m.alphaTest>0||object.userData.vehicle||!object.geometry?.attributes.position)return false
  if(object.geometry.isInstancedBufferGeometry)return false
  if(m.transparent&&!/glass|canopy|skylight/i.test(object.name))return false
  if(/ (folia|flowers|bark|grass|leaves|plane|blade|litter|bulb|diode|metalwork|flag|twigFall|twig|curtain)$/.test(object.name))return false
  return true
}

export function rainCover(view,quality){
  const size=[512,1024,1536][quality]
  const width=[43.52,58.88,61.44][quality]
  const camera=new T.OrthographicCamera(-width/2,width/2,width/2,-width/2,0,depth)
  const layout=new T.Vector4(0,0,0,0)
  const uniforms={
    rainCapture:{value:null},rainBox:{value:layout}
  }
  const {renderer,scene,info}=view
  const bounds=new T.Frustum(),origin=new T.Matrix4(),moved=new T.Vector3(Infinity,Infinity,Infinity)
  const metal=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
  const roof=new T.Scene(),proxies=new WeakMap()
  const grid=width/size,threshold=(width*.145)**2
  let target,basin,revision=-1,lastStamp=0
  camera.up.set(0,0,-1)

  function update(force){
    if(view.region?.flyHeight>83){
      layout.z=0
      return
    }
    const p=view.camera.position
    const changed=view.region?.stats?.jobs??0
    const now=performance.now()
    const travel=p.distanceToSquared(moved)
    if(!force&&layout.z>0&&travel<threshold&&(revision===changed||now-lastStamp<430))return
    moved.copy(p)
    revision=changed
    lastStamp=now
    if(!target){
      const elevation=new T.DepthTexture(size,size,T.UnsignedIntType)
      elevation.minFilter=elevation.magFilter=T.NearestFilter
      target=new T.WebGLRenderTarget(size,size,{
        format:T.RedFormat,depthTexture:elevation,depthBuffer:true
      })
      basin=rainBasin(size,width,top,depth)
    }
    // Shift the map only by whole texels, so nearby occluders do not
    // alias between uncovered and covered when this view is refreshed.
    const x=Math.round(p.x/grid)*grid,z=Math.round(p.z/grid)*grid
    const y=Math.floor(p.y)+top
    camera.position.set(x,y,z)
    camera.lookAt(x,y-1,z)
    camera.updateMatrixWorld()
    bounds.setFromProjectionMatrix(origin.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    layout.set(x,z,1/width,y-top-96)
    scene.updateMatrixWorld()
    scene.traverseVisible(object=>{
      if(!surfaceOf(object)||!bounds.intersectsObject(object))return
      let shadow=proxies.get(object)
      if(!shadow){
        let material=metal
        if(object.geometry.attributes.raised&&object.material.map){
          material=groundMask(object.material.map)
          const free=()=>{
            object.geometry.removeEventListener('dispose',free)
            material.dispose()
          }
          object.geometry.addEventListener('dispose',free)
        }
        shadow=new T.Mesh(object.geometry,material)
        shadow.matrixAutoUpdate=false
        shadow.frustumCulled=false
        proxies.set(object,shadow)
      }
      shadow.geometry=object.geometry
      shadow.matrix.copy(object.matrixWorld)
      roof.add(shadow)
    })
    const saved=renderer.getRenderTarget()
    const shadow=renderer.shadowMap.needsUpdate
    try{
      renderer.shadowMap.needsUpdate=false
      renderer.setRenderTarget(target)
      renderer.render(roof,camera)
      info.rainOccluders=renderer.info.render.calls
      info.rainTriangles=renderer.info.render.triangles
      uniforms.rainCapture.value=basin.resolve(renderer,target.depthTexture,view.region,x,z)
      info.rainCaptures=(info.rainCaptures||0)+1
    }finally{
      renderer.setRenderTarget(saved)
      renderer.shadowMap.needsUpdate=shadow
      roof.clear()
    }
  }
  return {uniforms,update}
}
