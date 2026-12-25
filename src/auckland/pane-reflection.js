import * as T from '../../vendor/three/three.module.js'
import {reflectedLamps} from './night-lamps-common.js'

// Only the main view reads these captures. Every reflected view sees
// the same filtered street probe, with both exact projections disabled.
const blank=new T.DataTexture(new Uint8Array(4),1,1)
blank.needsUpdate=true
const paneCapture={value:blank},panePlane={value:new T.Vector4(0,0,0,0)}
const paneScale={value:new T.Vector4(0,0,0,0)}
const paneDepth={value:null},paneShift={value:new T.Vector4(0,0,0,0)}
const sideCapture={value:blank},sidePlane={value:new T.Vector4(0,0,0,0)}
const sideScale={value:new T.Vector4(0,0,0,0)}
const sideDepth={value:null},sideShift={value:new T.Vector4(0,0,0,0)}
export const paneInputs={paneCapture,panePlane,paneScale,paneDepth,paneShift,
  sideCapture,sidePlane,sideScale,sideDepth,sideShift}

// Clip the triangle in eye-relative metres before allocating pixels.
// A transom just above the frame can otherwise double the needed height.
function clip(vertices,axis){
  const kept=[]
  let a=vertices.at(-1),da=a.dot(axis)
  for(const b of vertices){
    const db=b.dot(axis)
    if((da<0)!==(db<0))kept.push(a.clone().lerp(b,da/(da-db)))
    if(db>=0)kept.push(b)
    a=b;da=db
  }
  return kept
}

// Some houses across a road have a large projected area even when a
// nearer roof hides every window. Test the visible centres of the largest
// clipped panes against actual opaque pitched roofs. This runs when a
// view settles, never while walking or between photograph tiles.
function visiblePane(roofs,eye){
  const ray=new T.Ray(),local=new T.Ray(),target=new T.Vector3()
  const a=target.clone(),b=a.clone(),c=a.clone(),p=a.clone()
  function visible({point}){
    ray.origin.copy(eye)
    ray.direction.copy(point).normalize()
    const end=point.length()-.105
    for(const r of roofs){
      if(r.distance>end||!ray.intersectsSphere(r.sphere))continue
      const {geometry,matrixWorld}=r.node
      r.inverse??=matrixWorld.clone().invert()
      local.copy(ray).applyMatrix4(r.inverse)
      if(!geometry.boundingBox)geometry.computeBoundingBox()
      if(!local.intersectsBox(geometry.boundingBox))continue
      const pos=geometry.attributes.position,ix=geometry.index,n=ix?.count??pos.count
      target.copy(eye).addScaledVector(ray.direction,end).applyMatrix4(r.inverse)
      const length=local.origin.distanceToSquared(target)
      for(let i=0;i+2<n;i+=3){
        a.fromBufferAttribute(pos,ix?ix.getX(i):i)
        b.fromBufferAttribute(pos,ix?ix.getX(i+1):i+1)
        c.fromBufferAttribute(pos,ix?ix.getX(i+2):i+2)
        if(local.intersectTriangle(a,b,c,false,p)&&p.distanceToSquared(local.origin)<length)return false
      }
    }
    return true
  }
  roofs.sort((a,b)=>a.distance-b.distance)
  return group=>group.sight.sort((a,b)=>b.weight-a.weight).slice(0,5).some(visible)
}

// Use the same unpolarised dielectric response as paneReflectance,
// with a nominal 2.2 layers. The distance is the normal component of
// the sight line. Leave both terms unnormalised to cancel the range.
// Bound the advantage of a grazing sliver over a broad frontal pane.
function reflectedFraction(d,range2){
  const k=Math.sqrt(1.31*range2+d*d)
  const a=(d-k)/(d+k),b=(2.31*d-k)/(2.31*d+k)
  const f=.5*(a*a+b*b)
  return Math.min(.29,2.2*f/(1+1.2*f))
}
const normalReturn=reflectedFraction(1,1)

// Evaluate the actual glass triangles. Their local coordinates retain the
// wall direction more accurately than the packed signed-byte normals. This
// also handles transoms, clipped panes and nonrectangular fanlights.
export function dominantWindow(scene,material,camera,limit=18,near=limit,minimum=0,prior=null,second=0){
  if(!material?.visible)return
  const eye=camera.position,groups=[],roofs=[]
  const forward=camera.getWorldDirection(new T.Vector3())
  const right=new T.Vector3().setFromMatrixColumn(camera.matrixWorld,0)
  const up=new T.Vector3().setFromMatrixColumn(camera.matrixWorld,1)
  const hy=Math.tan(camera.getEffectiveFOV()*Math.PI/360),hx=hy*camera.aspect
  const sides=[forward.clone().multiplyScalar(hx).add(right),forward.clone().multiplyScalar(hx).sub(right),
    forward.clone().multiplyScalar(hy).add(up),forward.clone().multiplyScalar(hy).sub(up)]
  const a=new T.Vector3(),b=a.clone(),c=a.clone(),normal=a.clone(),e=a.clone(),centre=a.clone()
  const corner=[a,b,c],bounds=new T.Sphere()
  scene.traverseVisible(node=>{
    if(!node.isMesh||node.isInstancedMesh||!node.layers.test(camera.layers))return
    if((limit>near||second)&&node.userData.paneOccluder&&node.material.visible){
      const g=node.geometry
      if(!g.boundingSphere)g.computeBoundingSphere()
      node.updateWorldMatrix(true,false)
      const sphere=bounds.copy(g.boundingSphere).applyMatrix4(node.matrixWorld)
      const distance=sphere.distanceToPoint(eye)
      if(distance<limit)roofs.push({node,distance,sphere:sphere.clone()})
    }
    if(node.material!==material)return
    const geometry=node.geometry,pos=geometry.attributes.position,ix=geometry.index
    if(!geometry.boundingSphere)geometry.computeBoundingSphere()
    node.updateWorldMatrix(true,false)
    if(bounds.copy(geometry.boundingSphere).applyMatrix4(node.matrixWorld).distanceToPoint(eye)>limit)return
    const count=ix?.count??pos.count
    for(let i=0;i+2<count;i+=3){
      for(let k=0;k<3;k++)
        corner[k].fromBufferAttribute(pos,ix?ix.getX(i+k):i+k).applyMatrix4(node.matrixWorld).sub(eye)
      centre.copy(a).add(b).add(c).multiplyScalar(1/3)
      const range=centre.lengthSq(),depth=centre.dot(forward)
      if(range>limit*limit||depth<.18)continue
      normal.subVectors(b,a).cross(e.subVectors(c,a))
      const area=.5*normal.length()
      if(area<.004||Math.abs(normal.y)>area*.017)continue
      normal.y=0
      normal.normalize()
      const distance=-normal.dot(a)
      if(distance<.21||distance*distance<.044*range)continue
      let polygon=corner
      for(const axis of sides){
        polygon=clip(polygon,axis)
        if(polygon.length<3)break
      }
      if(polygon.length<3)continue
      // A triangle can straddle the edge of the lens. Integrate only
      // the part seen in the full frame, independently of film tiling.
      let twiceArea=0,x0=0,y0=0
      for(let k=0;k<=polygon.length;k++){
        const v=polygon[k%polygon.length],z=Math.max(.01,v.dot(forward))
        const x=v.dot(right)/z,y=v.dot(up)/z
        twiceArea+=x0*y-y0*x
        x0=x;y0=y
      }
      const weight=Math.abs(twiceArea)/(8*hx*hy)
      let plane=groups.find(g=>g.n.dot(normal)>.99998&&Math.abs(g.d+g.n.dot(a))<.054)
      if(!plane){
        plane={n:normal.clone(),d:distance,weight:0,score:0,l:Infinity,r:-Infinity,t:-Infinity,b:Infinity}
        groups.push(plane)
      }
      // The reflected camera's right vector is up cross -n.
      for(const p of polygon){
        const x=p.z*plane.n.x-p.x*plane.n.z
        plane.l=Math.min(plane.l,x);plane.r=Math.max(plane.r,x)
        plane.b=Math.min(plane.b,p.y);plane.t=Math.max(plane.t,p.y)
      }
      if(limit>near||second){
        const point=new T.Vector3()
        for(const p of polygon)point.add(p)
        point.multiplyScalar(1/polygon.length)
        plane.sight??=[]
        plane.sight.push({weight,point})
      }
      if(range<=near*near)plane.local=true
      plane.weight+=weight
      plane.score+=weight*reflectedFraction(distance,range)
    }
  })
  // Keep true screen area for capture thresholds and target sizing.
  // Thin panes are often partly hidden by a reveal. Ease in their angle
  // advantage only once they clear the same area as a distant window.
  for(const g of groups){
    const held=prior&&g.weight>=prior.floor&&g.n.dot(prior.n)>.99998&&Math.abs(g.d-prior.d)<.054
    const gain=held?1.12:1
    const fraction=minimum?Math.max(0,Math.min(1,g.weight*gain/minimum-1)):1
    g.score=gain*(g.weight*normalReturn*(1-fraction)+g.score*fraction)
  }
  // Only consider a far wall if its glass fills a significant part
  // of the lens. This favours broad, visible rows across a narrow street.
  if(limit<=near&&!second)return groups.reduce((best,g)=>!best||g.score>best.score?g:best,undefined)
  const eligible=groups.filter(g=>g.local||g.weight>=minimum)
  if(!eligible.length)return
  eligible.sort((a,b)=>b.score-a.score)
  if(!roofs.length&&!second)return eligible[0]
  const visible=roofs.length?visiblePane(roofs,eye):()=>true
  let primary
  // Keep the existing cap on occlusion queries. Spend a second draw
  // only on a broad return at a different depth or angle. Small seams
  // between neighbouring sashes do not justify a second perspective.
  for(let i=0;i<Math.min(3,eligible.length);i++){
    const g=eligible[i]
    if(!primary){
      if(!visible(g))continue
      if(!second)return g
      primary=g
    }else if(g.weight>=second&&g.score>=primary.score*.09&&
      (g.n.dot(primary.n)<.99975||Math.abs(g.d-primary.d)>.19)&&visible(g)){
      primary.side=g
      break
    }
  }
  return primary
}

// The virtual eye looks straight out of the facade through an asymmetric
// frustum. Its near plane is just beyond the glass, so there is no rendering
// of the room, back wall or a second reflection of the same window.
export function frameWindow(mirror,eye,plane,projection){
  const {n,d,l,r,b,t}=plane
  const px=Math.max(.083*(r-l),.023*d),py=Math.max(.083*(t-b),.023*d)
  mirror.position.copy(eye).addScaledVector(n,-2*d)
  mirror.lookAt(n.clone().add(mirror.position))
  mirror.updateMatrixWorld(true)
  mirror.near=d+.068
  const k=mirror.near/d
  mirror.projectionMatrix.makePerspective((l-px)*k,(r+px)*k,(t+py)*k,(b-py)*k,
    mirror.near,mirror.far,mirror.coordinateSystem)
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
  const w=r-l+2*px,h=t-b+2*py
  projection.set(d/w,d/h,(px-l)/w,(py-b)/h)
}

export function windowCapture(view,quality){
  const {renderer,scene,camera,weather,info}=view
  const shift=new T.Vector3(),grade=new T.Vector3()
  const eye=new T.Vector3(),look=new T.Quaternion()
  function slot(capture,depth,plane,projection,offset,width,height){
    return {capture,depth,plane,projection,offset,width,height,scale:new T.Vector4()}
  }
  const front=slot(paneCapture,paneDepth,panePlane,paneScale,paneShift,
    quality===2?1408:768,quality===2?970:528)
  const side=slot(sideCapture,sideDepth,sidePlane,sideScale,sideShift,960,672)
  let filmActive=false,shortRange=false
  let plane,stamp=-Infinity,revision=-1,mode=-1,fov=0,aspect=0
  info.windowPasses=info.sidePasses=0
  function clear(){
    for(const q of [front,side]){
      q.capture.value=blank
      q.depth.value=null
      q.plane.value.set(0,0,0,0)
    }
    info.windowCoverage=info.sideCoverage=0
  }
  function reset(){stamp=-Infinity;plane=null;shortRange=false;clear()}
  function expose(slot,group,film){
    const {width,height,scale}=slot
    if(!slot.surface){
      slot.mirror=new T.PerspectiveCamera(65,1,.1,camera.far)
      slot.mirror.layers.enable(reflectedLamps)
      slot.surface=new T.WebGLRenderTarget(width,height,{
        depthTexture:new T.DepthTexture(width,height,T.UnsignedIntType),
        type:info.hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer:true,
        generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter
      })
      slot.surface.texture.name=slot===side?'Auckland street through side glazing':'Auckland street through nearby glazing'
    }
    const {mirror,surface}=slot
    frameWindow(mirror,eye,group,scale)
    // Reuse the display target for small windows. A large foreground
    // pane gets a denser capture for the duration of a tiled still.
    const detailed=film&&film.width*film.height>3e6&&group.weight>.027
    if(detailed){
      const ratio=(group.r-group.l)/(group.t-group.b)
      const pixels=slot===side?1920000:3840000
      const w=Math.round(Math.min(3072,Math.max(1088,Math.sqrt(pixels*ratio)))/32)*32
      surface.setSize(w,Math.min(2496,Math.round(pixels/w/32)*32))
    }else surface.setSize(width,height)
    const previous=renderer.getRenderTarget(),shadow=renderer.shadowMap.needsUpdate
    const restoreSky=detailed&&view.sky?.reflectedFocus?.(mirror,surface.width,surface.height)
    const gain=scene.children.find(o=>o.renderOrder===100)?.material?.uniforms?.mirrorGain?.value
    try{
      // The sky arrives exposed. Like the water mirror, the glass
      // expects scene-linear light before the final night grading.
      if(gain&&weather.nightLevel.value>0){
        grade.setScalar(1).lerp(weather.sceneGrade.value,weather.nightLevel.value)
        gain.setScalar(1).divide(grade)
      }
      renderer.shadowMap.needsUpdate=false
      renderer.setRenderTarget(surface)
      renderer.render(scene,mirror)
      info.windowPasses++
      if(slot===side)info.sidePasses++
    }finally{
      gain?.setScalar(1)
      renderer.setRenderTarget(previous)
      renderer.shadowMap.needsUpdate=shadow
      if(restoreSky)restoreSky()
    }
  }
  function bind(slot,group){
    const {n,d}=group
    const change=n.dot(shift)
    slot.plane.value.set(n.x,n.y,n.z,d+change)
    slot.offset.value.set(shift.z*n.x-shift.x*n.z,shift.y,-change,slot.mirror.near)
    slot.depth.value=slot.surface.depthTexture
    slot.projection.value.copy(slot.scale)
    slot.capture.value=slot.surface.texture
  }
  function reflect(travelling,film,force,step2){
    if(!quality||view.region?.flyHeight>24||travelling&&step2>.017)return
    const age=performance.now()-stamp
    const movement=eye.distanceToSquared(camera.position)
    const rotation=1-Math.abs(look.dot(camera.quaternion))
    const changed=force||revision!==weather.clockRevision.value||mode!==weather.weatherMode.value
    // Freeze a single view across all tiles and sub-millimetre aperture
    // shifts. Reuse the same frustum while looking around from one spot.
    const switching=!!film!==filmActive
    filmActive=!!film
    const stale=!film&&(age>(view.trafficActive&&plane?344:1850)||weather.timeRate.value>1&&age>299)
    const refresh=switching||!film&&(!travelling&&shortRange||stale||changed||aspect!==camera.aspect||fov!==camera.fov||
      rotation>(plane ? .0028 : .0013)||movement>.000001)
    if(refresh&&(!travelling||age>(quality===2?119:161))){
      const now=performance.now()
      // Preserve the walk's original query radius. Recheck a settled
      // or photographic view once, then reuse the projections. A
      // narrow field of view brings more distant panes into focus.
      const near=quality===2?19:15
      const half=Math.tan(camera.getEffectiveFOV()*Math.PI/360)
      const reach=quality===2?Math.min(64,14/half):Math.min(46,10.8/half)
      shortRange=!!travelling
      const range=shortRange?near:Math.max(near,reach)
      // Resolve near ties consistently during a walk. Match the old plane
      // at the new eye position. A jump or a still starts a fresh choice.
      const floor=quality===2?.0028:.0057
      const prior=plane&&!film&&!switching&&!force&&movement<1&&rotation<.017&&
        fov===camera.fov&&aspect===camera.aspect?
        {n:plane.n,d:plane.d+plane.n.dot(shift.subVectors(camera.position,eye)),floor}:null
      const second=shortRange?0:film?.0055:quality===2?.009:0
      plane=dominantWindow(scene,view.region?.mat?.housePane,camera,range,near,quality===2?.0055:.009,prior,second)
      stamp=now
      eye.copy(camera.position);look.copy(camera.quaternion)
      fov=camera.fov;aspect=camera.aspect
      revision=weather.clockRevision.value;mode=weather.weatherMode.value
      if(!plane||plane.weight<floor){
        plane=null
        return
      }
      // Publish both only after the last render. Never sample a target
      // while writing it or reflect another freshly rendered window.
      expose(front,plane,film)
      if(plane.side)expose(side,plane.side,film)
    }else if(!film&&(movement>.25||rotation>.052||changed))return
    if(!plane)return
    shift.subVectors(camera.position,eye)
    bind(front,plane)
    info.windowCoverage=plane.weight
    if(plane.side){
      bind(side,plane.side)
      info.sideCoverage=plane.side.weight
    }
  }
  return {clear,reset,reflect}
}
