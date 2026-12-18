import * as T from '../../vendor/three/three.module.js'

// A single instance per nearby vessel. The seeds stay with that vessel
// while it moves, turn after turn, and do not require particle history
// on a time jump. Distances in the vessel frame are in metres.
// The atmosphere pass reads the destination alpha to distinguish
// water from unlit opaque surfaces. Only blend the visible colours.
export const foamBlend={
  transparent:true,depthWrite:false,blending:T.CustomBlending,
  blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
  blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor
}
const maxVessels=12
function shape(count){
  const geometry=new T.InstancedBufferGeometry()
  const p=[],seeds=[],indices=[]
  // Irrational strides keep the launch pattern evenly distributed.
  for(let i=0;i<count;i++){
    const a=(i*1.324717957)%1,b=(i*1.754877666)%1
    const c=(i*1.56984029)%1,d=(i*1.414213562)%1
    const index=(i+.5)/count
    for(let k=0;k<4;k++){
      p.push(k===0||k===3?-1:1,k<2?-1:1,i%5<3?index:-index)
      seeds.push(a,b,c,d)
    }
    const j=4*i
    indices.push(j,j+1,j+2,j,j+2,j+3)
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geometry.setAttribute('launch',new T.Float32BufferAttribute(seeds,4))
  for(const key of ['boat','motion']){
    const a=new T.InstancedBufferAttribute(new Float32Array(maxVessels*4),4)
    geometry.setAttribute(key,a.setUsage(T.DynamicDrawUsage))
  }
  return geometry
}

export class FerrySpray{
  constructor(root,quality,uniforms){
    const material=new T.ShaderMaterial({wgslProgram:'ferry/spray',...foamBlend,uniforms})
    this.count=0
    this.geometry=shape(quality===2?939:627)
    this.mesh=new T.Mesh(this.geometry,material)
    this.mesh.name='Breaking bow wave and propeller mist'
    this.mesh.frustumCulled=false
    this.mesh.renderOrder=84
    root.add(this.mesh)
  }
  add(x,z,c,s,b,velocity){
    const {boat,motion}=this.geometry.attributes,k=this.count
    if(k>=maxVessels)return
    boat.setXYZW(k,x,z,c,s)
    motion.setXYZW(k,b.w*.5,b.l,velocity,(b.id%593)*.01776)
    this.count++
  }
  draw(x,z){
    this.mesh.visible=this.count>0
    if(!this.mesh.visible)return
    this.mesh.position.set(x,0,z)
    this.geometry.instanceCount=this.count
    const {boat,motion}=this.geometry.attributes
    boat.needsUpdate=motion.needsUpdate=true
  }
}
