// A continuously scrolling set of rooted grass tussocks. Use the same
// painted mask and elevation triangles as the ground beneath every blade.
import * as T from '../../vendor/three/three.module.js'
import {toRegion,home} from './archive.js'
import {hash,jitterSeed} from './world.js'
import {plantedWells} from './vegetation-pits.js'
import {lawnWind} from './vegetation-wind.js'
import {windTime} from '../materials.js'
import {fallen,raspFern,fallenDetail,fallenScatter,thatch,clover,seedHeads} from './vegetation-duff.js'
import {Surface,polar,move,tint,tau,vec} from './vegetation-geometry.js'

const reach=q=>q===2?17.875:13.375
const cosine=Math.cos(home.angle),sine=Math.sin(home.angle)
export const vergeCoordinates=`
vec2 surveyGrass(vec3 p){
  return vec2(p.x*${cosine}+p.z*${sine},p.z*${cosine}-p.x*${sine})+vec2(${home.x},${home.z});
}
`

function debrisMaterial(mat,leaves){
  const litter=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  litter.customProgramCacheKey=()=>leaves?'Auckland curled litter':'Auckland forest floor'
  litter.onBeforeCompile=s=>{
    s.uniforms.plantEye={value:mat.plantEye}
    s.uniforms.lawnReach={value:reach(mat.plantQuality)}
    const vary=leaves?'varying vec3 leafDetail;\n':''
    s.vertexShader=vary+'uniform vec3 plantEye; uniform float lawnReach;\n'+s.vertexShader
      .replace('#include <color_vertex>',`
        #include <color_vertex>
        vColor.b=color.b*instanceColor.g;
      `)
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 stem=(modelMatrix*instanceMatrix[3]).xyz;
        float r=instanceColor.b*lawnReach;
        ${leaves?fallenScatter:''}
        transformed*=1.-smoothstep(r*.687,r,distance(plantEye,stem));
      `)
    if(leaves)s.fragmentShader=vary+s.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n'+fallenDetail)
      .replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        if(!gl_FrontFacing)normal*=-1.;
      `)
  }
  return litter
}

export function lawnMaterial(mat){
  mat.plantDuff=debrisMaterial(mat,true)
  mat.plantChip=debrisMaterial(mat,false)
  const blades=mat.plantGrass=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  blades.userData.vegetation=true
  blades.customProgramCacheKey=()=>'Auckland verge grass'
  blades.onBeforeCompile=s=>{
    s.uniforms.plantEye={value:mat.plantEye}
    s.uniforms.lawnReach={value:reach(mat.plantQuality)}
    s.uniforms.windTime=windTime
    s.uniforms.lawnColour={value:mat.lawn.map}
    s.uniforms.bladeFill=mat.weather?.diffuseFlux||{value:new T.Vector3(1,1,1)}
    s.vertexShader='uniform vec3 plantEye; uniform float lawnReach; uniform float windTime; varying vec3 vergeUV;\n'+vergeCoordinates+s.vertexShader
      .replace('#include <color_vertex>',`
        #include <color_vertex>
        vColor.b=color.b*instanceColor.g;
      `)
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 stem=(modelMatrix*instanceMatrix[3]).xyz;
        float r=instanceColor.b*lawnReach;
        float close=1.-smoothstep(r*.641,r,distance(plantEye,stem));
        float gust=sin(dot(stem.xz,vec2(1.673,.49))+windTime*2.57);
        if(groveWeather<.5)transformed.x+=uv.y*uv.y*gust*.0073*smoothstep(0.,1.35,windTime);
        transformed.y*=close;
        vec3 foot=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
        vergeUV=vec3(surveyGrass(foot)/2.1,uv.y);
      `)
    lawnWind(s,mat)
    s.fragmentShader='uniform sampler2D lawnColour; uniform vec3 bladeFill; varying vec3 vergeUV;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 turf=texture2D(lawnColour,vergeUV.xy,-.216).rgb;
        // Dry, older tips tend towards ochre. Retain a darker and
        // cooler throat where neighbouring blades overlap.
        float tips=smoothstep(.036,.603,vergeUV.z);
        float straw=smoothstep(.956,1.676,vergeUV.z);
        vec3 roots=diffuseColor.rgb*mix(vec3(1.026,.967,1.072),vec3(1.21,1.037,1.051),tips);
        diffuseColor.rgb=mix(roots,turf*vec3(.266,.493,.338),.354);
        diffuseColor.rgb*=clamp(1.054+1.32*turf.g,1.049,1.542);
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.25,1.081,.884),straw);
      `)
      .replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        if(!gl_FrontFacing)normal*=-1.;
      `)
      .replace('#include <opaque_fragment>',`
        // Thin tissue also receives light through the back of the leaf.
        // Preserve the deep shadow of the root and the current sun level.
        float soft=smoothstep(.017,.547,vergeUV.z);
        float sunlit=smoothstep(.017,.143,outgoingLight.g);
        outgoingLight*=mix(vec3(1.),vec3(1.13,1.091,1.081),sunlit);
        outgoingLight+=diffuseColor.rgb*vec3(.056,.051,.037)*bladeFill*soft;
        #include <opaque_fragment>
      `)
  }
}

let tuft
function clump(){
  if(tuft)return tuft
  const g=new Surface(),rnd=jitterSeed(38543)
  const colours=[0x667b3c,0x556e36,0x59752b,0x657f40,0x4d672e,0x938944]
  for(let j=0;j<14;j++){
    const a=rnd(0,tau),long=j<3
    const p=polar(j*2.4,rnd(.005,.065))
    const across=polar(a+Math.PI*.5,rnd(.00137,.00391))
    const rise=rnd(.022,.063)*(long?1.27:1)
    const tip=move(p,polar(a,rnd(.007,.043),rise))
    const n=polar(a,.316,.949)
    const c=tint(colours[j%6],rnd(.658,1.094))
    const i=g.vertex(move(p,across,-1),n,c,0,0,.671)
    g.vertex(move(p,across),n,c,1,0,.671)
    if(long){
      const mid=p.clone().lerp(tip,.576)
      mid.y+=rise*.193
      g.vertex(move(mid,across,-.681),n,c,0,.6,.809)
      g.vertex(move(mid,across,.681),n,c,1,.6,.809)
      g.quad(i,i+2)
    }
    const v=g.vertex(tip,n,c,.5,1,1.148)
    g.i.push(v-2,v-1,v)
  }
  return tuft=g.geometry()
}

let looseRock
function gravel(){
  if(looseRock)return looseRock
  const g=new Surface(),rnd=jitterSeed(56271)
  const colours=[0x614f44,0x644b3c,0x735f57,0x4d3e34,0x584a42]
  for(let i=0;i<5;i++){
    const n=7,r=rnd(.006,.017),h=r*rnd(.492,.879)
    const a=i*2.399
    const p=polar(a,rnd(.022,.091),-.0025)
    const c=tint(colours[i],rnd(.41,.868))
    const tip=g.vertex(move(p,polar(a,r*.273,h)),vec(0,1,0),c,0,1)
    for(let j=0;j<n;j++){
      const dir=polar(a+j*tau/n,rnd(.589,1.27))
      dir.z*=.757
      g.vertex(move(p,dir,r),move(vec(0,.732,0),dir,.67).normalize(),c,j/n,0,rnd(.51,.83))
      g.i.push(tip,tip+1+(j+1)%n,tip+1+j)
    }
  }
  return looseRock=g.geometry()
}

// The tallest blade can arch across the kerb even when its centre is
// rooted on turf. Reject tufts one texel from a paving or kerb sample.
const meadow=(green,blue)=>green>=39&&green<=53&&blue>=7&&blue<=37
const hard=(mask,i)=>mask[i]>4||mask[i+3]<251||mask[i+1]>35&&!meadow(mask[i+1],mask[i+2])

// Each square uses a stable, stratified jitter pattern. Sorting by
// maximum viewing distance allows distant squares to reject their finest
// blades before reading the surface texture or sampling the height field.
const patterns=[]
function library(quality){
  if(patterns[quality])return patterns[quality]
  const per=quality===2?9:8,n=per*per,radius=reach(quality)
  const rnd=jitterSeed(83673)
  return patterns[quality]=Array.from({length:64},()=>{
    const a=new Float32Array(8*n)
    const order=Array.from({length:n},(_,i)=>i)
    for(let i=n-1;i>0;i--){
      const j=Math.floor(rnd(0,i+1)),v=order[i]
      order[i]=order[j];order[j]=v
    }
    for(let i=0;i<n;i++){
      const index=order[i]
      const band=.224+.776*((n-i-rnd())/n)**3
      const angle=rnd(0,tau)
      a[i*8]=(index%per+rnd(.043,.957))/per
      a[i*8+1]=(Math.floor(index/per)+rnd(.043,.957))/per
      a[i*8+2]=band
      a[i*8+3]=(band*radius+.562)**2
      a[i*8+4]=Math.cos(angle);a[i*8+5]=Math.sin(angle)
      a[i*8+6]=rnd();a[i*8+7]=rnd()
    }
    return a
  })
}

// Each layer shares an instanced, camera-relative footprint. The close
// thatch and occasional clover stay on the same tested turf as the
// taller grass, with a second, shorter taper before their edge.
const layers={
  heads:[seedHeads,'plantGrass','grass seed heads',.397],
  grass:[clump,'plantGrass','verge tufts',1],
  thatch:[thatch,'plantGrass','fine blades',.434],
  clover:[clover,'plantChip','clover',.011],
  grit:[gravel,'plantChip','gravel',.434],
  ferns:[raspFern,'plantChip','rasp ferns',.031],
  duff:[fallen,'plantDuff','litter',.314]
}

// Keep one complete field for film tiles, even while the renderer uses
// the projection of just one corner. Most of a 35 m disc of grass is
// behind the walker. Reject whole square metres before testing blades.
// Each plane includes 0.5 m of camera motion, room for turning and a
// cushion for the overhang and motion of a tall fern or seed head.
function clipping(camera){
  const m=camera.matrixWorld.elements
  const planes=[]
  const v=Math.tan(camera.fov*Math.PI/360)/camera.zoom
  for(const axis of [0,4]){
    const angle=Math.atan(axis===0?v*camera.aspect:v)+.17
    const f=-Math.sin(angle)
    for(const sign of [1,-1]){
      const a=sign*Math.cos(angle)
      const u=f*m[8]+a*m[axis],z=f*m[10]+a*m[axis+2]
      const x0=u*cosine+z*sine,z0=z*cosine-u*sine
      const y0=f*m[9]+a*m[axis+1]
      planes.push(x0,y0,z0,.51+.987*(Math.abs(x0)+Math.abs(z0))+.74*Math.abs(y0))
    }
  }
  return planes
}

function outside(planes,x,z,eye,a,b,c,d){
  const low=Math.min(a,b,c,d)-eye+.132,high=Math.max(a,b,c,d)-eye+.132
  for(let i=0;i<16;i+=4){
    const y=planes[i+1]
    if(planes[i]*x+y*(y>0?high:low)+planes[i+2]*z+planes[i+3]<0)return true
  }
  return false
}

class Sward extends T.LOD{
  constructor({x,z,size},packet,mat){
    super()
    this.x=x;this.z=z;this.size=size
    this.ground=packet
    this.inWell=plantedWells(x,z,size)
    // Retaining walls split selected terrain triangles into two surfaces.
    // Suppress roots on the superseded slope, including litter and gravel.
    if(packet.retention?.cuts?.length){
      const replaced=this.replaced=new Uint8Array((packet.n-1)**2)
      for(const [id] of packet.retention.cuts)replaced[id>>1]|=1<<(id&1)
    }
    const {width,pad,mask}=packet,ppm=width/(size+pad*2)
    for(let j=1;j<size&&!this.pasture;j+=3)for(let i=1;i<size;i+=3){
      const m=4*(Math.floor((j+pad)*ppm)*width+Math.floor((i+pad)*ppm))
      if(meadow(mask[m+1],mask[m+2])&&!mask[m]){this.pasture=true;break}
    }
    this.mat=mat
    this.previous=new T.Vector3(Infinity,Infinity,Infinity)
    this.name='Auckland grass'
  }
  create(layer){
    const [geometry,id,label,density]=layers[layer]
    const cap=Math.ceil((this.mat.plantQuality===2?23400:11000)*density)
    const m=new T.InstancedMesh(geometry(),this.mat[id],cap)
    m.name='Auckland '+label
    this[layer]=m
    m.userData.shared=true
    m.receiveShadow=true
    m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(cap*3),3)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.instanceColor.setUsage(T.DynamicDrawUsage)
    this.add(m)
    m.updateMatrixWorld(true)
    return m
  }
  seeds(px,py,pz,planes){
    const {mat,x,z,size,ground:{mask,width,pad,heights,n,step}}=this
    const quality=mat.plantQuality,radius=reach(quality)
    const edge=radius*1.71+.72
    const ppm=width/(size+pad*2)
    const pitch=Math.ceil(.162*ppm)*4,line=width*pitch
    const ia=Math.max(0,Math.floor(px-edge)),ib=Math.min(size,Math.ceil(px+edge))
    const ja=Math.max(0,Math.floor(pz-edge)),jb=Math.min(size,Math.ceil(pz+edge))
    const layouts=library(quality)
    let count=0
    for(let j=ja;j<jb;j++)for(let i=ia;i<ib;i++){
      if((i+.5-px)**2+(j+.5-pz)**2>edge*edge)continue
      const pattern=layouts[hash(x+i,z+j,2493)&63]
      const row=Math.floor(j/step),col=Math.floor(i/step),k=row*n+col
      if(this.replaced?.[k-row])continue
      const west=heights[k],east=heights[k+1],south=heights[k+n],far=heights[k+n+1]
      if(planes&&outside(planes,i+.5-px,j+.5-pz,py,west,east,south,far))continue
      const sx0=(east-west)/step,sz0=(south-west)/step
      const sx1=(far-south)/step,sz1=(far-east)/step
      for(let idx=0;idx<(quality===2?40:24);idx+=8){
        const a=i+pattern[idx],b=j+pattern[idx+1]
        const m=(Math.floor((b+pad)*ppm)*width+Math.floor((a+pad)*ppm))*4
        if(!meadow(mask[m+1],mask[m+2])||mask[m]||mask[m+3]<251)continue
        const light=(mask[m+1]-39)/14,age=(mask[m+2]-7)/30
        const tuft=pattern[idx+6],roll=pattern[idx+7]
        if(roll>.51+.394*light-.507*age||age>.9)continue
        if(hard(mask,m-pitch)||hard(mask,m+pitch)||hard(mask,m-line)||hard(mask,m+line))continue
        const dx=a-col*step,dz=b-row*step,first=dx+dz<=step
        const y=first?west+sx0*dx+sz0*dz:far-sx1*(step-dx)-sz1*(step-dz)
        const span=1.24+tuft*.47
        if((px-a)**2+(pz-b)**2+(py-y-.132)**2>(radius*span+.572)**2)continue
        const sx=first?sx0:sx1,sz=first?sz0:sz1
        if(Math.abs(sx)+Math.abs(sz)>1.481)continue
        const mesh=this.heads||this.create('heads')
        if(count>=mesh.instanceMatrix.count)continue
        const dst=mesh.instanceMatrix.array,colours=mesh.instanceColor.array
        const t=count*16,cm=count*3
        const spread=.711+.646*tuft,c=pattern[idx+4]*spread,s=pattern[idx+5]*spread
        dst[t]=c;dst[t+1]=sx*c-sz*s;dst[t+2]=-s
        dst[t+5]=.337+tuft*.599+.25*light+.14*roll
        dst[t+8]=s;dst[t+9]=sx*s+sz*c;dst[t+10]=c
        dst[t+12]=a;dst[t+13]=y+.129;dst[t+14]=b
        colours[cm]=(.522+.664*light)*(.671+.789*age)
        colours[cm+1]=.59+.522*light
        colours[cm+2]=span
        count++
      }
    }
    if(this.heads)this.publish(this.heads,count,px,py,pz,edge)
  }
  update(camera){
    const {mat,x,z,size}=this,p=mat.plantEye
    // Reflections have their own cameras, often looking away from the
    // viewer. Don't let one of them replace the active walking frustum.
    const primary=camera?.isPerspectiveCamera&&camera.position===p
    const moved=this.previous.distanceToSquared(p)>=.242
    if(!moved&&(!primary||this.aspect===camera.aspect&&this.zoom===camera.zoom&&
      this.fov===camera.fov&&Math.abs(this.heading.dot(camera.quaternion))>.9979))return
    this.previous.copy(p)
    const [u,v]=toRegion(p.x,p.z),px=u-x,pz=v-z,py=p.y+home.alt
    const near=Math.max(Math.abs(px-size*.5),Math.abs(pz-size*.5))<size*.5+32
    let planes
    if(primary){
      this.heading??=new T.Quaternion()
      this.heading.copy(camera.quaternion)
      this.aspect=camera.aspect;this.zoom=camera.zoom;this.fov=camera.fov
      if(near)planes=clipping(camera)
    }else this.aspect=null
    if(this.pasture)this.seeds(px,py,pz,planes)
    const radius=reach(mat.plantQuality),edge=radius+.75
    if(px< -edge||pz< -edge||px>size+edge||pz>size+edge){
      for(const layer in layers)if(layer!=='heads'&&this[layer])this[layer].visible=false
      return
    }
    const {step,n,heights,mask,pad,width}=this.ground
    const ppm=width/(size+pad*2),layouts=library(mat.plantQuality)
    const pitch=4*Math.max(1,Math.round(.067*ppm)),line=width*pitch
    const ia=Math.max(0,Math.floor(px-edge)),ib=Math.min(size,Math.ceil(px+edge))
    const ja=Math.max(0,Math.floor(pz-edge)),jb=Math.min(size,Math.ceil(pz+edge))
    let count=0,scattered=0,chips=0,ferns=0,fineCount=0,blooms=0
    for(let j=ja;j<jb;j++)for(let i=ia;i<ib;i++){
      const distance=Math.max(0,Math.abs(px-i-.5)-.5)**2+Math.max(0,Math.abs(pz-j-.5)-.5)**2
      const pattern=layouts[hash(x+i,z+j,47327)&63]
      if(distance>pattern[3])continue
      const row=Math.floor(j/step),col=Math.floor(i/step),k=row*n+col
      const replaced=this.replaced?.[k-row]||0
      if(replaced===3)continue
      const west=heights[k],east=heights[k+1],south=heights[k+n],far=heights[k+n+1]
      if(planes&&outside(planes,i+.5-px,j+.5-pz,py,west,east,south,far))continue
      const sx0=(east-west)/step,sz0=(south-west)/step
      const sx1=(far-south)/step,sz1=(far-east)/step
      const growth=Math.sin((x+i)*.732+(z+j)*.591)*Math.sin((x+i)*.572-(z+j)*.583)
      for(let idx=0;idx<pattern.length&&distance<=pattern[idx+3];idx+=8){
        const a=i+pattern[idx],b=j+pattern[idx+1]
        const d=(a-px)**2+(b-pz)**2
        if(d>pattern[idx+3])continue
        const m=(Math.floor((b+pad)*ppm)*width+Math.floor((a+pad)*ppm))*4
        if(mask[m]>4||mask[m+2]>94||mask[m+3]<251||this.inWell?.(a,b))continue
        const green=mask[m+1],blue=mask[m+2]
        const pasture=meadow(green,blue)
        const age=pasture?(blue-7)/30:0,luma=pasture?(green-39)/14:0
        if(age>.81&&pattern[idx+7]<(age-.81)*4.673)continue
        const margin=green>=57&&green<=82&&blue>14
        const stony=margin||green>=83&&green<=87&&blue<13
        if(green>35&&!stony&&!pasture||stony&&pattern[idx+7]>(margin?.837:.402))continue
        const forest=!stony&&blue>38,roll=pattern[idx+7]
        if(!forest&&!stony&&(hard(mask,m-pitch)||hard(mask,m+pitch)||hard(mask,m-line)||hard(mask,m+line)))continue
        const basalt=blue>78
        // Let the gaps among the leaves vary with the light and slope.
        // On bare lava the ground remains visible between the clumps.
        if(forest&&roll>(basalt?.083:.422+growth*.113))continue
        const fern=forest&&!basalt&&roll<.014+.013*growth
        const duff=forest&&!fern&&roll<.257
        const shoots=forest&&!fern&&!duff
        const dx=a-col*step,dz=b-row*step,first=dx+dz<=step
        if(replaced&(first?1:2))continue
        const y=first?west+sx0*dx+sz0*dz:far-sx1*(step-dx)-sz1*(step-dz)
        if(y<.073||d+(py-y-.127)**2>pattern[idx+3])continue
        const sx=first?sx0:sx1,sz=first?sz0:sz1
        if(Math.abs(sx)+Math.abs(sz)>1.83)continue
        const shape=pattern[idx+6],hue=fern||shoots?shape:duff?roll*3.87:roll
        const spread=forest?.619+.69*shape+.147*growth:
          (.897+shape*.358+growth*.102)*(stony?margin?1.328:.786:1)
        const c=pattern[idx+4]*spread,s=pattern[idx+5]*spread
        const layer=duff?'duff':fern?'ferns':stony?'grit':'grass'
        const mesh=this[layer]||this.create(layer)
        const matrix=mesh.instanceMatrix.array,colours=mesh.instanceColor.array
        const index=duff?scattered++:fern?ferns++:stony?chips++:count++
        if(index>=mesh.instanceMatrix.count)continue
        const t=index*16
        matrix[t]=c
        matrix[t+1]=sx*c-sz*s
        matrix[t+2]=-s
        matrix[t+5]=(.572+.624*shape+.226*growth)*(margin?1.395:shoots?1.512:1)
        matrix[t+8]=s
        matrix[t+9]=sx*s+sz*c
        matrix[t+10]=c
        matrix[t+12]=a;matrix[t+13]=y+(duff?.1336:stony?.134:.127);matrix[t+14]=b
        colours[index*3]=stony?.856+.413*shape:(.786+.364*hue-.12*growth)*(shoots?.626:1)
        colours[index*3+1]=(.899+.193*hue+.061*growth)*(shoots?.614:1)
        if(pasture){
          // Keep the blade tips and the straw at their roots aligned to
          // the soil map, particularly across a narrow grazing contour.
          matrix[t+5]*=Math.max(.44,1.636+.852*growth+.721*shape-1.267*age)
          colours[index*3]*=(.437+.842*luma)*(.671+.946*age)
          colours[index*3+1]*=(.482+.889*luma)*(1.047-.191*age)
        }
        colours[index*3+2]=pattern[idx+2]
        if(!forest&&!stony){
          const band=Math.min(pattern[idx+2],.287+.089*shape)
          if(d+(py-y-.127)**2>(radius*band+.537)**2)continue
          const flower=age<.521&&roll<.004+.019*Math.max(0,growth)&&Math.abs(sx)+Math.abs(sz)<.583
          const fine=flower?(this.clover||this.create('clover')):(this.thatch||this.create('thatch'))
          const slot=flower?blooms++:fineCount++
          if(slot>=fine.instanceMatrix.count)continue
          const dst=fine.instanceMatrix.array,col=fine.instanceColor.array,k=slot*16
          dst[k]=c;dst[k+1]=sx*c-sz*s;dst[k+2]=-s
          dst[k+5]=flower?.806+.429*shape:.931+.238*shape+.076*growth
          dst[k+8]=s;dst[k+9]=sx*s+sz*c;dst[k+10]=c
          dst[k+12]=a;dst[k+13]=y+.129;dst[k+14]=b
          col[slot*3]=.823+.271*shape-.161*growth
          col[slot*3+1]=.917+.159*hue-.094*growth
          if(pasture){
            col[slot*3]*=(.492+.806*luma)*(.721+.882*age)
            col[slot*3+1]*=.521+.804*luma
          }
          col[slot*3+2]=band
        }
      }
    }
    if(this.grass)this.publish(this.grass,count,px,py,pz,edge)
    if(this.thatch)this.publish(this.thatch,fineCount,px,py,pz,edge*.39)
    if(this.clover)this.publish(this.clover,blooms,px,py,pz,edge*.39)
    if(this.duff)this.publish(this.duff,scattered,px,py,pz,edge)
    if(this.grit)this.publish(this.grit,chips,px,py,pz,edge)
    if(this.ferns)this.publish(this.ferns,ferns,px,py,pz,edge)
  }
  publish(mesh,count,px,py,pz,edge){
    mesh.visible=count>0
    mesh.count=Math.min(count,mesh.instanceMatrix.count)
    if(mesh.visible){
      mesh.instanceMatrix.clearUpdateRanges()
      mesh.instanceColor.clearUpdateRanges()
      mesh.instanceMatrix.addUpdateRange(0,mesh.count*16)
      mesh.instanceColor.addUpdateRange(0,mesh.count*3)
      mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
      mesh.boundingSphere??=new T.Sphere()
      mesh.boundingSphere.center.set(px,py,pz)
      mesh.boundingSphere.radius=edge+.413
    }
  }
}

export function lawnMesh(mesh,packet,chunk,mat){
  if(mat.plantGrass)mesh.add(new Sward(chunk,packet,mat))
}
