import * as T from '../../vendor/three/three.module.js'
import {waveSurface} from './water-motion.js'
import {centreline} from './ferry-motion.js'

// Foam is drawn over the same displaced, curved water plane as the
// harbour. Positions remain on the recent route through turns. Each
// catamaran leaves paired jets inside the broader bow wave.
const vertex=`
${waveSurface}
attribute vec4 wash;
varying vec4 wake;
varying vec2 sea;
varying float wakeLength;
void main(){
  vec3 p=(modelMatrix*vec4(position.x,.298,position.z,1.)).xyz;
  float r=length(p.xz-cameraPosition.xz);
  if(r<88.)p.y+=displacement(p.xz,r);
  p.y-=r*r*.000000064;
  wake=wash;
  sea=p.xz;
  wakeLength=position.y;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const fragment=`
uniform float time,weatherMode,nightLevel;
uniform vec3 sceneGrade,diffuseFlux,solarFlux;
varying vec4 wake;
varying vec2 sea;
varying float wakeLength;
float washHash(vec2 p){
  vec3 v=fract(p.xyx*vec3(.1337,.1752,.1264));
  v+=dot(v,v.yxz+46.71);
  return fract((v.x+v.z)*v.y);
}
float washNoise(vec2 p){
  vec2 q=floor(p),u=fract(p);
  u*=u*(3.-2.*u);
  return mix(mix(washHash(q),washHash(q+vec2(1,0)),u.x),
             mix(washHash(q+vec2(0,1)),washHash(q+1.),u.x),u.y);
}
float plume(float d,float width){
  float t=d/width;
  return exp(-t*t);
}
void main(){
  float x=abs(wake.x);
  float lengthM=wake.y;
  float aft=max(.0,lengthM);
  float beam=wake.z;
  float power=wake.w;
  float fade=(1.-smoothstep(.216*wakeLength,wakeLength,aft));
  float pixel=max(length(fwidth(sea)),.006);
  float broad=washNoise(sea*.517-time*.395);
  float detail=washNoise(sea*2.847+time*.712);
  float grit=mix(.51,washNoise(sea*12.617-time*1.591),1.-smoothstep(.045,.427,pixel));
  float scatter=broad*.442+detail*.312+grit*.246;
  float churn=.5+.5*sin((lengthM+1.23*broad)*1.986+1.68*detail+time*1.322);
  float scallop=(scatter-.5)*(1.04+.048*aft);
  // Some churn forms ahead of the transoms along both chines.
  float bank=smoothstep(-1.4,.29,lengthM);
  float twin=beam*.728+.026*aft;
  float wash=plume(x-twin+scallop,.612+.115*aft+pixel*.639);
  float foam=wash*bank*mix(.516,1.,churn)*(.783+.316*power);
  float bubbles=plume(x-.518*beam,.924*beam+.133*aft)*bank;
  float outer=beam+.233*aft+.694+scallop;
  float m=x-outer;
  float echo=plume(m+1.76+.033*aft,.332+.026*aft);
  float front=plume(m,.514+.024*aft+.348*pixel);
  float line=sin(1.816*m-.427*aft+scatter*1.239+.196*time);
  float crest=front*(.558+.46*churn)+.574*echo*(.711+.289*line);
  float breaker=smoothstep(-2.,2.,lengthM)*crest;
  float flare=power*fade*(foam*.941+bubbles*.296+breaker*.714);
  // On the forward part of the hull, lengthM is mapped to -20..0.
  float entry=smoothstep(-20.,-17.69,lengthM)*(1.-smoothstep(-2.,1.14,lengthM));
  float bow=beam*(.814+.304*smoothstep(-20.,-9.,lengthM));
  float ridge=plume(x-bow-.329+scallop,.37+.237*detail+.153*pixel);
  flare+=entry*power*ridge*(.29+.71*churn);
  float opacity=clamp(flare*(.37+.87*smoothstep(.228,.624,scatter)),0.,.943);
  if(opacity<.008)discard;
  vec3 light=weatherMode>.5?sceneGrade*(.457*diffuseFlux+.543*solarFlux):vec3(1.);
  float white=smoothstep(.143,.894,flare*.51+scatter*.805);
  vec3 aerated=mix(vec3(.094,.221,.222),vec3(.684,.807,.821),white);
  // Fine bubbles scatter skylight even when the direct beam has
  // disappeared behind the horizon. Let the lit reflection through.
  float dark=nightLevel*step(.5,weatherMode);
  light+=dark*vec3(.044,.055,.086);
  gl_FragColor=vec4(light*aerated,opacity*(.878-.462*dark));
}`
function material(view){
  const wet=view.scene.children.find(m=>m.material?.uniforms?.spectrum)
  if(!wet)return null
  const src=wet.material.uniforms
  const uniforms={}
  for(const key of ['time','spectrum','isChoppy','weatherMode','windVector','windOffset',
    'sceneGrade','diffuseFlux','solarFlux','nightLevel'])uniforms[key]=src[key]||view.weather[key]
  if(Object.values(uniforms).some(v=>!v))return null
  return new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,
    transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,
    polygonOffsetFactor:-1,polygonOffsetUnits:-1,forceSinglePass:true})
}

export class FerryWash{
  constructor(root,view,quality){
    this.root=root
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
      needed+=d>320?32*3:d>104?51*5:129*17
    }
    if(!needed){
      if(this.mesh)this.mesh.visible=false
      return
    }
    this.mat??=material(this.view)
    if(!this.mat)return
    this.reserve(needed)
    let vertex=0,index=0
    for(const b of active){
      if(b.speed<.481||b.dist<4)continue
      const r=Math.hypot(x-b.x,z-b.z)
      if(r>this.radius)continue
      const turn=Math.max(0,Math.cos(b.course-b.r))
      const force=Math.min(1,(b.speed-.38)/6.82)*turn
      if(force<.018)continue
      const l=b.l,h=l*.5,w=b.w*.5,model=b.model
      const trail=Math.max(1,Math.min(b.dist-h,27+b.speed*15.87,214))
      const n=r>320?31:r>104?50:128
      const m=r>320?2:r>104?4:16
      for(let j=0;j<=n;j++){
        const t=j/n,d=t*t*(trail+l)-l
        const span=Math.min(w+2.263+Math.max(0,d)*.391,101)
        let a,c,dx,dz
        if(d<=0){
          a=model.x-d*model.s
          c=model.z+d*model.c
          dx=model.c;dz=model.s
        }else{
          const s=b.dist-h-d
          const [u,v]=centreline(b.path,s+3.9),[p,q]=centreline(b.path,s-3.9)
          const l=Math.max(.01,Math.hypot(u-p,v-q)),blend=Math.min(1,d/14)
          const at=centreline(b.path,s)
          a=at[0]*blend+(model.x-d*model.s)*(1-blend)
          c=at[1]*blend+(model.z+d*model.c)*(1-blend)
          dx=model.c*(1-blend)+(q-v)/l*blend
          dz=model.s*(1-blend)+(u-p)/l*blend
        }
        for(let k=0;k<=m;k++){
          const u=span*(2*k/m-1),offset=vertex*3,field=vertex*4
          this.p[offset]=a+u*dx-x
          this.p[offset+1]=trail
          this.p[offset+2]=c+u*dz-z
          this.field[field]=u
          this.field[field+1]=d<0?20*d/l:d
          this.field[field+2]=w
          this.field[field+3]=force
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
  }
}
