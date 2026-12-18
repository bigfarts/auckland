import * as T from '../../vendor/three/three.module.js'
import {FerrySpray,foamBlend} from './ferry-spray.js'
import {centreline} from './ferry-motion.js'

// Foam is drawn over the same displaced, curved water plane as the
// harbour. Positions remain on the recent route through turns. Each
// catamaran leaves paired jets inside the broader bow wave.
function material(view){
  const wet=view.scene.children.find(m=>m.material?.uniforms?.spectrum)
  if(!wet)return null
  const src=wet.material.uniforms
  const uniforms={}
  for(const key of ['time','spectrum','isChoppy','weatherMode','windVector','windOffset',
    'sceneGrade','diffuseFlux','solarFlux','nightLevel'])uniforms[key]=src[key]||view.weather[key]
  if(Object.values(uniforms).some(v=>!v))return null
  return new T.ShaderMaterial({wgslProgram:'ferry/wake',uniforms,
    ...foamBlend,side:T.DoubleSide,polygonOffset:true,
    polygonOffsetFactor:-1,polygonOffsetUnits:-1,forceSinglePass:true})
}

export class FerryWash{
  constructor(root,view,quality){
    this.root=root
    this.quality=quality
    this.view=view
    this.radius=[916,1711,2380][quality]
  }
  reserve(rows){
    if(rows<=this.capacity)return
    const count=this.capacity=Math.max(512,2**Math.ceil(Math.log2(rows)))
    const geo=new T.BufferGeometry()
    this.p=new Float32Array(count*3)
    this.field=new Float32Array(count*4)
    this.i=new Uint32Array(count*6)
    const attr=(data,n)=>new T.BufferAttribute(data,n).setUsage(T.DynamicDrawUsage)
    geo.setAttribute('position',attr(this.p,3))
    geo.setAttribute('wash',attr(this.field,4))
    geo.setIndex(attr(this.i,1))
    if(!this.mesh){
      this.mesh=new T.Mesh(geo,this.mat)
      this.mesh.frustumCulled=false
      this.mesh.renderOrder=83
      this.mesh.name='Ferry bow waves and propeller wash'
      this.root.add(this.mesh)
    }else{
      this.mesh.geometry.dispose()
      this.mesh.geometry=geo
    }
  }
  update(active,x,z){
    let needed=0
    for(const b of active){
      if(b.speed<.481||b.dist<4)continue
      const d=Math.hypot(x-b.x,z-b.z)
      if(d>this.radius)continue
      needed+=d>320?32*3:d>104?51*5:145*25
    }
    if(!needed){
      if(this.mesh)this.mesh.visible=false
      if(this.spray)this.spray.mesh.visible=false
      return
    }
    this.mat??=material(this.view)
    if(!this.mat)return
    this.reserve(needed)
    if(this.spray)this.spray.count=0
    let vertex=0,index=0
    for(const b of active){
      if(b.speed<.481||b.dist<4)continue
      const r=Math.hypot(x-b.x,z-b.z)
      if(r>this.radius)continue
      const course=Math.cos(b.course-b.r)
      const direction=course<0?-1:1
      const force=Math.min(1,(b.speed-.354)/8.216)*Math.abs(course)
      if(force<.018)continue
      const l=b.l,h=l*.5,w=b.w*.5,model=b.model
      // Reverse thrust sweeps toward the bow. Start the trailing strip
      // there while backing out, and shorten it near the landing.
      const c0=model.c*direction,s0=model.s*direction
      const cx=b.x-s0*h,cz=b.z+c0*h
      if(this.quality>0&&r<142&&force>.111){
        this.spray??=new FerrySpray(this.root,this.quality,this.mat.uniforms)
        this.spray.add(cx-x,cz-z,c0,s0,b,direction*b.speed*Math.abs(course))
      }
      const trail=Math.max(1,Math.min(b.dist-h,27+b.speed*15.87,214))
      const n=r>320?31:r>104?50:144
      const m=r>320?2:r>104?4:24
      const offsets=m===24?[0,w*.331,w*.522,w*.657,w*.763,w*.85,w*.92,w,
        w+.314,w+.697,w+1.184,w+1.857,w+2.263]:null
      const stern=Math.min(trail*.55,8)
      for(let j=0;j<=n;j++){
        const t=j/n
        let d=t*t*(trail+l)-l
        if(offsets){
          const h=(j-92)/(n-92)
          d=j<=92?j/92*(stern+l)-l:stern+(trail-stern)*h*(.143+.857*h)
        }
        const span=Math.min(w+2.263+Math.max(0,d)*.391,101)
        let a,c,dx,dz
        if(d<=0){
          a=cx-d*s0
          c=cz+d*c0
          dx=c0;dz=s0
        }else{
          const s=b.dist-h-d
          const [u,v]=centreline(b.path,s+3.9),[p,q]=centreline(b.path,s-3.9)
          const l=Math.max(.01,Math.hypot(u-p,v-q)),blend=Math.min(1,d/14)
          const at=centreline(b.path,s)
          a=at[0]*blend+(cx-d*s0)*(1-blend)
          c=at[1]*blend+(cz+d*c0)*(1-blend)
          dx=c0*(1-blend)+(q-v)/l*blend
          dz=s0*(1-blend)+(u-p)/l*blend
        }
        for(let k=0;k<=m;k++){
          const offset=vertex*3,field=vertex*4
          let u=span*(2*k/m-1)
          if(offsets&&d<14){
            const k0=k-12
            const base=Math.sign(k0)*offsets[Math.abs(k0)]
            u=base+(u-base)*Math.max(0,d/14)
          }
          this.p[offset]=a+u*dx-x
          this.p[offset+1]=trail
          this.p[offset+2]=c+u*dz-z
          this.field[field]=u
          this.field[field+1]=d<0?20*d/l:d
          this.field[field+2]=w
          this.field[field+3]=force*direction
          if(j&&k){
            const prev=vertex-(m+1)
            this.i[index++]=prev-1;this.i[index++]=prev;this.i[index++]=vertex
            this.i[index++]=prev-1;this.i[index++]=vertex;this.i[index++]=vertex-1
          }
          vertex++
        }
      }
    }
    const geo=this.mesh.geometry
    this.mesh.visible=index>0
    this.mesh.position.set(x,0,z)
    for(const a of Object.values(geo.attributes)){
      a.clearUpdateRanges()
      a.addUpdateRange(0,vertex*a.itemSize)
      a.needsUpdate=true
    }
    geo.index.clearUpdateRanges()
    geo.index.addUpdateRange(0,index)
    geo.index.needsUpdate=true
    geo.setDrawRange(0,index)
    this.spray?.draw(x,z)
  }
}
