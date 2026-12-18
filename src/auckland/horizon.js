import * as T from '../../vendor/three/three.module.js'
import {rollingGround,landCoverage} from './ridge-mesh.js'
import {distantApron} from './quay-profile.js'
import {ReliefWorker} from './workers.js'
import {payload,home,toVilla} from './archive.js'
import {Outlook} from './outlook.js'
import {CanopyDistance} from './vegetation-distance.js'
import {broadDaylight} from './outlook-sun.js'
import {OrthoPages,aerialSample,flightLight} from './orthomap.js'
import {sunDir} from '../materials.js'

const groundVertex=`
  uniform float forestRadius;
  uniform float hillLimit;
  uniform float formDetail;
  #ifdef HILLS
    attribute float lower;
  #elif !defined(WIDE)
    attribute vec2 parent;
  #endif
  attribute vec4 aerial;
  varying vec3 albedo;
  varying vec3 vEarth;
  varying vec2 gridPoint;
  varying float reach;
  varying float canopy;
  uniform vec2 pivot;
  void main(){
    vec3 pos=position;
    gridPoint=pos.xz;
    reach=length(pos.xz-pivot);
    canopy=aerial.w*102.*smoothstep(-.25,1.624,pos.y);
    #ifdef WIDE
      pos.y-=mix(19.,1.3,smoothstep(4300.,6940.,reach));
    #else
      float rise=smoothstep(forestRadius*.654,forestRadius+.1,reach);
      #ifdef HILLS
        float distant=smoothstep(hillLimit*.764,hillLimit-140.,reach);
        pos.y=mix(pos.y+min(15.,canopy)*.397*rise-.091,lower-1.3,distant);
      #else
        // Collapse odd posts onto the supporting triangles before
        // switching the index buffer. Adjacent pages share a boundary
        // even while one is drawn at half resolution.
        float coarse=smoothstep(formDetail*.81,formDetail,reach);
        pos.y=mix(pos.y+min(15.,canopy)*.397*rise,parent.x+parent.y*rise,coarse);
        pos.y-=.77*(1.-smoothstep(310.,961.,reach))+.091;
      #endif
    #endif
    pos.y-=min(18.,reach*reach*.000000059);
    vec3 colour=aerial.rgb;
    albedo=pow(max(vec3(.041),colour),vec3(2.16));
    vEarth=(modelMatrix*vec4(pos,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
  }`
const groundFragment=`
  uniform float hillLimit;
  uniform sampler2D hillPages;
  bool inRange(vec2 p){
    return texelFetch(hillPages,ivec2(mod(floor(p/4800.),32.)),0).r>.5;
  }
  #if !defined(WIDE) && !defined(HILLS)
    ${rollingGround}
    ${aerialSample}
    ${broadDaylight}
    ${flightLight}
    uniform float photoRadius;
    uniform sampler2D coastMask;
  #else
    uniform vec3 solarFlux;
    uniform vec3 diffuseFlux;
  #endif
  uniform vec3 sunlight;
  varying vec3 albedo;
  varying vec3 vEarth;
  varying vec2 gridPoint;
  varying float reach;
  varying float canopy;
  float textureNoise(vec2 uv){
    vec3 a=fract(uv.xyx*vec3(.129,.132,.21));
    a+=dot(a,a.yzx+13.616);
    return fract((a.x+a.y)*a.z);
  }
  void main(){
    vec3 n=normalize(cross(dFdx(vEarth),dFdy(vEarth)));
    #ifdef WIDE
      if(reach<4530.||reach<hillLimit&&inRange(gridPoint))discard;
    #elif defined(HILLS)
      if(reach<5687.||reach>=hillLimit)discard;
    #else
      if(reach>=5687.&&inRange(gridPoint))discard;
      if(ridgeRadius>0.){
        if(reach<=ridgeRadius+12.){
          float tier=landAt(gridPoint);
          if(tier>.91||tier>.245&&reach<ridgeRadius)discard;
        }
      }else if(reach<217.)discard;
      vec2 uvQuay=(gridPoint+vec2(633.,2560.))/vec2(4096.,1664.);
      float wall=0.;
      if(all(greaterThan(uvQuay,vec2(0.)))&&all(lessThan(uvQuay,vec2(1.)))){
        float m=texture2D(coastMask,uvQuay).r;
        if(m<.316)discard;
        wall=smoothstep(.52,.89,m);
      }
    #endif
    float lambert=clamp(dot(n,sunlight),.076,1.);
    vec3 glow=diffuseFlux*vec3(.344,.407,.514)+solarFlux*lambert*vec3(.974,.979,.864);
    float t=textureNoise(floor(vEarth.xz*.743));
    float f=textureNoise(floor(vEarth.xz*3.149));
    float trees=smoothstep(.8,9.,canopy);
    float ground=clamp(vEarth.y+55.54,.0,1.);
    vec3 grass=albedo*vec3(1.057,1.08,.947)*(.861+.212*t+.079*f);
    vec3 colour=mix(grass,grass*vec3(.758,.978,.688)+vec3(.024,.038,.014),trees);
    colour=mix(vec3(.102,.129,.101),colour,ground);
    vec3 outputColour=colour*glow;
    #if !defined(WIDE) && !defined(HILLS)
      vec3 quay=vec3(.236,.227,.206)*(.897+.138*t+.088*f);
      outputColour=mix(outputColour,quay*glow,wall*.964);
      // Orthophoto coverage ends on a circular band inside the page
      // cache. The low-frequency colour grid takes over in the distance.
      float contribution=1.-smoothstep(photoRadius*.707,photoRadius+.1,reach);
      if(contribution>.0001){
        vec4 sheet=flightSurface(gridPoint,reach);
        vec3 survey=sheet.rgb;
        survey=mix(survey,quay,wall*.949);
        outputColour=mix(outputColour,surveyLight(survey,vEarth,n,sunlight),contribution*sheet.a*ground);
      }
    #endif
    float farSlope=smoothstep(973.,2080.,reach)*(1.-smoothstep(6100.,9641.,reach));
    float lum=dot(outputColour,vec3(.223,.689,.088));
    float leaf=smoothstep(.019,.136,outputColour.g-outputColour.r);
    outputColour=mix(outputColour,mix(vec3(lum),outputColour,.818)*vec3(.938,.854,.842),farSlope*leaf);
    gl_FragColor=vec4(outputColour,1.);
  }`

const cityVertex=`
  uniform bool fullSkyline;
  attribute vec4 centre;
  attribute vec4 dimensions;
  attribute vec4 coating;
  uniform vec2 pivot;
  uniform vec3 sunlight;
  varying vec3 base;
  varying vec2 windowUV;
  varying float windows;
  varying float key;
  varying float tall;
  uniform vec3 solarFlux;
  uniform vec3 diffuseFlux;
  varying vec3 sunColour;
  void main(){
    float delta=length(centre.xz-pivot);
    if(fullSkyline&&dimensions.z>22.01){
      gl_Position=vec4(2.,2.,2.,1.);return;
    }
    #ifdef WIDE
      if(delta<3400.){gl_Position=vec4(2.,2.,2.,1.);return;}
    #else
      vec2 clipCentre=floor(centre.xz/60.)*60.+30.;
      if(length(clipCentre-pivot)<=333.2||delta>(dimensions.z>=22.01?3400.:3460.)){
        gl_Position=vec4(2.,2.,2.,1.);return;
      }
    #endif
    float c=cos(centre.w),s=sin(centre.w);
    mat2 turn=mat2(c,s,-s,c);
    vec3 pos=position;
    vec3 n=normal;
    bool roof=n.y>.1;
    pos.xz=turn*(pos.xz*dimensions.xy);
    if(roof){
      if(pos.y>1.1){
        float hip=max(0.,dimensions.x-dimensions.y);
        float gable=max(0.,dimensions.y-dimensions.x);
        pos.xz=turn*(position.xz*vec2(hip,gable));
      }
      n=normalize(vec3(n.x*dimensions.w*2./dimensions.x,1.,n.z*dimensions.w*2./dimensions.y));
    }
    n.xz=turn*n.xz;
    n=normalize(mat3(modelMatrix)*n);
    pos.y=pos.y<.1?-4.56:dimensions.z+max(.0,pos.y-1.)*dimensions.w;
    pos+=centre.xyz;
    pos.y-=min(18.,delta*delta*.000000059);
    key=fract(centre.x*.247+centre.z*.819+centre.w*8.47);
    tall=dimensions.z>13.?1.:0.;
    vec3 paint=pow(coating.rgb,vec3(2.17));
    if(dot(paint,vec3(1.))<.027)paint=vec3(.153,.176,.183);
    float roofValue=dot(paint,vec3(.244,.666,.09));
    vec3 roofTint=paint*mix(.541,.323,smoothstep(.071,.559,roofValue));
    base=roof?roofTint:mix(vec3(.212,.157,.118),vec3(.427,.421,.396),key);
    if(!roof&&coating.a>.0118)base*=mix(.57,1.,key);
    float width=abs(normal.x)>.7?dimensions.y:dimensions.x;
    windowUV=uv*max(vec2(1.),floor(vec2(width/mix(2.771,1.835,tall),dimensions.z/3.211)+.43));
    windows=roof?0.:1.;
    float shade=.68+.32*smoothstep(.0,1.,position.y);
    sunColour=(diffuseFlux*vec3(.243,.273,.322)+solarFlux*clamp(dot(sunlight,n),0.,1.)*vec3(1.861,1.784,1.651))*shade;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
  }`

const cityFragment=`
  varying vec3 base;
  varying vec2 windowUV;
  varying float windows;
  varying float key;
  varying float tall;
  varying vec3 sunColour;
  void main(){
    vec3 col=base;
    if(windows>.5){
      vec2 px=clamp(fwidth(windowUV),.016,1.5);
      vec2 uv=abs(fract(windowUV)-.5);
      vec2 gap=mix(vec2(.227,.253),vec2(.423,.371),tall);
      vec2 mask=1.-smoothstep(gap-.48*px,gap+.48*px,uv);
      float glass=mix(mask.x*mask.y,gap.x*gap.y*4.,smoothstep(.4,.99,max(px.x,px.y)));
      vec3 glazing=mix(vec3(.036,.045,.05),vec3(.188,.239,.273),key)*(.99+.186*cos(windowUV.y*.765));
      col=mix(col,glazing,glass);
    }
    gl_FragColor=vec4(col*sunColour,1.);
  }`

const roadVertex=`
  attribute vec2 owner;
  attribute vec3 section;
  varying vec3 vEarth;
  varying vec3 profile;
  varying vec2 metre;
  uniform vec2 pivot;
  void main(){
    float reach=length(owner-pivot);
    if(reach<=333.2||reach>4560.){gl_Position=vec4(2.,2.,2.,1.);return;}
    vec3 pos=position;
    float d=length(pos.xz-pivot);
    pos.y-=min(18.,d*d*.000000059);
    vEarth=(modelMatrix*vec4(pos,1.)).xyz;
    profile=section;
    metre=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
  }`
const roadFragment=`
  uniform vec3 solarFlux;
  uniform vec3 diffuseFlux;
  uniform vec3 sunlight;
  varying vec3 vEarth;
  varying vec3 profile;
  varying vec2 metre;
  float stripe(float d,float r,float px){
    return clamp((min(d+px*.5,r)-max(d-px*.5,-r))/px,0.,1.);
  }
  void main(){
    vec3 n=normalize(cross(dFdx(vEarth),dFdy(vEarth)));
    float lit=max(0.,dot(n,sunlight));
    float m=profile.z;
    vec3 base;
    if(m<.5){
      float x=metre.x+profile.x;
      float dx=abs(metre.x)-profile.x;
      float width=profile.y;
      float u=mod(x+.5*width,width)-.5*width;
      float pulse=mod(metre.y+5.355,10.71)-5.355;
      float px=max(.002,fwidth(x));
      float py=max(.002,fwidth(metre.y));
      float dash=mix(stripe(pulse,1.55,py),.289,smoothstep(4.,10.,py));
      float edge=stripe(dx,.076,max(.002,fwidth(dx)));
      float line=stripe(u,.068,px)*dash*smoothstep(.27,.997,-dx);
      base=mix(vec3(.065,.067,.068),vec3(.614,.611,.554),max(line,edge));
      if(m<-.5)base*=.218;
    }else{
      base=m>3.5?vec3(.25,.226,.193):m>2.5?vec3(.537,.528,.476):
           m>1.5?vec3(.389,.378,.35):vec3(.157,.144,.126);
    }
    vec3 col=base*(diffuseFlux*vec3(.498,.562,.665)+solarFlux*vec3(1.816,1.752,1.648)*lit);
    gl_FragColor=vec4(col,1.);
  }`
function carriageway(layer,material){
  const g=new T.BufferGeometry()
  g.setIndex(new T.BufferAttribute(layer.index,1))
  g.setAttribute('position',new T.BufferAttribute(layer.points,3))
  g.setAttribute('uv',new T.BufferAttribute(layer.uv,2))
  g.setAttribute('section',new T.BufferAttribute(layer.profile,3))
  g.setAttribute('owner',new T.BufferAttribute(layer.owners,2))
  g.computeBoundingSphere()
  return new T.Mesh(g,material)
}

const decoder=new Map()
function indices(n,sets=1,stride=1){
  const id=n+'_'+sets+'_'+stride
  if(decoder.has(id))return decoder.get(id)
  const a=[]
  for(let m=0;m<sets;m++)for(let z=0;z<n-1;z+=stride)for(let x=0;x<n-1;x+=stride){
    const i=m*n*n+z*n+x
    a.push(i,i+stride*n,i+stride,i+stride*n,i+(n+1)*stride,i+stride)
  }
  const index=new T.Uint16BufferAttribute(a,1)
  decoder.set(id,index)
  return index
}
function coarserHeights({position,colour,n}){
  const a=new Float32Array(n*n*2)
  for(let i=0,k=0;i<n;i++)for(let j=0;j<n;j++,k++){
    const off=i%2?n-j%2:j%2
    const lo=k-off,hi=k+off
    a[k*2]=(position[3*lo+1]+position[3*hi+1])*.5
    a[k*2+1]=(Math.min(15,colour[4*lo+3]*.4)+Math.min(15,colour[4*hi+3]*.4))*.1985
  }
  return a
}
function landscape(d,material){
  const g=new T.BufferGeometry()
  g.setIndex(indices(d.n,d.sets))
  if(d.lower)g.setAttribute('lower',new T.BufferAttribute(d.lower,1))
  if(d.n===101)g.setAttribute('parent',new T.BufferAttribute(coarserHeights(d),2))
  g.setAttribute('position',new T.BufferAttribute(d.position,3))
  g.setAttribute('aerial',new T.BufferAttribute(d.colour,4,true))
  g.computeBoundingSphere()
  return new T.Mesh(g,material)
}
function massing(d,material,s){
  const g=new T.InstancedBufferGeometry()
  const positions=[],normal=[],uv=[],index=[]
  for(let i=0;i<4;i++){
    const a=i*Math.PI*.5,c=Math.round(Math.cos(a)),z=Math.round(Math.sin(a))
    const f=(u,h)=>[c*u+.5*z,h,.5*c-z*u]
    const wall=[f(-.5,0),f(.5,0),f(.5,1),f(-.5,1)]
    for(let roof=0;roof<=1;roof++){
      const j=positions.length/3
      for(const point of wall){
        const [x,y,u]=point
        positions.push(x,y+roof,u)
        normal.push(z,roof,c)
      }
      uv.push(0,0,1,0,1,1,0,1)
      index.push(j,j+1,j+2,j,j+2,j+3)
    }
  }
  // A zero-pitch roof spans all the way to the ridge. On an exactly
  // square footprint each pair of triangles closes at a common apex.
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('centre',new T.InstancedBufferAttribute(d.origin,4))
  g.setAttribute('dimensions',new T.InstancedBufferAttribute(d.dims,4))
  g.setAttribute('coating',new T.InstancedBufferAttribute(d.rgb,4,true))
  g.instanceCount=d.dims.length/4
  const mesh=new T.Mesh(g,material)
  if(!s)mesh.frustumCulled=false
  else g.boundingSphere=new T.Sphere(new T.Vector3(s.x,124,s.z),1033)
  return mesh
}

function materials(pivot,weather){
  const set={}
  const uniforms={...weather,pivot:{value:pivot},sunlight:{value:sunDir}}
  for(const wide of [true,false]){
    const defines=wide?{WIDE:1}:{}
    const code=wide?'outer':'inner'
    set[code]={
      road:new T.ShaderMaterial({uniforms,vertexShader:roadVertex,fragmentShader:roadFragment,side:T.DoubleSide}),
      ground:new T.ShaderMaterial({defines,uniforms,vertexShader:groundVertex,fragmentShader:groundFragment}),
      towers:new T.ShaderMaterial({defines,uniforms,vertexShader:cityVertex,fragmentShader:cityFragment,side:T.DoubleSide})
    }
  }
  set.hills=new T.ShaderMaterial({defines:{HILLS:1},uniforms,vertexShader:groundVertex,fragmentShader:groundFragment})
  return set
}


function free(object){
  object.removeFromParent()
  object.traverse(n=>{
    if(n.isMesh){
      if(n.geometry.attributes.aerial){
        n.geometry.setIndex(null)
        if(n.material.uniforms.aerialImage)n.material.dispose()
      }
      n.geometry.dispose()
    }
  })
}

export class Horizon{
  constructor(view,initial,roads,archive,quality,opts){
    this.ortho=new OrthoPages(archive,quality,()=>{this.change=true},opts)
    this.view=view
    const worker=this.worker=new ReliefWorker()
    worker.postMessage({id:'freeways',raw:roads})
    this.pending=new Map()
    this.near=new Map()
    this.wide=new Map()
    this.hills=new Map()
    this.hillLimit=opts.get('hills')==='0'?0:[9310,12400,14850][quality]
    this.formDetail=[1875,2210,3170][quality]
    this.hillPages=landCoverage()
    this.groups=new Map()
    this.root=new T.Group()
    this.root.name='Auckland horizon'
    const [x,z]=toVilla(0,0)
    this.root.position.set(x,-home.alt,z)
    this.root.rotation.y=-home.angle
    this.x=this.z=1e6
    this.change=false
    this.pivot=new T.Vector2()
    this.outlook=new Outlook(this,quality,opts)
    this.mat=materials(this.pivot,view.weather)
    this.ridge=opts.get('reliefDistance')==='0'?0:[435,734,984][quality]
    const ol=this.outlook
    if(ol.trees)this.forests=new CanopyDistance(ol,quality,()=>{this.change=true;this.scale()})
    const {w,h,coverage}=distantApron()
    const coast=new T.DataTexture(coverage,w,h,T.RedFormat)
    coast.magFilter=coast.minFilter=T.LinearFilter
    coast.needsUpdate=true
    Object.assign(this.mat.inner.ground.uniforms,ol.sun.uniforms,{
      coastMask:{value:coast},
      groundCoverage:{value:landCoverage()},
      hillPages:{value:this.hillPages},
      formDetail:{value:this.formDetail},
      hillLimit:{value:this.hillLimit},
      ridgeRadius:{value:this.ridge},
      fullSkyline:ol.enabled,
      forestRadius:{value:ol.worker&&ol.trees?ol.sight:438}
    })
    view.scene.add(this.root)
    worker.onerror=e=>{
      console.error('Horizon',e.message)
      for(const {reject} of this.pending.values())reject(Error(e.message))
      this.pending.clear()
    }
    worker.onmessage=({data})=>{
      const {id,layers,error}=data
      if(!this.pending.has(id))return
      const {resolve,reject}=this.pending.get(id)
      this.pending.delete(id)
      if(error){reject(Error(error));return}
      if(id.startsWith('hills/')){
        const key=id.slice(6),ref=this.wide.get(key)
        const mesh=landscape(layers[0].ground,this.mat.hills)
        mesh.name='Auckland ridgelines '+key
        this.hills.set(key,mesh)
        this.root.add(mesh)
        this.hillPage(ref,true)
        this.scale()
        this.change=true
        resolve()
        return
      }
      const far=id==='distant'
      const mat=far?this.mat.outer:this.mat.inner
      const group=new T.Group()
      group.name=far?'Regional terrain':'Landform '+id
      const index=far?this.wide:this.near
      for(const layer of layers){
        if(layer.name==='landmarks'){
          if(layer.lots){
            this.coarseSky=massing(layer.lots,mat.towers)
            group.add(this.coarseSky)
          }
          continue
        }
        const [i,j]=far?layer.name.split('_').map(Number):[layer.i,layer.j]
        const size=far?4800:1200
        const key=i+'_'+j
        const x=(i+.5)*size,z=(j+.5)*size
        const material=far?mat.ground:new T.ShaderMaterial({
          uniforms:{...mat.ground.uniforms,...this.ortho.page(i,j).uniforms,photoRadius:{value:this.ortho.reach}},
          vertexShader:groundVertex,fragmentShader:groundFragment
        })
        const terrain=landscape(layer.ground,material)
        const town=layer.lots?massing(layer.lots,mat.towers,{x,z}):null
        group.add(terrain)
        if(town)group.add(town)
        const road=layer.express?carriageway(layer.express,mat.road):null
        if(road)group.add(road)
        index.set(key,{x,z,terrain,town,id,road})
      }
      if(!far)this.groups.set(id,group)
      this.root.add(group)
      this.scale()
      this.change=true
      resolve()
    }
    this.coarse=this.load('distant',initial)
  }
  hillPage(ref,active){
    const i=Math.floor(ref.x/4800),j=Math.floor(ref.z/4800)
    this.hillPages.image.data[(i&31)+(j&31)*32]=active?255:0
    this.hillPages.needsUpdate=true
  }
  load(id,source){
    if(this.groups.has(id))return Promise.resolve()
    const job=this.pending.get(id)
    if(job)return job.promise
    let resolve,reject
    const promise=new Promise((a,b)=>{resolve=a;reject=b})
    this.pending.set(id,{promise,resolve,reject})
    ;(source||payload(id.startsWith('hills/')?id:'landform/'+id)).then(raw=>{
      this.worker.postMessage({id,raw},[raw.buffer])
    }).catch(error=>{
      this.pending.delete(id)
      reject(error)
    })
    return promise
  }
  scale(){
    const x=this.pivot.x,z=this.pivot.y
    for(const layer of this.wide.values()){
      const d=Math.hypot(x-layer.x,z-layer.z)
      layer.terrain.visible=d<23400
      this.forests?.update(layer.terrain,d,true)
    }
    if(this.coarseSky)this.coarseSky.visible=!this.outlook.enabled.value
    for(const [key,mesh] of this.hills){
      const layer=this.wide.get(key),d=Math.hypot(x-layer.x,z-layer.z)
      mesh.visible=d<this.hillLimit+3410&&d>2250
    }
    for(const [key,{x:u,z:v,terrain,town,road,id}] of this.near){
      const d=Math.hypot(x-u,z-v)
      terrain.visible=d<(this.hills.has(id)?6551:7421)
      this.forests?.update(terrain,d,false)
      if(terrain.visible)terrain.geometry.setIndex(indices(101,1,d<this.formDetail+865?1:2))
      if(town)town.visible=d<4330&&!this.outlook.tiles.get(key)?.active
      if(road)road.visible=d<5420
    }
  }
  async seek(x,z,force=false){
    this.pivot.set(x,z)
    this.outlook.plan(x,z)
    this.scale()
    if(!force&&Math.hypot(this.x-x,this.z-z)<434)return
    this.x=x;this.z=z
    this.ortho.plan(x,z)
    await this.coarse
    const queue=[],peaks=[]
    for(const [id,layer] of this.wide){
      const d=Math.hypot(x-layer.x,z-layer.z)
      const distance=Math.hypot(Math.max(0,Math.abs(x-layer.x)-2400),Math.max(0,Math.abs(z-layer.z)-2400))
      if(distance<=6690)queue.push({d,id})
      if(this.hillLimit&&distance<this.hillLimit+831&&!this.hills.has(id)){
        peaks.push({d,id:'hills/'+id})
      }else if(this.hills.has(id)&&distance>this.hillLimit+2020){
        const hill=this.hills.get(id)
        free(hill)
        this.hills.delete(id)
        this.hillPage(layer,false)
        this.change=true
      }
    }
    for(const [id,group] of this.groups){
      const centre=this.wide.get(id)
      if(Math.hypot(x-centre.x,z-centre.z)>11700){
        free(group);this.groups.delete(id)
        for(const [key,s] of this.near)if(s.id===id)this.near.delete(key)
      }
    }
    const jobs=queue.sort((a,b)=>a.d-b.d).map(t=>this.load(t.id))
    const hills=peaks.sort((a,b)=>a.d-b.d).map(t=>this.load(t.id).catch(error=>{
      console.warn('Using broad terrain for '+t.id,error)
    }))
    const [done]=await Promise.all([Promise.all(jobs),Promise.all(hills)])
    this.view.info.horizon=done.length
    this.scale()
  }
}
