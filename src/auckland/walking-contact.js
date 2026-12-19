import * as T from '../../vendor/three/three.module.js'
import {toVilla,home} from './archive.js'

const up=new T.Vector3(0,1,0)
const unit=new T.Vector3()

// Resolve a small support plane in the walker's frame. Query the same
// surface as the controller, including its prior deck on two-level roads.
// Reject a large step on either side instead of tipping a foot off a kerb.
function grade(low,high){
  const l=Math.abs(low)<.39,r=Math.abs(high)<.39
  return l&&r?(high-low)*.5:l?-low:r?high:0
}
export function supportPlane(region,p,old){
  if(old&&Math.hypot(p.x-old.x,p.z-old.z)<.095&&Math.abs(p.yaw-old.yaw)<.12&&
    Math.abs(p.alt-old.alt)<.042)return old
  const [x,z,yaw]=toVilla(p.x,p.z,p.yaw)
  const c=Math.cos(yaw),s=Math.sin(yaw),base=p.alt-home.alt
  const floor=(u,v)=>region.floor(x+u*c+v*s,z-u*s+v*c,base)
  const centre=floor(0,0)
  const height=(u,v)=>(floor(u,v)-centre)/Math.hypot(u,v)
  const across=grade(height(-.15,0),height(.15,0))
  const along=grade(height(0,-.24),height(0,.24))
  const plane=old||{rotation:new T.Quaternion()}
  plane.rotation.setFromUnitVectors(up,unit.set(-across,1,-along).normalize())
  plane.rise=1/unit.y
  Object.assign(plane,{x:p.x,z:p.z,yaw:p.yaw,alt:p.alt,across,along})
  return plane
}

// One instanced pair of contact patches per nearby walker. Their diffuse
// shade is separate from sunlight and follows each heel and toe in a step.
export function walkingContact(group){
  const n=30
  const shape=new T.PlaneGeometry(2,2)
  shape.setIndex([0,1,2,2,1,3])
  const clearance=new T.InstancedBufferAttribute(new Float32Array(n*2),2)
  clearance.setUsage(T.DynamicDrawUsage)
  shape.setAttribute('clearance',clearance)
  const material=new T.ShaderMaterial({
    wgslProgram:'contact/walker',transparent:true,depthWrite:false,
    blending:T.CustomBlending,blendSrc:T.DstColorFactor,blendDst:T.ZeroFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2
  })
  const mesh=new T.InstancedMesh(shape,material,n)
  mesh.name='Walking contact'
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count=0
  mesh.frustumCulled=mesh.visible=false
  mesh.renderOrder=-4
  mesh.position.copy(group.position)
  mesh.quaternion.copy(group.quaternion)
  group.parent.add(mesh)
  const matrix=new T.Matrix4()
  function refresh(people){
    let i=0
    for(const p of people.values()){
      if(!p.plane||!p.avatar?.root.visible)continue
      const {across,along}=p.plane
      const {rotation,position}=p.avatar.root
      const c=Math.cos(rotation.y),s=Math.sin(rotation.y)
      for(const foot of p.avatar.feet){
        const {x,z}=foot.shoe.position
        matrix.set(c,0,s,position.x+x*c+z*s,
          across,1,along,position.y+x*across+z*along,
          -s,0,c,position.z-x*s+z*c,0,0,0,1)
        mesh.setMatrixAt(i,matrix)
        clearance.setXY(i,foot.heelRise,foot.toeRise)
        i++
      }
    }
    mesh.count=i
    mesh.visible=i>0
    if(i){
      clearance.needsUpdate=true
      mesh.instanceMatrix.needsUpdate=true
    }
  }
  function dispose(){
    mesh.removeFromParent()
    mesh.dispose()
    shape.dispose()
    material.dispose()
  }
  return {refresh,dispose}
}
