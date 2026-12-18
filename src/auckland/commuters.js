import {fetchAsset,loadImage} from '../asset-load.js'
import * as T from '../../vendor/three/three.module.js'
import chassis from './chassis.json' with {type:'json'}
import {probeOrigin,localReflection} from '../reflections.js'
import {asset,reflectedStreet,sunDir} from '../materials.js'
import {regionalSun} from './daylight.js'
import {noise,hash} from './world.js'
import {contact} from './contact.js'
import {StreetTraffic} from './street-traffic.js'
import {gateFrame} from './streetscape-gates.js'
import {Flow,pointOnLane} from './flow.js'
import {home,toRegion,toVilla} from './archive.js'
import {vehicleOptic} from './night-lamps-vehicles.js'

const coats=[0xf3f4f4,0xf6f2ed,0xdae0e0,0xfdfcf7,0xdbdcd9,0xf2f4f8,0xdde2e1,0xebe9e2,
  0xa4a9aa,0xbdc5cb,0xbbbcba,0x6f7479,0x545958,0x363c43,0x1c2024,0x161716,0x111519,0x262934,
  0x364856,0x2d5272,0x1a5086,0x701012,0x891a11,0x233333,0x3d4141,0xe3e5e7,0xc8c6be].map(n=>new T.Color(n))
export {vehicleLengths} from './fleet.js'
import {lengthOf} from './fleet.js'
const models=[3,0,2,1,4,3,2,2,1,4,5,6,0,4,1,2,6,3]

function plates(){
  const source=document.createElement('canvas')
  source.width=1536;source.height=512
  const ctx=source.getContext('2d')
  ctx.fillStyle='#f1f0eb';ctx.fillRect(0,0,source.width,source.height)
  ctx.fillStyle='#151b20';ctx.textAlign='center';ctx.font='bold 51px Arial, sans-serif'
  const letters='ABCDEFHJKLMNPRSTUVWXY'
  for(let i=0;i<64;i++){
    const x=(i%8)*192,y=Math.floor(i/8)*64
    const prefix=[0,1,2].map(n=>letters[hash(i+1,n,78)%letters.length]).join('')
    ctx.fillText(prefix+(hash(i,8,973)%900+100),x+96,y+50,169)
    ctx.fillRect(x+9,y+7,3,3);ctx.fillRect(x+179,y+7,3,3)
  }
  const tex=new T.CanvasTexture(source)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  return tex
}
const wheels=`
attribute float panel;
attribute float grade;
attribute vec4 transit;
uniform vec3 axles;
varying vec4 vMetal;
varying vec3 vMotion;
`
const rotateWheel=`
  vMetal=vec4(panel,grade,transit.z,transit.w);
  vMotion=position;
  if(transit.z<64.&&(panel==10.||panel==13.||panel==14.||panel==15.))transformed=vec3(0.);
  if(panel==4.||panel==7.||panel==11.||panel==12.){
    vec2 pivot=vec2(axles.z,position.z<.5*(axles.x+axles.y)?axles.x:axles.y);
    mat2 spin=mat2(transit.x,transit.y,-transit.y,transit.x);
    transformed.yz=spin*(transformed.yz-pivot)+pivot;
    transformed.y=max(.003,transformed.y);
    vMotion.yz=transformed.yz;
  }
`
const surface=`
${vehicleOptic}
uniform sampler2D headlights;
uniform sampler2D numbers;
uniform samplerCube reflectedStreet;
uniform vec3 axles;
${localReflection}
varying vec4 vMetal;
varying vec3 vMotion;
`
const coat=`
  vec3 finish=texture2D(map,vMapUv).rgb;
  vec3 tint=vColor.xyz;
  #ifdef TRANSMITTING_WINDOWS
    // The two near tiers draw their glazing in an isolated span.
    // Let the compiler strip all paint, lamps and trim in those passes.
    const float kind=1.;
  #else
    float kind=floor(vMetal.x+.5);
  #endif
  bool body=kind==0.||kind==5.;
  bool glass=kind==1.;
  float paint=kind==5.?1.:smoothstep(.167,.874,finish.g);
  float chrome=kind==0.?smoothstep(.917,1.,finish.b)*(1.-paint):0.;
  float groundShade=mix(.36,1.,smoothstep(.066,.644,vMotion.y));
  float seed=fract(vMetal.z*.618033);
  bool cabin=kind==8.||kind==10.||kind==13.||kind==14.||kind==15.;
  vec3 light=vec3(0.);
  if(body){
    // The atlas carries panel shading and trim. Reserve headroom for
    // glints on white cars and a faint road film below the door moulding.
    vec3 bound=vec3(.006+pow(finish.r,2.14)*(.47+.47*smoothstep(.18,.49,finish.b)));
    float pearl=smoothstep(.33,.91,dot(tint,vec3(.213,.715,.072)));
    float dust=(.017+.061*seed)*(1.-smoothstep(.156,.688,vMotion.y));
    vec3 coatColour=mix(tint*(1.-.168*pearl),vec3(.158,.143,.127),dust);
    diffuseColor.rgb=kind==5.?coatColour:mix(bound,coatColour*pow(max(.003,finish.r),1.236),paint);
  }
  else if(glass)diffuseColor.rgb=vec3(.016,.026,.029);
  else if(kind==2.){
    vec3 plastic=texture2D(headlights,vMapUv).rgb;
    diffuseColor.rgb=plastic;
    light=plastic*(vMotion.z>.0?.044:.119);
    if(vMotion.z<0.&&vMetal.w<0.)light+=vec3(3.43,.044,.016)*smoothstep(.08,.481,plastic.r-plastic.g);
    light+=vehicleLens(plastic,vMotion.z,vMetal);
  }else if(kind==4.)diffuseColor.rgb=vec3(.673,.676,.669)*vMetal.y;
  else if(kind==6.){
    vec2 place=vec2(mod(vMetal.z,8.),mod(floor(vMetal.z*.125),8.));
    diffuseColor.rgb=texture2D(numbers,(vMapUv+place)*.125).rgb;
  }else if(kind==7.){
    float ring=1.-smoothstep(.537,.624,length(vMapUv));
    diffuseColor.rgb=mix(vec3(.021,.02,.0195),vec3(.237,.221,.21),ring);
  }else if(kind==11.){
    // The tyre profile carries the moulded tread, bead and contact
    // shading. Leave a narrow band of road dust above the shoulder.
    float axle=vMotion.z<.5*(axles.x+axles.y)?axles.x:axles.y;
    float radius=length(vMotion.yz-vec2(axles.z,axle))/axles.z;
    float wear=smoothstep(.682,.891,radius)*(1.-smoothstep(.925,.986,radius));
    diffuseColor.rgb=vMetal.y*vMetal.y*mix(vec3(.94,.97,1.),vec3(1.48,1.391,1.282),wear);
  }else if(kind==8.||kind==9.||kind==12.||kind==16.){
    diffuseColor.rgb=vMetal.y*vMetal.y*vec3(.98,1.,1.035);
  }else if(kind==10.){
    diffuseColor.rgb=vMetal.y*mix(vec3(.112,.058,.033),vec3(.595,.334,.225),seed);
  }else if(kind==13.){
    diffuseColor.rgb=vMetal.y*mix(vec3(.018,.035,.06),vec3(.091,.074,.064),fract(seed*8.63));
  }else if(kind==14.)diffuseColor.rgb=vec3(.046,.033,.022)*vMetal.y*(.15+1.4*fract(seed*3.97));
  else if(kind==15.)diffuseColor.rgb=vec3(.006,.006,.005);
  else diffuseColor.rgb=vec3(.012,.013,.014);
  diffuseColor.rgb*=groundShade;
`
const shine=`
  if(cabin)outgoingLight*=.191+.181*smoothstep(.61,1.57,vMotion.y);
  if(body&&!gl_FrontFacing){
    outgoingLight=mix(vec3(.0024,.0033,.0038),vec3(.016,.017,.016),smoothstep(.91,1.62,vMotion.y));
  }else if(glass||kind==16.||(body&&paint>.001)){
    vec3 eye=normalize(vViewPosition);
    float ci=clamp(abs(dot(normal,eye)),0.,1.);
    float fresnel=pow(1.-ci,5.);
    vec3 vector=transformNormalByInverseViewMatrix(reflect(-eye,normal),viewMatrix);
    // The scene environment is a filtered PMREM. Glossy reflections
    // need the original directional street radiance and surface depth.
    float footprint=glass?.47:kind==16.?.6:mix(1.89,1.16,paint);
    vec3 horizonRay=streetRay(vector,vViewPosition,footprint);
    vec3 environment=min(vec3(5.2),textureLod(reflectedStreet,horizonRay,footprint).rgb);
    if(kind==16.)outgoingLight=outgoingLight*.06+environment*.723;
    else if(body){
      // The local street probe and the PMREM both contain skylight.
      // Replace the latter's specular lobe on clear-coated panels
      // while keeping the sun reflection and bare trim intact.
      // Model the mica base and clear binder together. Light reflected
      // by the flakes passes through pigment twice, while sun glints
      // and the grazing reflection from the top layer stay neutral.
      float peak=max(tint.r,max(tint.g,tint.b));
      vec3 flake=(tint+.024)/(peak+.024);
      vec3 sheen=environment*mix(flake,vec3(1.),.165+.835*fresnel*fresnel);
      float film=(.041+.415*fresnel)*groundShade;
      vec3 base=max(outgoingLight-reflectedLight.indirectSpecular,vec3(0.));
      outgoingLight=mix(outgoingLight,mix(base,sheen,film),paint);
    }else{
      // Green-grey solar-control lamination on the passenger glazing.
      vec3 glazing=environment*vec3(.831,.904,.675);
      #ifdef TRANSMITTING_WINDOWS
        // Fresnel transmission through the two surfaces of a laminated pane.
        // The rear of a second pane shows the dark cabin reflected in it.
        float nt=1.521;
        float ct=sqrt(1.-(1.-ci*ci)/(nt*nt));
        float a=(ci-nt*ct)/(ci+nt*ct);
        float b=(nt*ci-ct)/(nt*ci+ct);
        float f=.5*(a*a+b*b);
        float specular=2.*f/(1.+f);
        float transmission=mix(.486+.13*seed,.797,smoothstep(-.37,.25,vMotion.z));
        diffuseColor.a=1.-pow(transmission,1./ct)*(1.-specular);
        #ifdef FLIP_SIDED
          outgoingLight=vec3(.005,.008,.007);
        #else
          outgoingLight=vec3(.006,.010,.009)+glazing*specular/diffuseColor.a;
        #endif
      #else
        outgoingLight=mix(vec3(.007,.012,.011),glazing,.081+.607*fresnel);
      #endif
    }
  }
  outgoingLight*=abs(vMetal.w);
  outgoingLight+=light;
  #include <opaque_fragment>
  #ifndef TRANSMITTING_WINDOWS
    if(vMetal.z>=64.)gl_FragColor.a=.125;
    else if(body)gl_FragColor.a=.5625;
  #endif
`
function coating(mat,m,number,windowPane=false){
  const {map,headlights,info}=m
  const paint=new T.MeshStandardMaterial({map,side:T.DoubleSide})
  const dims=new T.Vector3(info.axles[0],info.axles[1],info.radius)
  if(windowPane){
    paint.transparent=true;paint.depthWrite=true
    paint.forceSinglePass=false
    paint.blending=T.CustomBlending
    paint.blendSrc=T.SrcAlphaFactor
    paint.blendDst=T.OneMinusSrcAlphaFactor
    paint.blendSrcAlpha=T.ZeroFactor;paint.blendDstAlpha=T.ZeroFactor
  }
  paint.customProgramCacheKey=()=> 'Auckland vehicle finishes '+windowPane
  paint.onBeforeCompile=s=>{
    if(windowPane)s.defines={...s.defines,TRANSMITTING_WINDOWS:1}
    Object.assign(s.uniforms,{numbers:{value:number},axles:{value:dims},reflectedStreet,probeOrigin,
      headlights:{value:headlights}})
    s.vertexShader=wheels+s.vertexShader
      .replace('#include <defaultnormal_vertex>',`
        if(panel==4.||panel==7.||panel==11.||panel==12.)objectNormal.yz=mat2(transit.x,transit.y,-transit.y,transit.x)*objectNormal.yz;
        #include <defaultnormal_vertex>`)
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+rotateWheel)
    s.fragmentShader=surface+s.fragmentShader
      .replace('#include <map_fragment>',coat)
      .replace('#include <color_fragment>','')
      .replace('#include <roughnessmap_fragment>',`
        float roughnessFactor=glass?.136:body?mix(.519-.207*chrome,.254,paint):kind==2.?.212:kind==4.||kind==12.?.322:kind==9.?.284:kind==7.||kind==11.?.813:.642;`)
      .replace('#include <metalnessmap_fragment>',`
        float metalnessFactor=body?.024+.696*chrome:kind==4.||kind==12.?.624:kind==9.?.224:.024;`)
      .replace('#include <opaque_fragment>',shine)
  }
  return regionalSun(paint,mat.overview)
}
function geometry(data,offset,r){
  const g=new T.BufferGeometry()
  const read=(type,[k,n])=>new type(data,offset+k,n)
  const raw=read(Int16Array,r.p)
  g.setAttribute('position',new T.BufferAttribute(Float32Array.from(raw,u=>u/9500),3))
  g.setAttribute('normal',new T.BufferAttribute(read(Int8Array,r.n),3,true))
  const uv=new T.Float16BufferAttribute(0,2)
  uv.array=read(Uint16Array,r.uv);uv.count=uv.array.length/2
  g.setAttribute('uv',uv)
  g.setAttribute('panel',new T.BufferAttribute(read(Uint8Array,r.part),1))
  g.setAttribute('grade',new T.BufferAttribute(read(Uint8Array,r.albedo),1,true))
  g.setIndex(new T.BufferAttribute(read(Uint16Array,r.indices),1))
  if(r.spans?.length===2){
    const [start,count]=r.spans
    const part=new T.BufferGeometry()
    for(const [key,attribute] of Object.entries(g.attributes))part.setAttribute(key,attribute)
    part.setIndex(g.index)
    part.setDrawRange(start,count)
    g.setDrawRange(0,start)
    g.glass=part
  }
  return g
}
async function vehicleSurfaces(){
  const loader=new T.TextureLoader()
  const [headlights,...maps]=await Promise.all(['lights',...chassis.map(c=>c.f)].map(async id=>{
    const t=await loadImage(loader,asset('fleet/'+id+'.jpg'))
    t.anisotropy=8
    t.wrapS=t.wrapT=T.RepeatWrapping
    return t
  }))
  headlights.colorSpace=T.SRGBColorSpace
  return chassis.map((info,i)=>({info,headlights,map:maps[i]}))
}
async function vehicleGeometry(){
  const response=await fetchAsset(asset('fleet/commuters.bin'))
  const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const size=new Uint32Array(bytes,0,1)[0],offset=4+Math.ceil(size/4)*4
  const records=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,size)))
  return records.map(r=>r.map(q=>geometry(bytes,offset,q)))
}
export async function commuterData(){
  const [surfaces,tiers]=await Promise.all([vehicleSurfaces(),vehicleGeometry()])
  return surfaces.map((car,i)=>({car,tiers:tiers[i]}))
}

function sunMap(view,group,quality){
  const {renderer,overview}=view
  const size=[1024,1536,2048][quality]
  const depth=new T.DepthTexture(size,size,T.UnsignedIntType)
  depth.minFilter=depth.magFilter=T.LinearFilter
  depth.compareFunction=T.LessEqualCompare
  const target=new T.WebGLRenderTarget(size,size,{depthTexture:depth})
  renderer.initRenderTarget(target)
  const camera=new T.OrthographicCamera(-83,83,83,-83,.1,340)
  camera.up.set(0,0,-1)
  const bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1)
  const depthMaterial=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
  const project=overview.carClip={value:new T.Matrix4()}
  overview.carSun={value:depth}
  overview.onRoad={value:false}
  const p=new T.Vector3()
  return active=>{
    overview.onRoad.value=!!active
    if(!active)return
    const previous=renderer.getRenderTarget()
    const holding=renderer.shadowMap.needsUpdate
    try{
      p.copy(view.camera.position)
      camera.position.copy(p).addScaledVector(sunDir,168)
      camera.lookAt(p)
      camera.updateMatrixWorld()
      project.value.multiplyMatrices(bias,camera.projectionMatrix).multiply(camera.matrixWorldInverse)
      renderer.shadowMap.needsUpdate=false
      renderer.setRenderTarget(target)
      group.overrideMaterial=depthMaterial
      renderer.render(group,camera)
    }finally{
      renderer.setRenderTarget(previous)
      renderer.shadowMap.needsUpdate=holding
      group.overrideMaterial=null
    }
  }
}

function createInstances(source,mat,group){
  const numbers=plates()
  const bins=[]
  const bounds=new T.Sphere(new T.Vector3(),1)
  for(let i=0;i<source.length;i++){
    const current=source[i]
    const skin=coating(mat,current.car,numbers)
    const pane=coating(mat,current.car,numbers,true)
    for(let j=0;j<current.tiers.length;j++){
      const max=[32,105,204,384][j]
      const geometry=current.tiers[j]
      const transit=new T.InstancedBufferAttribute(new Float32Array(4*max),4)
      transit.setUsage(T.DynamicDrawUsage)
      geometry.setAttribute('transit',transit)
      const mesh=new T.InstancedMesh(geometry,skin,max)
      mesh.name='Auckland '+current.car.info.f+' '+j
      mesh.receiveShadow=true
      // Moving vehicles have an independent depth pass. They must never
      // leave a ghost in a stationary landscape shadow or environment bake.
      mesh.castShadow=false
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.setColorAt(0,coats[0])
      mesh.instanceColor.setUsage(T.DynamicDrawUsage)
      mesh.count=0
      mesh.visible=false
      mesh.boundingSphere=bounds.clone()
      group.add(mesh)
      let glass=null
      if(geometry.glass){
        geometry.glass.setAttribute('transit',transit)
        glass=new T.InstancedMesh(geometry.glass,pane,max)
        glass.instanceMatrix=mesh.instanceMatrix
        glass.instanceColor=mesh.instanceColor
        glass.boundingSphere=mesh.boundingSphere
        glass.count=0;glass.visible=false
        glass.name=mesh.name+' glazing'
        group.add(glass)
      }
      bins.push({mesh,glass,transit,max,level:j,min:new T.Vector3(),maxPt:new T.Vector3()})
    }
  }
  return bins
}
const basis=new T.Matrix4()
const X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3()
const centre=new T.Vector3()
export class Commuters{
  constructor(view,mat,source,world,quality,opts){
    this.view=view;this.source=source;this.quality=quality
    const group=this.group=new T.Scene()
    const [x,z]=toVilla(0,0)
    group.position.set(x,-home.alt,z)
    group.rotation.y=-home.angle
    group.name='Auckland traffic'
    view.scene.add(group)
    this.expose=sunMap(view,group,quality)
    this.contacts=contact(group)
    this.bins=createInstances(source,mat,group)
    this.flow=new Flow(world.motorways)
    this.local=opts.get('localTraffic')!=='0'?new StreetTraffic(world,quality):null
    this.time=Number(opts.get('time'))||0
    const mode=opts.get('traffic')
    this.mode=['0','still','on'].includes(mode)?mode:matchMedia('(prefers-reduced-motion: reduce)').matches?'still':'on'
    this.parked=[]
    this.barriers=[]
    this.passing=[]
    this.used=0
    this.x=this.z=Infinity
    this.dirty=true
    this.street=(c,d)=>{
      if(d<73**2)this.engine(c.id,c.kind,c.at.x,c.y,c.at.z,c.yaw,c.speed,d)
      this.instance(c.id,c.kind,c.at.x,c.y-.008,c.at.z,c.yaw,c.pitch,c.roll,d,1.,c.mileage,c.brake)
    }
    this.visit=(uid,p,job,s,d2,approach,speed)=>{
      const dx=p.x-this.x,dz=p.z-this.z,dy=p.y-this.y
      if(d2>143**2&&approach<10.)return
      const distance=dx*dx+dz*dz+dy*dy
      const kind=models[uid%models.length]
      const u=pointOnLane(job,s-1.433),v=pointOnLane(job,s+1.433)
      const direction=Math.atan2(v.x-u.x,v.z-u.z)
      const pitch=Math.atan2(v.y-u.y,Math.hypot(v.x-u.x,v.z-u.z))
      const sun=p.cover?.43+.17*Math.cos(s*1.142):1.
      if(!p.cover&&distance<73**2)this.engine(uid,kind,p.x,p.y,p.z,direction,speed,distance)
      this.instance(uid,kind,p.x,p.y-.005,p.z,direction,pitch,p.slope,distance,sun,job.s0+s,speed<job.lane.speed*.78)
    }
  }
  engine(id,kind,x,y,z,angle,speed,d2){
    const state=this.passing[this.tracks++]??={}
    state.id=id;state.k=kind;state.x=x;state.y=y;state.z=z
    state.dx=Math.sin(angle)*speed;state.dz=Math.cos(angle)*speed
    state.speed=speed;state.d2=d2
  }
  instance(id,kind,x,y,z,yaw,pitch,bank,distance,light,travel=0,brake=false,occupied=true){
    const far=this.quality===2?1.51:this.quality?.99:.578
    const binIndex=distance<31**2*far?0:distance<88**2*far?1:distance<172**2*far?2:3
    const bin=this.bins[kind*4+binIndex]
    const {mesh,max,transit}=bin
    const i=mesh.count
    if(i>=max)return
    const vehicle=this.source[kind].car.info
    const scale=lengthOf(id,kind)/vehicle.length
    const c=Math.cos(yaw),s=Math.sin(yaw)
    if(distance<23**2){
      const wall=this.barriers[this.used++]??={}
      wall.x=x;wall.y=y;wall.z=z;wall.s=s;wall.c=c
      wall.w=(vehicle.track+vehicle.radius*.318)*scale
      wall.d=vehicle.length*.495*scale
    }
    Z.set(s,Math.tan(pitch),c).normalize()
    X.set(c,bank,-s).normalize()
    Y.crossVectors(Z,X).normalize();X.crossVectors(Y,Z)
    basis.makeBasis(X.multiplyScalar(scale),Y.multiplyScalar(scale),Z.multiplyScalar(scale))
    basis.setPosition(x,y,z)
    mesh.setMatrixAt(i,basis)
    if(distance<144**2)this.contacts.stamp(basis,vehicle)
    const colour=hash(id,kind,64985)%coats.length
    mesh.setColorAt(i,coats[colour])
    const angle=travel/(vehicle.radius*scale)
    transit.setXYZW(i,Math.cos(angle),Math.sin(angle),(id&63)+(occupied?64:0),brake?-light:light)
    mesh.count++
    centre.set(x,y,z)
    bin.min.min(centre);bin.maxPt.max(centre)
    if(distance<128**2)this.cast=true
  }
  blocked(x,y,z,oldX,oldZ){
    for(let i=0;i<this.used;i++){
      const o=this.barriers[i]
      if(Math.abs(y-o.y)>1.672||Math.abs(x-o.x)>3.28||Math.abs(z-o.z)>3.28)continue
      const dx=x-o.x,dz=z-o.z
      const side=Math.abs(dx*o.c-dz*o.s)-o.w
      const along=Math.abs(dx*o.s+dz*o.c)-o.d
      if(Math.max(side,along)>.235||Math.hypot(Math.max(0,side),Math.max(0,along))>=.235)continue
      // Map jumps and paused traffic can put the eye within the buffer.
      // A step out must always be allowed.
      const a=oldX-o.x,c=oldZ-o.z
      const prior=Math.max(Math.abs(a*o.c-c*o.s)-o.w,Math.abs(a*o.s+c*o.c)-o.d)
      if(prior>.2349||Math.max(side,along)<prior-1e-5)return true
    }
    return false
  }
  plan(x,z){
    this.local?.plan(x,z,this.time)
    this.flow?.seek(x,z,this.quality===0?365:this.quality===2?788:629)
    this.dirty=true
  }
  frame(dt,film){
    const active=gateFrame(this.view.region,film?0:Math.max(0,dt||0))
    if(this.local)this.local.gates=active
    const [u,v]=toRegion(this.view.camera.position.x,this.view.camera.position.z)
    const travel=this.flow?.active.length||this.local?.cars.length||this.local?.sources?.length
    this.view.trafficActive=!!travel&&this.mode==='on'&&!film
    const movement=this.view.trafficActive&&dt>0
    if(!movement&&!this.dirty&&Math.hypot(this.x-u,this.z-v)<1.4)return
    this.dirty=false
    if(movement)this.time+=Math.min(.146,dt)
    this.x=u;this.z=v;this.y=this.view.camera.position.y+home.alt
    this.cast=false
    this.used=0
    this.tracks=0
    this.contacts.begin()
    for(const b of this.bins){
      b.mesh.count=0
      b.min.setScalar(Infinity);b.maxPt.setScalar(-Infinity)
    }
    if(this.mode!=='0'&&this.flow.active.length){
      this.flow.reserve(u,this.y-1.67,v)
      this.flow.yieldToWalker(this.time,movement?Math.min(.146,dt):0)
      this.flow.positions(this.time,this.visit)
    }
    const count={road:0,street:0,parked:0,tiers:[0,0,0,0]}
    for(const b of this.bins)count.road+=b.mesh.count
    if(this.local&&this.mode!=='0')count.street=this.local.frame(u,this.y-1.67,v,this.time,movement?Math.min(.146,dt):0,this.street)
    for(const cars of this.parked)for(const q of cars){
      const [id,k,x,y,z,yaw,pitch,bank]=q
      const d=(x-u)**2+(z-v)**2+(y-this.y)**2
      if(d<286**2){
        this.instance(id,k,x,y,z,yaw,pitch,bank,d,1.,0,false,false)
        count.parked++
      }
    }
    for(const {mesh,glass,level,transit,min,maxPt} of this.bins){
      mesh.visible=mesh.count>0
      if(glass){glass.visible=mesh.visible;glass.count=mesh.count}
      if(!mesh.visible)continue
      count.tiers[level]+=mesh.count
      mesh.boundingSphere.center.addVectors(min,maxPt).multiplyScalar(.5)
      mesh.boundingSphere.radius=min.distanceTo(maxPt)*.5+4.2
      mesh.instanceMatrix.needsUpdate=true
      mesh.instanceColor.needsUpdate=true
      transit.needsUpdate=true
    }
    this.view.info.traffic=count
    this.contacts.finish()
    this.expose(this.cast||this.trains?.cast)
  }
}
