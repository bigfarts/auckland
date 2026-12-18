import * as T from '../../vendor/three/three.module.js'
import {sunDir} from '../materials.js'

// A separate, stable solar view for the next few kilometres. Only the
// outer shells and analytic crowns are required to cast these shadows.
export const broadDaylight=`
  uniform highp sampler2DShadow longSun;
  uniform mat4 longClip;
  uniform float longBias;
  float longShadow(vec3 place,vec3 n){
    if(longBias<=0.)return 1.;
    vec3 p=(longClip*vec4(place+longBias*n,1.)).xyz;
    float rim=max(max(abs(p.x-.5),abs(p.y-.5)),abs(p.z-.5));
    if(rim>=.5)return 1.;
    p.z-=.000263;
    vec2 d=vec2(.371,.16)/vec2(textureSize(longSun,0));
    vec2 a=vec2(-d.y,d.x);
    float beam=.25*(texture(longSun,p+vec3(d,0.))+texture(longSun,p-vec3(d,0.))
      +texture(longSun,p+vec3(a,0.))+texture(longSun,p-vec3(a,0.)));
    return mix(beam,1.,smoothstep(.418,.5,rim));
  }
`

export class LongSun{
  constructor(view,root,quality,opts){
    this.view=view
    this.scene=new T.Scene()
    this.root=new T.Group()
    this.root.position.copy(root.position)
    this.root.quaternion.copy(root.quaternion)
    this.scene.add(this.root)
    const n=[1536,3072,4096][quality]
    const r=[985,1643,2118][quality]
    this.n=n
    this.r=r
    const depth=new T.DepthTexture(n,n,T.UnsignedIntType)
    depth.compareFunction=T.LessEqualCompare
    depth.minFilter=depth.magFilter=T.LinearFilter
    this.target=new T.WebGLRenderTarget(n,n,{depthTexture:depth})
    this.camera=new T.OrthographicCamera(-r,r,r,-r,1,2300)
    this.camera.up.set(0,0,-1)
    this.buildings=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})
    this.uniforms={longSun:{value:null},longClip:{value:new T.Matrix4()},longBias:{value:0}}
    this.x=this.z=1e8
    this.dirty=0
    this.time=0
    if(opts.get('longShadows')!=='0')view.drawLandscapeShadows=p=>this.refresh(p)
  }
  caster(source,material=this.buildings){
    const copy=new T.Mesh(source.geometry,material)
    copy.position.copy(source.position)
    copy.scale.copy(source.scale)
    copy.quaternion.copy(source.quaternion)
    this.root.add(copy)
    this.dirty++
    return copy
  }
  refresh(p){
    const t=performance.now()
    const dx=p.x-this.x,dz=p.z-this.z
    if(dx*dx+dz*dz<27556&&(!this.dirty||t<this.time&&this.dirty<9))return
    this.x=p.x;this.z=p.z
    this.time=t+171;this.dirty=0
    const {view,camera,uniforms,r,n}=this
    const target=new T.Vector3(p.x,(view.region?.shadowBase??0)+24,p.z)
    const right=new T.Vector3().crossVectors(camera.up,sunDir).normalize()
    const up=new T.Vector3().crossVectors(sunDir,right)
    const step=2*r/n
    for(const axis of [right,up]){
      const k=target.dot(axis)
      target.addScaledVector(axis,step*Math.round(k/step)-k)
    }
    camera.position.copy(target).addScaledVector(sunDir,1210)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    uniforms.longClip.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1)
      .multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse)
    const {renderer}=view
    const prev=renderer.getRenderTarget()
    renderer.setRenderTarget(this.target)
    renderer.render(this.scene,camera)
    renderer.setRenderTarget(prev)
    uniforms.longSun.value=this.target.depthTexture
    uniforms.longBias.value=.611*step
  }
}
