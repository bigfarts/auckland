import * as T from '../../vendor/three/three.module.js'
import {lightingTable,lampSelection,shopLights} from './night-lamps-data.js'
import {distantStreets,distanceSelection,distanceVertex,distanceFragment} from './night-lamps-distance.js'
import {washSites,washVertex,washFragment} from './night-lamps-wash.js'
import {windowOptics,roomVertex,roomFragment} from './night-lamps-rooms.js'
import {lampShadows} from './night-lamps-shadows.js'
import {rainLight} from './night-lamps-rain.js'
import {ferryOptics} from './night-lamps-ferries.js'
import {movingOptics,vehicleShape,vehicleVertex,vehicleFragment} from './night-lamps-vehicles.js'
import {railOptics} from './train-lamps.js'
import {reflectedLamps} from './night-lamps-common.js'
import {poolVertex,poolFragment,bulbVertex,bulbFragment,scatterVertex,scatterFragment,mirrorVertex,mirrorFragment} from './night-lamps-shaders.js'

// Linear radiance, before aerial perspective and surface contact. Do not
// cut a halo at the sky line. The lens itself has already tested depth.
export const nightPass=`
  uniform sampler2D lampField;
  uniform float lampPower;
  vec3 lampLight(vec2 uv,vec3 p,vec3 incoming){
    if(lampPower<=0.)return vec3(0.);
    return texture(lampField,uv).rgb*lampPower;
  }
`

function batch(shape,uniforms,vertexShader,fragmentShader,steps,side){
  const material=new T.ShaderMaterial({
    uniforms,vertexShader,fragmentShader,defines:{LAMP_STEPS:steps},
    depthWrite:false,depthTest:false,transparent:true,side,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    toneMapped:false
  })
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',shape.getAttribute('position'))
  geo.setIndex(shape.index)
  geo.instanceCount=0
  const mesh=new T.Mesh(geo,material)
  mesh.frustumCulled=false
  return mesh
}

function instanceWriter(objects){
  let data
  return (entries,offset=0,length=entries.length)=>{
    const end=offset+length
    let start=Math.min(offset,data?.updateRanges[0]?.start??offset)
    if(!data||data.array.length<end){
      const n=T.MathUtils.ceilPowerOfTwo(Math.max(1024,end))
      const previous=data
      data=new T.InstancedInterleavedBuffer(new Float32Array(n),8).setUsage(T.DynamicDrawUsage)
      if(offset)data.array.set(previous.array.subarray(0,offset))
      start=0
      for(const obj of objects){
        const geo=obj.geometry
        // Three caches the instanced capacity per geometry on first bind.
        // Drop its old bindings on growth in a denser neighbourhood.
        if(geo.hasAttribute('fixture'))geo.dispose()
        geo.setAttribute('fixture',new T.InterleavedBufferAttribute(data,4,0))
        geo.setAttribute('direction',new T.InterleavedBufferAttribute(data,4,4))
      }
    }
    data.array.set(length===entries.length?entries:entries.subarray(0,length),offset)
    data.clearUpdateRanges()
    if(end>start)data.addUpdateRange(start,end-start)
    data.needsUpdate=true
  }
}

function projectors(view,quality,drops){
  const w=view.weather
  const scene=new T.Scene()
  scene.background=new T.Color(0)
  const u={
    lampSize:{value:new T.Vector2()},lampLens:{value:new T.Vector4()},
    lampClip:{value:new T.Vector2()},lampDepth:{value:null},lampScene:{value:null},
    lampStone:{value:null},lampChips:{value:null},lampRelief:{value:0},
    lampRange:{value:new T.Vector2([1210,2150,3090][quality],[2310,4050,5580][quality])},
    rainLevel:w.rainLevel,mistDensity:w.mistDensity,fogHeight:w.fogHeight,wetness:w.wetness,localHours:w.localHours,
    nightLevel:w.nightLevel,sceneGrade:w.sceneGrade,streetDusk:view.uniforms.streetDusk
  }
  const shape=new T.CylinderGeometry(1,1,1,8,1,false).translate(0,-.5,0)
  const visibility=lampShadows(view,quality,u)
  const pools=batch(shape,u,poolVertex,poolFragment,[3,5,8][quality],T.BackSide)
  pools.material.defines.LAMP_SHADOWS=visibility?.count??0
  const cores=batch(new T.PlaneGeometry(1,1),u,bulbVertex,bulbFragment,0,T.FrontSide)
  let distant,selectDistance
  const shops=batch(shape.clone(),u,poolVertex,poolFragment,[3,5,8][quality],T.BackSide)
  shops.material.defines.LAMP_SHADOWS=0
  shops.material.defines.ENTRY_LIGHTS=1
  shops.visible=false
  const beams=quality?batch(shape.clone(),u,scatterVertex,scatterFragment,0,T.BackSide):null
  const roadBatch=[pools,cores]
  // Reuse the city instance buffer and the water's existing HDR target.
  // Its oblique clip plane and normal depth test reject hidden lenses.
  let mirror
  if(quality){
    u.reflectionSize={value:new T.Vector2()}
    u.reflectionPlane={value:0}
    u.lampPower=view.uniforms.lampPower
    mirror=batch(new T.PlaneGeometry(1,1),u,mirrorVertex,mirrorFragment,0,T.FrontSide)
    mirror.name='Street lamps · planar reflections'
    mirror.renderOrder=99
    mirror.material.depthTest=mirror.material.depthWrite=true
    mirror.layers.set(reflectedLamps)
    mirror.onBeforeRender=(renderer,scene,reflectedEye)=>{
      const target=renderer.getRenderTarget()
      u.reflectionSize.value.set(target.width,target.height)
      u.reflectionPlane.value=.5*(reflectedEye.position.y+view.camera.position.y)
    }
    roadBatch.push(mirror)
    view.scene.add(mirror)
  }
  if(beams){
    beams.material.defines.LAMP_SHADOWS=visibility?.count??0
    roadBatch.push(beams)
    scene.add(beams)
  }
  const roadBuffer=instanceWriter(roadBatch),shopBuffer=instanceWriter([shops])
  const ferryLights=ferryOptics(quality,u.lampRange.value.y)
  let stationary=0,canopyCount=0
  let vehicles,windows
  if(quality){
    const moving=batch(vehicleShape(),u,vehicleVertex,vehicleFragment,quality===2?4:3,T.BackSide)
    vehicles=movingOptics(moving,quality)
    scene.add(moving)
    const rooms=batch(new T.BoxGeometry(1,1,1),u,roomVertex,roomFragment,0,T.BackSide)
    windows=windowOptics(rooms,instanceWriter([rooms]),quality)
    scene.add(rooms)
  }
  const trains=quality?railOptics(scene,batch,u,quality):null
  const wash=batch(new T.BoxGeometry(1,1,1),u,washVertex,washFragment,0,T.BackSide)
  const sites=new T.InstancedInterleavedBuffer(washSites(),9)
  wash.geometry.setAttribute('fixture',new T.InterleavedBufferAttribute(sites,4,0))
  wash.geometry.setAttribute('direction',new T.InterleavedBufferAttribute(sites,4,4))
  wash.geometry.setAttribute('depthRange',new T.InterleavedBufferAttribute(sites,1,8))
  wash.geometry.instanceCount=sites.count
  scene.add(pools,cores,shops,wash)
  const field=new T.WebGLRenderTarget(1,1,{
    type:view.info.hdr?T.HalfFloatType:T.UnsignedByteType,
    depthBuffer:false,stencilBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter
  })
  field.texture.name='Street lamps · spectral radiance'
  const canopyGroups=[]
  function canopies(groups){
    if(!groups)return
    if(windows)view.info.lampWindows=windows(groups,view.camera.position)
    let next=0,changed=false
    for(const {canopyLights:lights,group} of groups.values()){
      if(!lights?.length||group?.visible===false)continue
      if(canopyGroups[next]!==lights)changed=true
      canopyGroups[next++]=lights
    }
    if(!changed&&canopyGroups.length===next)return
    canopyGroups.length=next
    const entries=shopLights(canopyGroups)
    drops.canopies(entries)
    canopyCount=entries.length/8
    view.info.lampShops=canopyCount
    if(canopyCount)shopBuffer(entries)
  }
  const selectionCache={}
  function select(table,tiles,eye,sailing){
    if(table&&!distant){
      if(!table.streets){
        if(!quality)table.cells=[]
        table.streets=distantStreets(table,table.cells)
      }
      distant=batch(new T.PlaneGeometry(1,1),u,distanceVertex,distanceFragment,0,T.FrontSide)
      distant.name='Street lamps · distant pavement'
      const points=new T.InstancedBufferAttribute(quality?table.streets:new Float32Array(table.streets.length),4)
      if(!quality)selectDistance=distanceSelection(table.cells,points.setUsage(T.DynamicDrawUsage))
      distant.geometry.setAttribute('point',points)
      view.info.distantLamps=distant.geometry.instanceCount=table.streets.length/4
      scene.add(distant)
    }
    const selected=lampSelection(table,tiles,eye,u.lampRange.value.x,u.lampRange.value.y,view.region?.world?.bridges,selectionCache,sailing)
    visibility?.select(selected)
    drops.select(selected)
    roadBuffer(selected.entries)
    if(beams)beams.geometry.instanceCount=selected.beams
    pools.geometry.instanceCount=selected.pools
    stationary=selected.cores
    view.info.lampPools=selected.pools
  }
  function ferries(sim,eye){
    const {cabin,running}=ferryLights(sim?.active,eye)
    if(cabin.size)shopBuffer(cabin.data,canopyCount*8,cabin.size)
    if(running.size)roadBuffer(running.data,stationary*8,running.size)
    shops.geometry.instanceCount=canopyCount+cabin.size/8
    shops.visible=shops.geometry.instanceCount>0
    cores.geometry.instanceCount=stationary+running.size/8
    if(mirror)mirror.geometry.instanceCount=cores.geometry.instanceCount
    view.info.lampFerries=(cabin.size+running.size)/8
    view.info.lampCores=cores.geometry.instanceCount
  }
  function render(target,camera){
    const {renderer}=view
    if(selectDistance)view.info.distantLamps=distant.geometry.instanceCount=selectDistance(camera)
    if(vehicles)view.info.lampVehicles=vehicles(view.region?.traffic,camera)
    if(trains)view.info.lampTrains=trains(view.region?.trains,camera)
    if(beams){
      beams.visible=w.mistDensity.value>.000127||w.rainLevel.value>.012
      view.info.lampVolumes=beams.visible?beams.geometry.instanceCount:0
    }
    const width=target.width,height=target.height
    if(field.width!==width||field.height!==height)field.setSize(width,height)
    const q=camera.projectionMatrix.elements
    u.lampSize.value.set(width,height)
    u.lampLens.value.set(1/q[0],1/q[5],q[8],q[9])
    u.lampClip.value.set(camera.near,camera.far)
    const mat=view.region?.mat
    u.lampStone.value=mat?.stoneGrain??null
    u.lampChips.value=mat?.road?.normalMap??null
    u.lampRelief.value=quality&&u.lampStone.value&&u.lampChips.value?1:0
    u.lampScene.value=target.texture
    u.lampDepth.value=target.depthTexture
    const before=renderer.getRenderTarget()
    const shadow=renderer.shadowMap.needsUpdate
    try{
      renderer.shadowMap.needsUpdate=false
      visibility?.render(camera,renderer)
      renderer.setRenderTarget(field)
      renderer.render(scene,camera)
    }finally{
      renderer.setRenderTarget(before)
      renderer.shadowMap.needsUpdate=shadow
    }
    return field.texture
  }
  function dispose(){
    visibility?.dispose()
    field.dispose()
    if(mirror){
      mirror.removeFromParent()
      mirror.geometry.dispose()
      mirror.material.dispose()
    }
    for(const m of scene.children){
      m.geometry.dispose()
      m.material.dispose()
    }
  }
  return {select,canopies,ferries,render,dispose}
}

// A sky-facing photocell responds earlier under a dense wet cloud
// deck. The compositor already fades all artificial illumination, so
// cancel just that shared fade for the road optics. Bound the correction
// as the field first appears. This models the effect of local sensors.
export function streetResponse(out,level,power,cloud,rain){
  if(power>=1||power<=0)return out.set(0,0)
  const shade=.119*T.MathUtils.smoothstep(cloud,.48,.984)+.073*rain
  const shoulder=1-power
  return out.set(level+shade,1/(power+.221*shoulder*shoulder*shoulder*shoulder))
}

export function createLamps(view,quality){
  const {weather,uniforms}=view
  const field=uniforms.lampField={value:null}
  const power=uniforms.lampPower={value:0}
  const dusk=uniforms.streetDusk={value:new T.Vector2()}
  const drops=rainLight(view)
  const position=new T.Vector3(Infinity,Infinity,Infinity)
  const reset=()=>Object.assign(view.info,{
    lampPools:0,lampCores:0,lampShops:0,lampVolumes:0,lampMaps:0,lampVehicles:0,lampTrains:0,lampWindows:0,lampFerries:0,distantLamps:0
  })
  reset()
  const enabled=new URLSearchParams(location.search).get('lamps')!=='0'
  let lastTiles,lastFleet,table,kit,pending
  function update(force){
    const level=weather.weatherMode.value>.5?weather.nightLevel.value:0
    power.value=enabled?T.MathUtils.smoothstep(level,.264,.851):0
    if(power.value<=0.){
      if(kit){
        kit.dispose()
        drops.dispose()
        kit=null
        field.value=null
        dusk.value.set(0,0)
        reset()
        position.setScalar(Infinity)
      }
      return
    }
    streetResponse(dusk.value,level,power.value,weather.cloudCover.value,weather.rainLevel.value)
    if(!pending){
      pending=lightingTable().then(v=>{
        table=v
        view.info.lampCount=v.count
        position.setScalar(Infinity)
        if(view.region)view.region.worldChanged=true
        view.invalidate()
      }).catch(error=>console.warn('Night lighting tables unavailable',error))
    }
    const eye=view.camera.position
    const tiles=view.region?.marina?.tiles
    const fleet=view.region?.marina?.ferries
    if(!kit)kit=projectors(view,quality,drops)
    kit.canopies(view.region?.groups)
    if(lastTiles!==tiles||lastFleet!==fleet||position.distanceToSquared(eye)>116*116){
      kit.select(table,tiles,eye,!!fleet)
      position.copy(eye)
      lastTiles=tiles
      lastFleet=fleet
    }
    kit.ferries(fleet,eye)
    drops.update()
  }
  function draw(target,camera){
    if(power.value<=0.||!kit)return
    field.value=kit.render(target,camera)
  }
  return {update,draw,get ready(){return pending}}
}
