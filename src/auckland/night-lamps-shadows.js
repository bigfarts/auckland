import * as T from '../../vendor/three/three.module.js'
import {toRegion} from './archive.js'
import {kind} from './night-lamps-data.js'

// The cut-off roadway optic looks steeply down and much further along
// the street than across it. One asymmetric perspective projection can
// cover this whole downlight without the six faces of a cubemap.
const across=2.36,along=3.82,near=.071,far=1.639
const {smoothstep:ramp}=T.MathUtils
export const contactVertex=`
#if LAMP_SHADOWS > 0
uniform vec4 lampBoxes[LAMP_SHADOWS];
flat varying vec3 projector;
void contactLens(vec3 head,float distanceToHead){
  projector=vec3(0.);
  if(distanceToHead>97.)return;
  for(int i=0;i<LAMP_SHADOWS;i++){
    vec3 q=lampBoxes[i].xyz-head;
    if(dot(q,q)<.000025){
      float columns=float(LAMP_SHADOWS)*.5;
      projector=vec3(mod(float(i),columns),step(columns,float(i)),lampBoxes[i].w);
      break;
    }
  }
}
#endif
`
export const contactFragment=`
#if LAMP_SHADOWS > 0
uniform highp sampler2DShadow lampOcclusion;
flat varying vec3 projector;
float contactOcclusion(vec3 d,vec3 n,float nl,float h,vec2 axis,float traced){
  if(projector.z<=.001)return traced;
  // Bias the receiver in the plane of the local geometry. This keeps
  // the footprint attached to narrow posts without self-shadow on hills.
  vec2 texel=1./vec2(textureSize(lampOcclusion,0));
  float slope=length(n.xz);
  float footprint=-d.y*${along}*float(LAMP_SHADOWS)*texel.x;
  d+=n*(.019+.015*(1.-nl)+1.813*slope*footprint);
  float z=-d.y/h;
  if(z<=${near}||z>=${far})return traced;
  vec2 q=.5+.5*vec2(dot(d.xz,vec2(-axis.y,axis.x))/${along},dot(d.xz,axis)/${across})/(-d.y);
  float edge=max(abs(q.x-.5),abs(q.y-.5));
  if(edge>=.487)return traced;
  vec2 uv=(projector.xy+q)/vec2(.5*float(LAMP_SHADOWS),2.);
  float depth=${far/(far-near)}*(1.-${near}/(z-.0017));
  vec2 a=texel*vec2(.878,.315),b=texel*vec2(-.315,.878);
  float visibility=.25*(texture(lampOcclusion,vec3(uv+a,depth))+texture(lampOcclusion,vec3(uv-a,depth))
      +texture(lampOcclusion,vec3(uv+b,depth))+texture(lampOcclusion,vec3(uv-b,depth)));
  float ambient=.142+.858*visibility;
  // A weak live term retains contacts with moving traffic omitted by
  // the static map. Do not let the screen-edge trace cut into the map.
  return mix(traced,ambient*(.849+.151*traced),projector.z*(1.-smoothstep(.414,.487,edge)));
}
#endif
`

// Tiny movable leaf tips and ground dressing sit on top of the same
// branch and crown silhouettes. They are not static shadow casters.
const ground=/^Auckland (?:tips|leaflets|plantLitter|plantBed|stripe|road|asphalt|kerb|chipseal|lawn|aggregate|treeFlax|grass|stormwater)/
const dockside=type=>type===kind.crane||type===kind.mast||type===kind.twin
// Public lanterns have a clear downward view between their brackets.
// The shorter wall and balcony lights sit inside the canopy geometry.
const staticLight=(type,h)=>type===kind.local||type===kind.arterial||type===kind.motorway||
  type===kind.bridge||type===kind.station||type===kind.lantern&&h>=4||dockside(type)
function candidates(table,eye,radius,n){
  const lights=[],data=table.entries
  for(let i=0;i<table.pools*8;i+=8){
    const type=data[i+6]
    if(!staticLight(type,data[i+3]))continue
    const x=data[i],y=data[i+1],z=data[i+2],h=data[i+3]
    if(eye.y>y+7||eye.y<y-h-12)continue
    const d=(x-eye.x)**2+(z-eye.z)**2
    if(d>radius**2)continue
    lights.push({x,y,z,h,type,ax:data[i+4],az:data[i+5],d})
  }
  lights.sort((a,b)=>a.d-b.d)
  const fade=lights.length>n?Math.sqrt(lights[n].d)-1.5:radius-5
  if(lights.length>n)lights.length=n
  return {lights,fade:Math.max(8,Math.min(radius-5,fade))}
}
function blocks(light){
  const [x,z]=toRegion(light.x,light.z)
  const r=light.h*2.97+2.8
  const keys=[]
  for(let i=Math.floor((x-r)/60);i<=Math.floor((x+r)/60);i++)
    for(let j=Math.floor((z-r)/60);j<=Math.floor((z+r)/60);j++)keys.push('block'+i+'_'+j)
  return keys
}
function wharves(light){
  const keys=[]
  if(!dockside(light.type))return keys
  const [x,z]=toRegion(light.x,light.z)
  // A ship's centroid can sit across a cell boundary from the lit bow.
  // Keep just the coarse quays, as in the directional shadow pass.
  const r=light.h*2.81+131
  for(let i=Math.floor((x-r)/400);i<=Math.floor((x+r)/400);i++)
    for(let j=Math.floor((z-r)/400);j<=Math.floor((z+r)/400);j++)keys.push(i+'_'+j+':1')
  return keys
}
const same=(a,b)=>a&&a.x===b.x&&a.z===b.z&&a.y===b.y&&a.ax===b.ax&&a.az===b.az&&a.type===b.type&&a.h===b.h

// One atlas per active night view. Only replace a tile after travel or
// a nearby streaming change. Static frames, sky updates and time-lapse
// rendering can all reuse the same blocker geometry and depth values.
export function lampShadows(view,quality,uniforms){
  const count=[0,4,6][quality]
  if(!count||new URLSearchParams(globalThis.location?.search).get('lampShadows')==='0')return null
  const columns=count/2,w=quality===2?704:448,h=quality===2?448:288
  const width=w*columns,height=h*2,radius=quality===2?78:61
  const clip=new T.DepthTexture(width,height,T.UnsignedIntType)
  clip.compareFunction=T.LessEqualCompare
  clip.minFilter=clip.magFilter=T.LinearFilter
  const target=new T.WebGLRenderTarget(width,height,{depthTexture:clip,format:T.RedFormat})
  target.texture.name='Auckland lamp visibility'
  target.scissorTest=true
  const camera=new T.PerspectiveCamera(2*Math.atan(across)*180/Math.PI,along/across,1,16)
  const batch=new T.Scene()
  batch.matrixWorldAutoUpdate=false
  const frustum=new T.Frustum(),matrix=new T.Matrix4()
  const eye=new T.Vector3(Infinity,Infinity,Infinity)
  const slots=Array.from({length:count},(_,id)=>({id,groups:[],uniform:new T.Vector4()}))
  for(const slot of slots)slot.uniform.set(0,0,0,0)
  uniforms.lampOcclusion={value:clip}
  uniforms.lampBoxes={value:slots.map(slot=>slot.uniform)}
  const bins=new Map()
  let table,changed=false,ready=false,reach=radius-5
  view.info.lampMaps=0
  function select(list){
    table=list
    changed=true
  }
  function rank(){
    const {lights:next,fade}=candidates(table,eye,radius,count)
    reach=fade
    for(const slot of slots){
      const match=next.find(p=>same(slot.light,p))
      if(match){
        match.slot=slot
        slot.light=match
      }else{
        slot.light=null
        slot.uniform.set(0,0,0,0)
        slot.groups.length=0
      }
    }
    for(const light of next){
      if(light.slot)continue
      const slot=slots.find(s=>!s.light)
      slot.light=light
      slot.keys=blocks(light)
      slot.quay=wharves(light)
      slot.dirty=true
    }
  }
  function collect(node){
    if(!node.isMesh||!node.castShadow||node.material.transparent||ground.test(node.name))return
    if(!frustum.intersectsObject(node))return
    const {map,alphaTest}=node.material
    const mask=alphaTest>.001?map:null
    let bin=bins.get(mask)
    if(!bin){
      const material=new T.MeshDepthMaterial({map:mask,alphaTest:mask?Math.min(.49,alphaTest):0,
        side:T.DoubleSide,colorWrite:false})
      bin={material,nodes:[]}
      bins.set(mask,bin)
    }
    bin.nodes.push(node)
  }
  function fill(slot,renderer){
    const p=slot.light
    camera.position.set(p.x,p.y,p.z)
    camera.up.set(p.ax,0,p.az)
    camera.near=p.h*near
    camera.far=p.h*far
    camera.lookAt(p.x,p.y-1,p.z)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const group of slot.groups){
      if(Array.isArray(group)){
        for(const node of group)if(node.visible)collect(node)
      }else group?.traverseVisible(collect)
    }
    if(p.type===kind.bridge){
      for(const node of view.scene.children)if(node.name==='Waitematā · Auckland Harbour Bridge')node.traverseVisible(collect)
    }
    const left=w*(slot.id%columns),bottom=h*Math.floor(slot.id/columns)
    target.viewport.set(left,bottom,w,h)
    target.scissor.copy(target.viewport)
    const auto=renderer.autoClear
    try{
      renderer.autoClear=false
      renderer.setRenderTarget(target)
      renderer.clear(false,true,false)
      for(const bin of bins.values()){
        if(!bin.nodes.length)continue
        // The main pass has already resolved the LOD and world matrices.
        // Borrow the visible meshes for this draw without reparenting.
        batch.children=bin.nodes
        batch.overrideMaterial=bin.material
        renderer.render(batch,camera)
      }
    }finally{
      for(const bin of bins.values())bin.nodes.length=0
      batch.children=[]
      batch.overrideMaterial=null
      renderer.autoClear=auto
    }
    slot.dirty=false
  }
  function render(camera,renderer){
    // WebGL validates every active shadow sampler even when all weights
    // are zero. Initialise the depth attachment before the first draw,
    // including an aerial start while the placement file is still loading.
    if(!ready){
      renderer.setRenderTarget(target)
      renderer.clear(false,true,false)
      ready=true
    }
    if(!table)return
    if(changed||eye.distanceToSquared(camera.position)>1.439**2){
      changed=false
      eye.copy(camera.position)
      rank()
    }
    let pending,lit=0
    const groups=view.region?.groups
    for(const slot of slots){
      const p=slot.light
      if(!p)continue
      for(let i=0;i<slot.keys.length;i++){
        const group=groups?.get(slot.keys[i])?.group
        if(slot.groups[i]!==group){
          slot.groups[i]=group
          slot.dirty=true
        }
      }
      for(let i=0;i<slot.quay.length;i++){
        const nodes=view.region?.marina?.groups?.get(slot.quay[i])?.nodes
        const j=slot.keys.length+i
        if(slot.groups[j]!==nodes){
          slot.groups[j]=nodes
          slot.dirty=true
        }
      }
      if(slot.dirty&&(!pending||p.d<pending.light.d))pending=slot
    }
    // Spread work across samples while the camera is moving. A tiled
    // still needs a coherent atlas before its very first projection.
    const film=view.uniforms.linearOutput?.value
    for(const slot of slots){
      const p=slot.light
      if(!p)continue
      if(slot.dirty&&(slot===pending||film))fill(slot,renderer)
      if(slot.dirty){
        slot.uniform.w=0
        if(view.region)view.region.worldChanged=true
        continue
      }
      const dist=Math.hypot(p.x-camera.position.x,p.z-camera.position.z)
      const above=ramp(camera.position.y-p.y,1.72,7)
      const below=ramp(p.y-p.h-camera.position.y,5.36,12)
      const weight=(1-ramp(dist,reach*.542,reach))*(1-above)*(1-below)
      slot.uniform.set(p.x,p.y,p.z,weight)
      lit++
    }
    view.info.lampMaps=lit
  }
  return {count,select,render,dispose(){
    target.dispose()
    for(const bin of bins.values())bin.material.dispose()
    bins.clear()
    view.info.lampMaps=0
  }}
}
