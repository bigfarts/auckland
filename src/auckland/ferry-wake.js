import * as T from '../../vendor/three/three.module.js'
import {FerrySpray,foamBlend} from './ferry-spray.js'
import {waveSurface} from './water-motion.js'
import {centreline} from './ferry-motion.js'

// The outer face of a catamaran is almost vertical amidships. Water
// rises against the bow, peels away from it at the shoulder, then
// drops into a broken standing wave alongside the hull.
const profile=`
float chine(float side,float d,float beam,float astern){
  float ratio=mix(.845,.96,astern);
  float w=mix(ratio,1.01,smoothstep(-20.,-17.53,d));
  float push=.734*smoothstep(-18.92,-14.8,d);
  return beam*w+.057+push+.031*side;
}
float plume(float d,float width){
  float t=d/width;
  return exp(-t*t);
}
`

// Foam is drawn over the same displaced, curved water plane as the
// harbour. Positions remain on the recent route through turns. Each
// catamaran leaves paired jets inside the broader bow wave.
const vertex=`
${waveSurface}
${profile}
attribute vec4 wash;
varying vec4 wake;
varying vec2 sea;
varying float wakeLength;
void main(){
  vec3 p=(modelMatrix*vec4(position.x,.298,position.z,1.)).xyz;
  float r=length(p.xz-cameraPosition.xz);
  if(r<88.)p.y+=displacement(p.xz,r);
  // Lift the crest independently of the ambient swell. The transverse
  // stations below are closer together near the waterline.
  float d=wash.y,x=abs(wash.x),w=wash.z;
  float v=abs(wash.w)*(1.-smoothstep(64.,219.,r));
  float reversing=step(wash.w,0.);
  float front=chine(sign(wash.x),d,w,reversing);
  float lump=sin(d*1.037+.358*wash.x-2.711*time);
  float wave=sin(d*2.857-.62*wash.x-4.21*time);
  float climb=(.126+.158*plume(d+16.88,2.734))*(.923+.279*lump+.251*wave);
  float bow=plume(x-front,.691+.113*lump)*climb;
  float chineWave=smoothstep(-20.,-19.42,d)*(1.-smoothstep(-7.,2.,d));
  float aft=max(0.,d);
  float jet=plume(x-.684*w,.987+.137*aft);
  float prop=(.279+.099*wave+.086*lump)*jet;
  float flank=x-w-.89-.217*aft;
  float edge=plume(flank,.74+.016*aft)*(.126+.043*lump);
  float tail=smoothstep(-1.5,.7,d)*(1.-smoothstep(5.,40.,aft));
  p.y+=v*((prop+edge)*tail+bow*chineWave);
  p.y-=r*r*.000000064;
  wake=wash;
  sea=p.xz;
  wakeLength=position.y;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const fragment=`
${profile}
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
void main(){
  float x=abs(wake.x);
  float lengthM=wake.y;
  float aft=max(.0,lengthM);
  float beam=wake.z;
  float power=abs(wake.w);
  float fade=(1.-smoothstep(.216*wakeLength,wakeLength,aft));
  float pixel=max(length(fwidth(sea)),.006);
  float broad=washNoise(sea*.517-time*.395);
  float detail=washNoise(sea*2.847+time*.712);
  float grit=mix(.51,washNoise(sea*12.617-time*1.591),1.-smoothstep(.045,.327,pixel));
  float crenel=mix(.51,washNoise(sea*27.122+time*2.671),1.-smoothstep(.025,.097,pixel));
  float scatter=broad*.442+detail*.312+grit*.246;
  float churn=clamp(.52*(grit+detail)+.26*sin(lengthM*.743+9.77*broad+time),.0,1.);
  float scallop=(scatter-.5)*(1.346+.032*aft);
  // Some churn forms ahead of the transoms along both chines.
  float bank=smoothstep(-1.4,.29,lengthM);
  // A pair of bright boils immediately aft of the screws feeds
  // streaks of bubbles that fan out and break up downstream.
  float twin=beam*.676+.011*aft+.349*sin(.176*aft-.592*time+1.31*broad);
  float ripple=washNoise(vec2(wake.x*1.083+.404*broad,lengthM*.236+time*.178));
  float breaks=smoothstep(.144,.832,ripple*.459+scatter*.541);
  float disturbance=sin(2.683*wake.x+3.617*detail+.638*aft-.337*time);
  float wash=plume(x-twin+scallop,1.172+.056*aft+pixel*.531);
  float foam=wash*bank*mix(.411,1.061,churn)*(.814+.467*power);
  float fringe=plume(x-.624*beam,.412*beam+.078*aft)*bank;
  float bubbles=fringe*(.537+.734*breaks+.281*disturbance);
  float outer=beam+.217*aft+.881+scallop;
  float m=x-outer;
  float echo=plume(m+1.41+.047*aft,.423+.017*aft);
  float front=plume(m,.518+.016*aft+.432*pixel);
  float line=sin(1.816*m-.427*aft+scatter*1.239+.196*time);
  float crest=front*(.538+.51*churn)+.574*echo*(.711+.289*line);
  float breaker=smoothstep(-2.,2.,lengthM)*crest;
  float flank=plume(x-.99*beam-.118*aft+scallop,.439+.036*aft);
  float flare=power*fade*(foam*1.074+bubbles*.269+breaker*.347+bank*flank*.316);
  float entry=smoothstep(-19.71,-16.146,lengthM)*(1.-smoothstep(-.83,1.65,lengthM));
  float edge=chine(sign(wake.x),lengthM,beam,step(wake.w,0.));
  float shoulder=plume(lengthM+15.97,3.624);
  float collar=plume(x-edge+scallop*.613,.426+.283*detail+.247*pixel);
  float fringeLine=plume(x-edge-1.187+.962*scallop,.302+detail*.538);
  float skin=plume(x-beam-.198,.521+.291*detail);
  float ridge=collar*(.392+.84*churn+.234*shoulder)+.536*skin*(.427+.484*breaks);
  ridge+=fringeLine*.38*smoothstep(-18.41,-11.88,lengthM)*(.768+.42*disturbance);
  flare+=entry*power*ridge*(.23+.668*smoothstep(.296,1.,power));
  float movement=.488+.639*breaks+.168*disturbance+.361*crenel;
  float opacity=clamp(flare*movement*(.341+.827*smoothstep(.231,.649,scatter)),0.,.963);
  float rim=beam+2.214+.388*aft*min(1.,aft*.0714);
  opacity*=smoothstep(.042,.823+.037*aft,rim-x);
  if(opacity<.006)discard;
  vec3 light=weatherMode>.5?sceneGrade*(.457*diffuseFlux+.543*solarFlux):vec3(1.);
  float white=smoothstep(.154,.986,flare*.468+scatter*.721+grit*.167);
  vec3 aerated=mix(vec3(.084,.203,.204),vec3(.756,.852,.838),white);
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
