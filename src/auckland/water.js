import * as T from '../../vendor/three/three.module.js'
import {sunDir,windTime} from '../materials.js'
import {surfaceMotion} from './water-motion.js'
import {ShoreMap} from './water-coast.js'
import {inlandReflection} from './vegetation-pond-reflection.js'
import {reflectedLamps} from './night-lamps-common.js'
import {home,toVilla} from './archive.js'
import {dryStations} from './station-terrain.js'
import {V} from '../mesh.js'

const tide=.271-home.alt

function circles(){
  const vertices=[0,tide,0],indices=[]
  // Resolve waves nearest the camera. At a low grazing angle only the
  // glitter and the normal spectrum need to remain finely sampled.
  const N=216
  let last=0
  for(let d=.109;d<25800;d=d<45?d*1.028+.083:d<340?d*1.032+.198:d*1.07+.214){
    const start=vertices.length/3
    for(let j=0;j<N;j++){
      const a=2*Math.PI*j/N
      vertices.push(d*Math.sin(a),tide,d*Math.cos(a))
      const next=(j+1)%N
      if(!last)indices.push(0,start+j,start+next)
      else indices.push(last+j,start+j,start+next,last+j,start+next,last+next)
    }
    last=start
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setIndex(indices)
  return geo
}

export function ocean(view,quality,longLight){
  const {scene,renderer,camera,overview}=view
  const map=scene.children.find(o=>o.renderOrder===100).material.uniforms
  const mirror=new T.PerspectiveCamera()
  mirror.layers.enable(reflectedLamps)
  const sheet=new T.WebGLRenderTarget(1024,640,{
    type:view.info.hdr?T.HalfFloatType:T.UnsignedByteType,
    depthTexture:new T.DepthTexture(1024,640,T.UnsignedIntType),
    depthBuffer:true,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter
  })
  const dry=new T.DataTexture(new Uint8Array(512*512),512,512,T.RedFormat)
  dry.minFilter=dry.magFilter=T.LinearFilter
  dry.needsUpdate=true
  const coast=new ShoreMap()
  const uniforms={...coast.uniforms,dryRoad:{value:dry},hasDry:{value:false},roadOrigin:{value:new T.Vector2()},...overview,...longLight,...view.spanLight,...surfaceMotion(view,coast),sky:map.sky,offset:map.offset,time:windTime,sun:{value:sunDir},centre:{value:V()},
    reflectedDepth:{value:sheet.depthTexture},lifted:{value:new T.Matrix4()},reflectedSkyGrade:{value:new T.Vector3(1,1,1)},
    reflection:{value:sheet.texture},reflectedProjection:{value:new T.Matrix4()},reflected:{value:false}}
  // A plain open-water shader avoids profile and spindrift work in
  // shipping channels and inland views. The mesh and reflections are
  // shared, with exactly one sea draw in either case.
  const options={wgslProgram:'water/coast',uniforms,side:T.DoubleSide}
  const plain=new T.ShaderMaterial(options)
  const shallows=new T.ShaderMaterial({...options,defines:{SHALLOWS:1}})
  const water=new T.Mesh(circles(),plain)
  const inland=inlandReflection(longLight,uniforms)
  water.name='Waitematā and the gulf'
  water.frustumCulled=false
  water.renderOrder=78
  scene.add(water)
  let cx=Infinity,cz=Infinity
  // Water follows a tidal plane outside. A dry motorway tunnel can lie
  // below that plane. Clip it only within the swept road clearance.
  view.dryCrossings=(motorways,x,z)=>{
    if(Math.abs(x-cx)<116&&Math.abs(z-cz)<116)return
    cx=x;cz=z
    const a=x-512,c=z-512
    const pixels=dry.image.data
    pixels.fill(0)
    let visible=false
    for(let i=Math.floor(a/60);i<=Math.floor((x+512)/60);i++){
      for(let j=Math.floor(c/60);j<=Math.floor((z+512)/60);j++){
        const parts=motorways.owned(60*i+30,60*j+30)
        if(!parts)continue
        for(const seg of parts){
          const p=seg.a
          if(p.y>1.65||p.y< -10.34||seg.route.flags&2)continue
          visible=true
          const r=(Math.max(p.left,p.right)+4.04)*.5
          const u=(p.x-a)*.5,v=(p.z-c)*.5
          for(let g=Math.max(0,Math.floor(v-r));g<Math.min(512,v+r);g++){
            const w=Math.sqrt(Math.max(0,r*r-(g+.5-v)*(g+.5-v)))
            if(u+w<0||u-w>511)continue
            pixels.fill(255,g*512+Math.max(0,Math.floor(u-w)),g*512+Math.min(512,Math.ceil(u+w)))
          }
        }
      }
    }
    if(dryStations(pixels,a,c))visible=true
    uniforms.roadOrigin.value.set(...toVilla(a,c))
    uniforms.hasDry.value=visible
    dry.needsUpdate=visible
  }
  const previous=V(90000,0,0),dir=V(),lastDirection=V(),plane=new T.Plane()
  const clip=new T.Vector4(),q=new T.Vector4()
  let stamp=0,aspect=0,fov=0,previousLevel=tide,revision=-1,mode=-1
  view.reflectSea=(sample,breeze,film)=>{
    const p=camera.position
    uniforms.centre.value.copy(p)
    camera.getWorldDirection(dir)
    const nearShore=view.region?.seaNearby
    if(nearShore)coast.move(view.region.world,view.region.lastX,view.region.lastZ)
    water.material=nearShore&&coast.active&&coast.patch.z?shallows:plain
    const angle=dir.y<Math.sin(camera.fov*Math.PI/360)+.1
    const lake=inland.select(camera,dir,quality>0&&!nearShore&&angle)
    const level=lake??tide
    const draw=quality>0&&(nearShore||lake!==null)&&p.y>level+.18&&angle
    uniforms.reflected.value=!!draw&&lake===null
    if(!draw)return
    const age=performance.now()-stamp
    const turn=1-lastDirection.dot(dir)
    // Refresh while walking and when settling. Small ripples animate
    // independently and need no new mirrored render on an idle camera.
    const w=view.weather
    const stale=revision!==w.clockRevision.value||mode!==w.weatherMode.value||
      w.weatherMode.value>.5&&!film&&age>(w.timeRate.value>=24?165:447)
    if(!stale&&level===previousLevel&&camera.aspect===aspect&&camera.fov===fov&&turn<.00012&&p.distanceToSquared(previous)<.109&&
       !(sample===1&&!breeze&&!film&&age>37))return
    previousLevel=level
    revision=w.clockRevision.value
    mode=w.weatherMode.value
    const width=quality===2?1536:944
    const height=Math.min(1544,Math.round(width/camera.aspect))
    sheet.setSize(width,height)
    stamp=performance.now()
    lastDirection.copy(dir);previous.copy(p)
    aspect=camera.aspect;fov=camera.fov
    mirror.fov=Math.min(143,camera.fov*1.284)
    mirror.aspect=aspect;mirror.near=Math.max(.135,camera.near);mirror.far=camera.far
    mirror.position.copy(p)
    mirror.position.y=2*level-p.y
    mirror.up.set(0,1,0)
    const look=mirror.position.clone().add(V(dir.x,-dir.y,dir.z))
    mirror.lookAt(look)
    mirror.updateMatrixWorld(true)
    mirror.updateProjectionMatrix()
    const mat=mirror.projectionMatrix
    // A slanted near plane at mean sea level keeps submerged roads and
    // pier footings from appearing over the real reflections.
    plane.normal.set(0,1,0);plane.constant=-level+(lake===null?.14:.016)
    plane.applyMatrix4(mirror.matrixWorldInverse)
    clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
    const P=mat.elements
    q.set((Math.sign(clip.x)+P[8])/P[0],(Math.sign(clip.y)+P[9])/P[5],-1,(1+P[10])/P[14])
    clip.multiplyScalar(2/clip.dot(q))
    P[2]=clip.x;P[6]=clip.y;P[10]=clip.z+1;P[14]=clip.w
    uniforms.reflectedProjection.value.multiplyMatrices(mat,mirror.matrixWorldInverse)
    uniforms.lifted.value.copy(uniforms.reflectedProjection.value).invert()
    const target=renderer.getRenderTarget()
    const previousShadow=renderer.shadowMap.needsUpdate
    // The sky arrives graded and the city is graded after reflection.
    // Undo that difference at night before generating the sea mip chain.
    // Otherwise a subpixel beacon against the sky gains up to 48 times
    // the energy it has against the pier, flickering as the eye moves.
    const gain=map.mirrorGain?.value
    const grade=uniforms.reflectedSkyGrade.value.setScalar(1)
    water.visible=inland.material.visible=false
    try{
      if(gain&&lake===null&&w.nightLevel.value>0){
        grade.lerp(w.sceneGrade.value,w.nightLevel.value)
        gain.setScalar(1).divide(grade)
      }
      renderer.shadowMap.needsUpdate=false
      renderer.setRenderTarget(sheet)
      renderer.render(scene,mirror)
    }finally{
      gain?.setScalar(1)
      water.visible=inland.material.visible=true
      renderer.setRenderTarget(target)
      renderer.shadowMap.needsUpdate=previousShadow
    }
  }
  return water
}
