import * as T from '../../vendor/three/three.module.js'
import {orthoPage,cellOf,keyOf,SPAN} from './archive.js'

// Both the cadastral ground and the outer DEM sample the same 1.2 km
// page in NZTM. Uniforms are stable even when the actual image is evicted.
export const aerialSample=`
uniform vec3 photoArea;
uniform sampler2D aerialImage;
uniform sampler2D streetImage;
uniform float streetRadius;
float fieldHash(vec2 coord){
  vec3 p=fract(coord.xyx*vec3(.243,.117,.137));
  p+=dot(p,p.zxy+37.13);
  return fract(p.z*(p.x+p.y));
}
float fieldNoise(vec2 point){
  vec2 p=floor(point),a=fract(point);
  a=a*a*(3.-a*2.);
  return mix(mix(fieldHash(p),fieldHash(p+vec2(1.,0.)),a.x),
             mix(fieldHash(p+vec2(0.,1.)),fieldHash(p+1.),a.x),a.y);
}
// Ground visible between the reconstructed buildings includes projected
// eaves, tree shadows and roofs from the flight. Only use their low
// frequency hue and dampness near the ground. The render supplies new
// self-shadow, contact shade, surface grain and the actual road plan.
vec3 understorey(vec2 p,vec3 value,vec3 colour,vec4 section,float level,float distanceM){
  vec2 r=mat2(.904,-.428,.428,.904)*p;
  float footprint=max(length(dFdx(p)),length(dFdy(p)));
  float small=1.-smoothstep(.311,1.67,footprint);
  float medium=1.-smoothstep(1.48,6.175,footprint);
  float grain=(fieldNoise(r*1.164)-.5)*small;
  float shrub=(fieldNoise(p*.457)-.5)*medium;
  float furrow=fieldNoise(r*vec2(.159,.607)+shrub*.58)-.5;
  float drift=fieldNoise(p*.139+grain*.313)-.5;
  float fleckLevel=drift+.58*shrub+.468*furrow+.267*grain;
  float garden=smoothstep(.244,.471,section.a);
  float paving=smoothstep(.664,.958,section.a);
  float leaf=(value.g-value.r)*.816+(value.g-value.b)*.318;
  float boundary=leaf+.041*fleckLevel;
  float green=smoothstep(-.012,.051,boundary);
  float stressed=smoothstep(.011,.096,value.r-value.b)*smoothstep(.108,.289,level);
  float path=1.-smoothstep(-.005,.028,boundary);
  path*=smoothstep(.049,.176,level+.041*fleckLevel);
  float hard=max(paving*(1.-green*.974),garden*path);
  float shadow=1.-smoothstep(.012,.187,level);
  float vigour=smoothstep(-.045,.147,leaf+.051*fleckLevel-.169*stressed);
  vec3 tint=mix(vec3(.161,.157,.065),vec3(.062,.133,.045),vigour);
  tint=mix(tint,vec3(.187,.154,.078),stressed*(1.-vigour));
  vec3 moisture=mix(vec3(.441,.492,.394),vec3(1.079,1.09,1.12),1.-shadow);
  vec3 grass=tint*moisture*(.932+.392*fleckLevel+.357*shrub+.42*grain);
  vec3 grove=mix(vec3(.028,.035,.017),vec3(.068,.092,.041),vigour);
  grove*=.839+.691*fleckLevel+.273*grain;
  vec3 meadow=mix(grove,grass,garden);
  float seal=smoothstep(.077,.311,level+.046*fleckLevel-.117*section.b);
  vec3 yard=mix(vec3(.071,.069,.067),vec3(.249,.239,.221),seal);
  yard*=.938+.17*drift+.123*furrow+.281*grain;
  vec3 surveyed=mix(meadow,yard,hard);
  float cover=max(.372*garden,section.b);
  float amount=1.-smoothstep(286.,1086.,distanceM);
  // Preserve brighter shore shelves, playing fields, native bush and
  // the original colour boundaries of unclassified fields.
  float paint=mix(.453,.817,cover)*amount;
  vec3 valueOut=mix(colour,surveyed,paint);
  valueOut*=1.-.641*pow(section.b,.936);
  return valueOut;
}
vec4 flightSurface(vec2 p,float distanceM,out float matchedSeal){
  matchedSeal=0.;
  if(photoArea.z<=0.)return vec4(0.);
  vec2 uv=(p-photoArea.xy)/1200.;
  vec3 value=texture2D(aerialImage,(uv-.5)*photoArea.z+.5).rgb;
  float level=dot(value,vec3(.231,.672,.097));
  float covered=smoothstep(.002,.016,level);
  // Partially compensate for the atmospheric veil in the source and
  // roll the bright roof edges off before reapplying directional light.
  vec3 colour=max(vec3(.005),mix(vec3(level),value,1.165)-vec3(.011,.013,.016));
  colour=colour*vec3(.861,.87,.757)/(1.+.424*level);
  if(streetRadius>0.&&distanceM<streetRadius){
    vec4 section=texture2D(streetImage,(uv-.5)*(1200./1204.)+.5);
    vec2 lanes=section.rg;
    float pass=1.-smoothstep(streetRadius*.793,streetRadius,distanceM);
    if(distanceM<1086.)colour=mix(colour,understorey(p,value,colour,section,level,distanceM),pass);
    vec3 pavement=vec3(.276,.267,.249);
    vec3 asphalt=vec3(.099,.102,.105);
    float wear=clamp(level-.147,-.16,.21);
    // The street survey stores sealed parking as 13/15. Remove old
    // field and building colours where a new paved surface is known.
    // Keep the stronger source modulation on ordinary road seals.
    float seal=smoothstep(.62,.85,lanes.r);
    matchedSeal=pass*seal;
    float lot=seal*(1.-smoothstep(.89,.999,lanes.r));
    asphalt+=wear*(.132-.113*lot);
    float tooth=fieldNoise(p*.942)-.5;
    float edge=fieldNoise(p*.134+tooth*.219)-.5;
    asphalt*=.896+.159*edge+.174*tooth;
    pavement*=.896+.228*edge+.163*tooth;
    colour=mix(colour,asphalt,pass*mix(lanes.r*.977,.997,lot));
    colour=mix(colour,mix(pavement,vec3(.583,.565,.498),lanes.r),pass*lanes.g*.869);
  }
  return vec4(colour,covered);
}
vec4 flightSurface(vec2 p,float distanceM){
  float unused;
  return flightSurface(p,distanceM,unused);
}
`
// The same light response is used on both meshes at their join.
export const flightLight=`
uniform vec3 solarFlux;
uniform vec3 diffuseFlux;
vec3 surveyLight(vec3 value,vec3 position,vec3 normal,vec3 sun){
  float beam=longShadow(position,normal);
  float cosine=clamp(dot(normal,sun),.076,1.);
  vec3 solar=diffuseFlux*vec3(.371,.428,.537)+cosine*solarFlux*vec3(1.226,1.212,1.117)*beam;
  return value*solar;
}
`
export class OrthoPages{
  constructor(archive,quality,changed,opts){
    this.archive=archive
    this.reach=opts.get('aerial')==='0'?0:[1330,2370,3180][quality]
    this.anisotropy=quality?8:4
    this.pool=quality?4:2
    this.queue=[]
    this.pages=new Map()
    this.running=0
    this.loaded=0
    this.bytes=0
    this.changed=changed
    this.fineRadius=opts.get('surface')==='0'||!this.reach?0:[0,428,672][quality]
    this.fineCount=0
    this.high=new Set()
    if(this.fineRadius)archive.index('texture').then(keys=>{
      this.high=new Set(keys.map(([i,j])=>keyOf(i,j)))
      if(Number.isFinite(this.x))this.plan(this.x,this.z)
    }).catch(err=>console.warn('Aerial detail',err))
  }
  page(i,j){
    const id=keyOf(i,j)
    if(!this.pages.has(id))this.pages.set(id,{
      i,j,stage:0,fine:false,
      uniforms:{aerialImage:{value:null},streetImage:{value:null},streetRadius:{value:0},photoArea:{value:new T.Vector3(i*SPAN,j*SPAN,0)}}
    })
    return this.pages.get(id)
  }
  at(x,z){
    return this.page(...cellOf(x,z)).uniforms
  }
  plan(x,z){
    if(!this.reach)return
    const margin=this.reach+275
    const wanted=[]
    const [i0,j0]=cellOf(x-margin,z-margin),[i1,j1]=cellOf(x+margin,z+margin)
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const id=keyOf(i,j)
      if(!this.archive.known.has(id))continue
      const dx=Math.abs(x-(i+.5)*SPAN),dz=Math.abs(z-(j+.5)*SPAN)
      const distance=Math.hypot(Math.max(0,dx-600),Math.max(0,dz-600))
      if(distance>margin)continue
      const target=this.page(i,j)
      const fine=this.high.has(id)&&distance<this.fineRadius+(target.fine?227:0)
      target.desired=fine
      if(target.stage===0||target.stage===2&&fine!==target.fine)
        wanted.push({target,rank:dx*dx+dz*dz+(!fine&&target.fine?2700000:0)})
    }
    this.queue=wanted.sort((a,b)=>a.rank-b.rank)
    this.x=x;this.z=z
    for(const p of this.pages.values()){
      if(p.stage===2&&!this.keep(p))this.drop(p)
    }
    this.run()
  }
  drop(p){
    const {aerialImage,photoArea}=p.uniforms
    const texture=aerialImage.value
    if(texture){
      this.bytes-=p.size
      this.loaded--
      if(p.fine)this.fineCount--
      texture.dispose()
      texture.image.close()
      aerialImage.value=null
      photoArea.value.z=0
    }
    p.stage=0
    p.fine=false
  }
  keep(p){
    const dx=Math.abs(this.x-(p.i+.5)*SPAN),dz=Math.abs(this.z-(p.j+.5)*SPAN)
    return Math.hypot(Math.max(0,dx-600),Math.max(0,dz-600))<=this.reach+631
  }
  run(){
    while(this.running<this.pool&&this.queue.length){
      const {target}=this.queue.shift()
      if(target.stage!==0&&(target.stage!==2||target.desired===target.fine))continue
      target.stage=1
      ++this.running
      this.get(target).catch(err=>{
        target.stage=target.uniforms.aerialImage.value?2:-1
        console.warn('Aerial sheet',target.i,target.j,err)
      }).finally(()=>{this.running--;this.run()})
    }
  }
  async get(p){
    // Keep the previous level available to every material until its
    // replacement is decoded. A jump can invalidate a pending request.
    let fine=p.desired,page
    try{page=await orthoPage(p.i,p.j,fine)}
    catch(error){
      if(!fine)throw error
      console.warn('Falling back to standard aerial sheet',p.i,p.j,error)
      this.high.delete(keyOf(p.i,p.j))
      fine=p.desired=false
      page=await orthoPage(p.i,p.j)
    }
    if(!this.keep(p)){page.close();this.drop(p);return}
    this.drop(p)
    p.fine=fine
    if(fine)this.fineCount++
    const texture=new T.Texture(page)
    texture.flipY=false
    texture.colorSpace=T.SRGBColorSpace
    texture.anisotropy=this.anisotropy
    texture.needsUpdate=true
    p.uniforms.aerialImage.value=texture
    p.uniforms.photoArea.value.z=1-2/page.width
    this.bytes+=p.size=page.width*page.height*4
    this.loaded++
    p.stage=2
    if(fine!==p.desired)this.queue.unshift({target:p})
    this.changed()
  }
}
