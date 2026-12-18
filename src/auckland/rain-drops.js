import * as T from '../../vendor/three/three.module.js'
import {coachCover} from './rain-coach.js'

// The render camera sees the rain. The road, glass and vehicle reflection
// cameras must not each generate another eye-centred rain volume.
const mainEye=27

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
    wgslProgram:'rain/precipitation',
    uniforms,defines,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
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
