import * as T from '../../vendor/three/three.module.js'

// A single instance per nearby vessel. The seeds stay with that vessel
// while it moves, turn after turn, and do not require particle history
// on a time jump. Distances in the vessel frame are in metres.
const vertex=`
uniform float time;
attribute vec4 boat;
attribute vec4 motion;
attribute vec4 launch;
varying vec2 uvSpray;
varying vec2 fade;
void main(){
  vec2 side=boat.zw,ahead=vec2(side.y,-side.x);
  float w=motion.x,l=motion.y;
  float speed=abs(motion.z);
  float power=smoothstep(1.4,9.7,speed);
  float astern=step(motion.z,0.);
  float bow=step(0.,position.z);
  float index=abs(position.z);
  float band=launch.z;
  float seed=motion.w+launch.w;
  float mist=step(.732,launch.y);
  // Ballistic motion with a short period for droplets shed from the
  // leading edge. Finer spray is blown further from the breaking crest.
  float v=(1.531+power*1.057)*(.54+.613*launch.x+.356*mist);
  float life=v*(2./9.81);
  float age=fract(time/life+seed)*life;
  float cycle=floor(time/life+seed);
  float chop=sin(2.342*cycle+seed*15.261);
  float lift=age*(v-4.905*age);
  float launchZone=(1.197+7.219*band*band)+chop*.371;
  float origin=mix(-.19-.724*band,l-launchZone,bow);
  float d=origin-age*(.356+.742*launch.y)*speed;
  float beam=mix(.534+.224*launch.y,.891+.127*min(1.,launchZone*.322),bow);
  float spread=mix(1.384,.893,launch.x)+.342*chop;
  float outboard=beam*w+.183*launch.x+age*spread*(.698+.773*power);
  outboard+=mist*.443*age;
  float s=2.*step(.5,index)-1.;
  vec2 xz=boat.xy+d*ahead+side*(s*outboard);
  float y=.329+lift*(.581+power*.599)*mix(.894,.642,bow)+.076*chop;
  vec4 p=modelViewMatrix*vec4(xz.x,y,xz.y,1.);
  // Face each tuft into the wind of passage. The viewpoint projection
  // then compresses the along-hull component when seen end-on.
  vec2 velocity=side*(s*.494)-ahead;
  vec3 tangent=mat3(modelViewMatrix)*vec3(velocity.x,.354-.482*age/life,velocity.y);
  float z=clamp(-p.z,1.,282.);
  vec2 axis=normalize(tangent.xy+vec2(.057*chop,-.043));
  vec2 crossAxis=vec2(-axis.y,axis.x);
  float radius=mix(.044+.073*launch.x,.007+.013*launch.x,mist)*(.671+.531*power);
  float shrink=min(1.,radius*654./z);
  float size=max(radius,z*.00119);
  vec2 stretch=axis*(position.x*(1.237+.654*(1.-mist)))+.708*crossAxis*position.y;
  p.xy+=stretch*size;
  uvSpray=position.xy;
  float alpha=(.631+.339*chop)*smoothstep(1.12,4.638,speed)*shrink;
  alpha*=mix(1.,.662*smoothstep(2.32,7.03,speed),bow);
  alpha*=1.-smoothstep(74.,132.,z);
  alpha*=smoothstep(0.,.097,age/life)*(1.-smoothstep(.633,1.,age/life));
  fade=vec2(alpha*(.761-.477*astern),.673+.171*chop+.121*mist);
  gl_Position=projectionMatrix*p;
}`
const fragment=`
uniform float weatherMode,nightLevel;
uniform vec3 sceneGrade,diffuseFlux,solarFlux;
varying vec2 uvSpray;
varying vec2 fade;
void main(){
  float radius=dot(uvSpray,uvSpray);
  vec2 bits=uvSpray*vec2(11.41,5.127)+floor(fade*93.);
  vec3 v=fract(floor(bits).xyx*vec3(.1231,.3391,.7846));
  v+=dot(v,v.yzx+46.71);
  float grain=fract((v.x+v.z)*v.y);
  float foam=1.-smoothstep(.002,.881,radius);
  foam*=mix(.098+1.413*grain,.674,smoothstep(.241,1.11,length(fwidth(bits))));
  float alpha=foam*fade.x;
  if(alpha<.011)discard;
  float dark=nightLevel*step(.5,weatherMode);
  vec3 light=weatherMode>.5?sceneGrade*(.523*diffuseFlux+.477*solarFlux):vec3(1.);
  light+=dark*vec3(.044,.055,.086);
  gl_FragColor=vec4(light*fade.y*vec3(.843,.923,.929),alpha*(.92-.61*dark));
}`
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
    const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,
      ...foamBlend,uniforms})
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
