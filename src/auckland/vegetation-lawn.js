// A continuously scrolling set of rooted grass tussocks. Use the same
// painted mask and elevation triangles as the ground beneath every blade.
import * as T from '../../vendor/three/three.module.js'
import {toRegion,home} from './archive.js'
import {hash,jitterSeed} from './world.js'
import {plantedWells} from './vegetation-pits.js'
import {mulchCover,bedsAt,bedRim} from './vegetation-mulch.js'
import {lawnWind} from './vegetation-wind.js'
import {windTime} from '../materials.js'
import {fallen,raspFern,threadFern,thatch,clover,plantain,daisy,seedHeads} from './vegetation-duff.js'
import {Surface,polar,move,tint,tau,vec} from './vegetation-geometry.js'

const reach=q=>q===2?17.875:13.375
const cosine=Math.cos(home.angle),sine=Math.sin(home.angle)

function debrisMaterial(mat,leaves){
  const litter=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  litter.customProgramCacheKey=()=>leaves?'Auckland curled litter':'Auckland forest floor'
  litter.onBeforeCompile=s=>{
    s.uniforms.plantEye={value:mat.plantEye}
    s.uniforms.lawnReach={value:reach(mat.plantQuality)}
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
    s.uniforms.rootMask=mat.roadFootprint?.finePaint||{value:null}
    s.uniforms.focusPatch=mat.roadFootprint?.focusPatch||{value:new T.Vector3()}
    s.uniforms.turfDay=mat.weather?.canopyDay||{value:46}
    s.uniforms.bladeFill=mat.weather?.diffuseFlux||{value:new T.Vector3(1,1,1)}
    lawnWind(s,mat)
  }
}

// Fescue threads between broader, open ryegrass fans. Keep a short
// squared end on the recently cut leaves and smooth arcs on the older
// ones. A dry basal blade folds low into the neighbouring grass.
let tuft
function clump(){
  if(tuft)return tuft
  const g=new Surface(),rnd=jitterSeed(38543)
  const colours=[0x597235,0x48662c,0x526929,0x536b33,0x476c31,0x6b7740]
  // Spread the longer blades between the lower fans. Stratifying
  // radius by area avoids clusters stacked on the very same stem.
  for(let j=0;j<14;j++){
    const a=rnd(0,tau),curved=j<3,old=j===2
    const p=polar(j*2.399+rnd(-.22,.22),Math.sqrt((j+rnd())/14)*.108,-.003)
    const across=polar(a+Math.PI*.5,rnd(.00153,.00308)*(curved?1.08:1))
    const rise=old?.019:rnd(.038,.064)*(curved?1.102:1)
    const bend=old?.053:rnd(.014,.036)
    const tip=move(p,polar(a,bend,rise))
    const c=tint(old?0x897840:colours[j%6],rnd(.653,1.147))
    const n=polar(a+Math.PI,.57,.822)
    const i=g.vertex(move(p,across,-1),n,c,0,0,.511)
    g.vertex(move(p,across),n,c,1,0,.653)
    if(curved){
      const mid=move(p,polar(a-.19,bend*.303,rise*.715+.006))
      const v=polar(a+Math.PI,.373,.928)
      g.vertex(move(mid,across,-.897),v,c,0,.53,.899)
      g.vertex(move(mid,across,.861),v,c,1,.53,.767)
      g.quad(i,i+2)
    }
    const v=polar(a,.171,.985)
    if(j%5===1){
      const k=g.vertex(move(tip,across,-.479),v,c,0,.91,1.082)
      tip.y+=.0021
      g.vertex(move(tip,across,.37),v,c,1,.91,.953)
      g.quad(k-2,k)
    }else{
      const k=g.vertex(tip,v,c,.5,1,1.071)
      g.i.push(k-2,k-1,k)
    }
  }
  // Each tilted basal fan carries a row of the shortest shoots. The
  // fragment shader separates their tips, while the taller individual
  // blades bend above the fan and cast the clump's outer silhouette.
  for(let j=0;j<9;j++){
    const base=polar(j*2.399+.91,Math.sqrt((j+rnd())/9)*.103,-.003)
    const a=rnd(0,tau),edge=polar(a+Math.PI*.5,rnd(.03,.041))
    const tip=move(base,polar(a,rnd(.011,.029),rnd(.038,.052)))
    const col=tint(colours[j%6],rnd(.957,1.174))
    const u=2*(j+1),n=polar(a+Math.PI,.531,.847)
    const k=g.vertex(move(base,edge,-1),n,col,u,0,.406)
    g.vertex(move(base,edge),n,col,u+1,0,.548)
    const v=polar(a,.101,.994)
    g.vertex(move(tip,edge,-1.115),v,col,u,1,1.222)
    g.vertex(move(tip,edge,1.067),v,col,u+1,1,1.091)
    g.quad(k,k+2)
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

// A folded blade can arch across a kerb even when its root is on turf.
const meadow=(green,blue)=>green>=39&&green<=53&&blue>=7&&blue<=37
// Opaque ground stores local sky shelter in alpha 201..255.
const hard=(mask,i)=>mask[i]>4||mask[i+3]<201||mask[i+1]>35&&!meadow(mask[i+1],mask[i+2])
const vergeGrowth=(x,z,a=0,b=0)=>Math.sin(x*.732+z*.591+a)*Math.sin(x*.572-z*.583-b)

// AT's Berm maintenance guidance describes the individual upkeep of
// residential frontages. Approximate the variation over a few metres
// and blend it across survey blocks. No address-specific state.
function growthCorner(field,k,x,z){
  if(Number.isNaN(field[k])){
    // Bend the five-metre growth pattern along the slower variations
    // in mowing height. Match the ground shader down to the roots.
    const a=Math.sin(x*.281+z*.126),b=Math.sin(x*.09-z*.392)
    const v=.631*a+.369*b
    field[k]=vergeGrowth(x,z,1.69*a,1.54*b)
    field[k+1]=v*(1.39-.39*v*v)
  }
}

// Shrink the footprint of clumps close to concrete. First test the
// outer ring more than one full blade radius from the root. Only
// within that narrow strip sample successive rings of the detailed
// mask. Reserve part of the last texel for antialiasing and wind.
function lawnRim(mask,m,width,radius,ppm,u,v){
  const h=4*radius,stride=h*width
  if(!hard(mask,m-h)&&!hard(mask,m+h)&&!hard(mask,m-stride)&&!hard(mask,m+stride)&&
    !hard(mask,m-h-stride)&&!hard(mask,m+h-stride)&&!hard(mask,m-h+stride)&&!hard(mask,m+h+stride))return 1
  for(let d=1;d<=radius;d++){
    const a=4*d,b=a*width
    if(hard(mask,m-a)||hard(mask,m+a)||hard(mask,m-b)||hard(mask,m+b)||
      hard(mask,m-a-b)||hard(mask,m-a+b)||hard(mask,m+a-b)||hard(mask,m+a+b)){
      if(d===1)return 0
      // A clear square ring gives a lower bound for the distance to a
      // straight paved edge in any direction. Account for a jittered
      // root sitting away from the centre of its mask cell.
      const inset=Math.max(Math.abs(u%1-.5),Math.abs(v%1-.5))
      return Math.min(1,(d-1-inset)*.847/(ppm*.268))
    }
  }
  return 1
}

const turf=(mask,m)=>mask[m]<=4&&mask[m+1]===32&&mask[m+2]<=38&&mask[m+3]>=201
const paved=(mask,m)=>mask[m]>104||mask[m+1]>178

// The partially covered pixel bordering a path gives a setback from
// the next solid sample. Accept scored concrete (red is the joint)
// and the G216 B255 footway when it blends with G32 B0..38 turf.
// Red road surfacing and unrelated blue inks never move a tuft.
function fringeOffset(mask,m,step){
  const n=m+step,g=mask[m+1],next=mask[n+1]
  if(g<=35||next<208||g>=next-6||mask[m]>4)return 0
  const free=(next-g)/(next-32)
  if(next===216&&!mask[n]&&mask[n+2]===255){
    const ink=1-free,b=mask[m+2]
    if(b<255*ink-2||b>38+217*ink+2)return 0
  }else if(next===255&&mask[n]<=44&&!mask[n+2]){
    if(mask[m+2]>4)return 0
  }else{
    if(mask[m]+mask[m+2]+mask[n]+mask[n+2]>4)return 0
    return Math.min(.46,free)
  }
  // Along a straight edge the border is 1 + free pixels away from
  // the root. Keep at least .87 pixels and cap the shift on corners.
  return Math.min(.68,.13+.87*free)
}

// A tuft at the first clear pixel centre needs a clear ring around it.
// Instead, root a single closer row between four confirmed turf samples.
// That gives half a pixel of support in every direction, even diagonally.
// Cache the fit once per approached metre, independent of the fine paint.
const edgeRange=.512
function edgeSeeds(mask,width,ppm,pad,i,j,seed,radius){
  const line=4*width
  const border=(m,step)=>paved(mask,m)||mask[m+1]>35&&paved(mask,m+step)
  // Compute both ends from the adjoining grid coordinates so a root
  // exactly on a metre boundary belongs to just one square.
  const u=(i+pad)*ppm,v=(j+pad)*ppm,skip=ppm<20?1:2
  const x=Math.ceil(u),z=Math.ceil(v),ex=Math.ceil((i+1+pad)*ppm),ez=Math.ceil((j+1+pad)*ppm)
  let roots,rnd
  for(let row=z;row<ez;row++){
    const start=x+((row+seed)&(skip-1))
    let m=(row*width+start)*4
    for(let col=start;col<ex;col+=skip,m+=skip*4){
      if(!turf(mask,m))continue
      if(!border(m-12,-4)&&!border(m+8,4)&&!border(m-3*line,-line)&&!border(m+2*line,line))continue
      if(!turf(mask,m-4)||!turf(mask,m-line)||!turf(mask,m-4-line))continue
      // The next row inland is covered by the ordinary jittered tufts.
      if(turf(mask,m+4+line)&&turf(mask,m-8+line)&&
        turf(mask,m+4-2*line)&&turf(mask,m-8-2*line))continue
      let dx=.5*(fringeOffset(mask,m+4,4)+fringeOffset(mask,m+4-line,4)-
        fringeOffset(mask,m-8,-4)-fringeOffset(mask,m-8-line,-4))
      let dz=.5*(fringeOffset(mask,m+line,line)+fringeOffset(mask,m+line-4,line)-
        fringeOffset(mask,m-2*line,-line)-fringeOffset(mask,m-2*line-4,-line))
      // Keep the fit inside this metre for slope and planting exclusions.
      if(col+dx<u||col+dx>=u+ppm)dx=0
      if(row+dz<v||row+dz>=v+ppm)dz=0
      if(!roots){roots=[];rnd=jitterSeed(seed)}
      const band=rnd(.314,edgeRange),angle=rnd(0,tau)
      roots.push((col+dx-u)/ppm,(row+dz-v)/ppm,band,(band*radius+.562)**2,
        Math.cos(angle),Math.sin(angle),rnd(),rnd())
    }
  }
  return roots?new Float32Array(roots):null
}

// Antialiasing at a footpath also crosses G86 gravel or the blue
// channel used for loose stones. Both need the same two-sided test.
function pathFringe(mask,m,width){
  const line=4*width
  return turf(mask,m-4)&&paved(mask,m+4)||turf(mask,m+4)&&paved(mask,m-4)||
    turf(mask,m-line)&&paved(mask,m+line)||turf(mask,m+line)&&paved(mask,m-line)
}

// At walking distance only a fraction of each square's tufts are
// tall enough to see. Random thinning left isolated islands. Keep the
// same jittered roots and distance budget, assigning the longest reach
// first to roots separated from the previous ones. Wrap the distance
// across a metre so the selection has no bias towards the perimeter.
function distributed(pattern){
  const out=new Float32Array(pattern.length)
  const gaps=new Float32Array(pattern.length/8).fill(2)
  let k=0
  for(let i=0;i<out.length;i+=8){
    const x=pattern[k],z=pattern[k+1]
    for(let j=0;j<8;j++)out[i+j]=pattern[k+j]
    out[i+2]=pattern[i+2]
    out[i+3]=pattern[i+3]
    let best=-1
    for(let j=0;j<pattern.length;j+=8){
      const u=Math.abs(x-pattern[j]),v=Math.abs(z-pattern[j+1])
      const a=Math.min(u,1-u),b=Math.min(v,1-v)
      const gap=Math.min(gaps[j>>3],a*a+b*b)
      gaps[j>>3]=gap
      if(gap>best){k=j;best=gap}
    }
  }
  return out
}

// A layout is only interchangeable on clipped turf. Keep ordinary seed
// order wherever a square includes a bank, wetland, pasture or garden.
function lawnOnly(pattern,mask,width,ppm,x,z){
  for(let i=0;i<pattern.length;i+=8){
    const u=Math.floor((x+pattern[i])*ppm),v=Math.floor((z+pattern[i+1])*ppm)
    if(!turf(mask,(v*width+u)*4))return false
  }
  return true
}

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
    a.lawn=distributed(a)
    return a
  })
}

// Each layer shares an instanced, camera-relative footprint. The close
// thatch and occasional clover stay on the same tested turf as the
// taller grass, with a second, shorter taper before their edge.
function beach(field,n,x,z){
  const i=(Math.round(z)*(n+1)+Math.round(x))*3
  return field[i]+field[i+1]+field[i+2]>70
}

const layers={
  heads:[seedHeads,'plantGrass','grass seed heads',.397],
  grass:[clump,'plantGrass','verge tufts',1],
  thatch:[thatch,'plantGrass','fine blades',.434],
  weed:[plantain,'plantChip','plantain',.008],
  clover:[clover,'plantChip','clover',.011],
  daisies:[daisy,'plantChip','lawn daisies',.0034],
  grit:[gravel,'plantChip','gravel',.434],
  ferns:[raspFern,'plantChip','rasp ferns',.051],
  threads:[threadFern,'plantChip','thread ferns',.328],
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
    this.mulch=mulchCover(mat)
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
    this.edges=new Map()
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
    const {mat,x,z,size,ground:{mask,width,pad,heights,n,step,strand}}=this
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
      const beds=bedsAt(this.mulch,x+i,z+j)
      const sx0=(east-west)/step,sz0=(south-west)/step
      const sx1=(far-south)/step,sz1=(far-east)/step
      for(let idx=0;idx<(quality===2?40:24);idx+=8){
        const a=i+pattern[idx],b=j+pattern[idx+1]
        const m=(Math.floor((b+pad)*ppm)*width+Math.floor((a+pad)*ppm))*4
        if(!meadow(mask[m+1],mask[m+2])||mask[m]||mask[m+3]<201)continue
        const light=(mask[m+1]-39)/14,age=(mask[m+2]-7)/30
        const tuft=pattern[idx+6],roll=pattern[idx+7]
        if(roll>.51+.394*light-.507*age||age>.9)continue
        if(hard(mask,m-pitch)||hard(mask,m+pitch)||hard(mask,m-line)||hard(mask,m+line))continue
        const dx=a-col*step,dz=b-row*step,first=dx+dz<=step
        const y=first?west+sx0*dx+sz0*dz:far-sx1*(step-dx)-sz1*(step-dz)
        if(y<.482||strand&&beach(strand,size,a,b))continue
        if(beds&&!bedRim(beds,x+a,z+b,y,true))continue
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
    if(!moved&&this.bedVersion===this.mulch.version&&(!primary||this.aspect===camera.aspect&&this.zoom===camera.zoom&&
      this.fov===camera.fov&&Math.abs(this.heading.dot(camera.quaternion))>.9979))return
    this.previous.copy(p)
    this.bedVersion=this.mulch.version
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
    const {step,n,heights,mask,pad,width,strand}=this.ground
    const ppm=width/(size+pad*2),layouts=library(mat.plantQuality)
    const pitch=4*Math.max(1,Math.ceil(.093*ppm)),line=width*pitch
    const radiusPx=Math.ceil(.307*ppm),edgeRim=.5*.847/(ppm*.268)
    const ia=Math.max(0,Math.floor(px-edge)),ib=Math.min(size,Math.ceil(px+edge))
    const ja=Math.max(0,Math.floor(pz-edge)),jb=Math.min(size,Math.ceil(pz+edge))
    const order=this.lawnOrder??=new Uint8Array(size*size)
    let count=0,scattered=0,chips=0,ferns=0,threads=0,fineCount=0,blooms=0,weeds=0,daisies=0
    for(let j=ja;j<jb;j++)for(let i=ia;i<ib;i++){
      const distance=Math.max(0,Math.abs(px-i-.5)-.5)**2+Math.max(0,Math.abs(pz-j-.5)-.5)**2
      const seed=hash(x+i,z+j,47327),template=layouts[seed&63]
      if(distance>template[3])continue
      const row=Math.floor(j/step),col=Math.floor(i/step),k=row*n+col
      const replaced=this.replaced?.[k-row]||0
      if(replaced===3)continue
      const west=heights[k],east=heights[k+1],south=heights[k+n],far=heights[k+n+1]
      if(planes&&outside(planes,i+.5-px,j+.5-pz,py,west,east,south,far))continue
      const beds=bedsAt(this.mulch,x+i,z+j)
      const sx0=(east-west)/step,sz0=(south-west)/step
      const sx1=(far-south)/step,sz1=(far-east)/step
      const key=j*size+i
      if(!order[key])order[key]=lawnOnly(template,mask,width,ppm,i+pad,j+pad)?2:1
      const base=order[key]===2?template.lawn:template
      let g00,g10,g01,g11,t00,t10,t01,t11,ordinary,extra
      if(distance<(radius*edgeRange+.562)**2&&ppm>=12){
        extra=this.edges.get(key)
        if(extra===undefined){
          extra=edgeSeeds(mask,width,ppm,pad,i,j,seed,radius)
          this.edges.set(key,extra)
        }
      }
      const start=extra?-extra.length:0
      for(let pos=start;pos<base.length;pos+=8){
        const pattern=pos<0?extra:base,idx=pos<0?pos-start:pos
        if(distance>pattern[idx+3]){if(pos<0)continue;break}
        const u=pattern[idx],v=pattern[idx+1],a=i+u,b=j+v
        const d=(a-px)**2+(b-pz)**2
        if(d>pattern[idx+3])continue
        const mx=(a+pad)*ppm,mz=(b+pad)*ppm
        const m=(Math.floor(mz)*width+Math.floor(mx))*4
        if(mask[m]>4||mask[m+3]<201||this.inWell?.(a,b))continue
        const green=mask[m+1],blue=mask[m+2]
        // The feathered edge of the #000bcf pond mask can share the
        // blue values of forest or basalt, but never the turf green.
        // Leave the innermost half metre for the rooted sedge clumps.
        const damp=green>=16&&green<32&&blue>=(32-green)*7
        let growth,trim
        if(green<=35&&blue<=38&&!damp){
          // Interpolate along the two turf axes. Retain the existing
          // woodland, pasture and wetland seed distribution.
          if(t00===undefined){
            const stride=2*(size+1),left=j*stride+2*i,right=left+stride
            const field=this.mowing??=new Float32Array(stride*(size+1)).fill(NaN)
            growthCorner(field,left,x+i,z+j)
            growthCorner(field,left+2,x+i+1,z+j)
            growthCorner(field,right,x+i,z+j+1)
            growthCorner(field,right+2,x+i+1,z+j+1)
            g00=field[left];t00=field[left+1]
            g10=field[left+2];t10=field[left+3]
            g01=field[right];t01=field[right+1]
            g11=field[right+2];t11=field[right+3]
          }
          // Continuous blade heights across the borders of metre cells.
          trim=(1-v)*(t00+u*(t10-t00))+v*(t01+u*(t11-t01))
          growth=(1-v)*(g00+u*(g10-g00))+v*(g01+u*(g11-g01))
        }else growth=ordinary??=vergeGrowth(x+i,z+j)
        if(blue>94&&!damp||damp&&pattern[idx+7]>.183+.059*(green-16)+.144*growth)continue
        if(strand&&beach(strand,size,a,b))continue
        const dx=a-col*step,dz=b-row*step,first=dx+dz<=step
        if(replaced&(first?1:2))continue
        const y=first?west+sx0*dx+sz0*dz:far-sx1*(step-dx)-sz1*(step-dz)
        const limit=beds?bedRim(beds,x+a,z+b,y):1
        if(!limit)continue
        const pasture=meadow(green,blue)
        const age=pasture?(blue-7)/30:0,luma=pasture?(green-39)/14:0
        if(age>.81&&pattern[idx+7]<(age-.81)*4.673)continue
        const margin=green>=57&&green<=82&&blue>14
        const stony=margin||green>=83&&green<=87&&blue<13
        if(y<(stony?.073:.482)||d+(py-y-.127)**2>pattern[idx+3])continue
        if(stony&&pathFringe(mask,m,width))continue
        if(green>35&&!stony&&!pasture||stony&&pattern[idx+7]>(margin?.837:.402))continue
        const forest=!damp&&!stony&&blue>38,roll=pattern[idx+7]
        const shape=pattern[idx+6]
        // Under a tree on a public berm there are a few lost leaves
        // but still cut grass. Keep upright ferns in genuine woodland.
        const canopy=!pasture&&!stony&&!damp&&blue>6
        const lawn=!forest&&!stony&&!pasture&&!damp
        const rim=Math.min(limit,pos<0?edgeRim:lawn?lawnRim(mask,m,width,radiusPx,ppm,mx,mz):1)
        if(!rim||!lawn&&!stony&&(hard(mask,m-pitch)||hard(mask,m+pitch)||hard(mask,m-line)||hard(mask,m+line)))continue
        const basalt=blue>78
        // Let the gaps among the leaves vary with the light and slope.
        // On bare lava the ground remains visible between the clumps.
        if(forest&&roll>(basalt?.083:.448+growth*.137))continue
        const fern=forest&&!basalt&&roll<.027+.039*growth
        const duff=forest?!fern&&roll<.233-.031*growth:pos>=0&&canopy&&shape<.00069*blue
        const shoots=forest&&!fern&&!duff
        const sx=first?sx0:sx1,sz=first?sz0:sz1
        if(Math.abs(sx)+Math.abs(sz)>1.83)continue
        const hue=fern||shoots?shape:forest&&duff?roll*4.28:roll
        // The longest visible fans spread a little further on open
        // ground. Keep the original reach on the clipped edge rows.
        const open=lawn&&!duff&&rim===1?.962+.168*pattern[idx+2]:1
        const spread=forest?.649+.623*shape+.147*growth:
          (.901+shape*.313+growth*.088)*(stony?margin?1.328:.786:rim*open)
        const c=pattern[idx+4]*spread,s=pattern[idx+5]*spread
        const layer=duff?'duff':fern?'ferns':shoots?'threads':stony?'grit':'grass'
        const mesh=this[layer]||this.create(layer)
        const matrix=mesh.instanceMatrix.array,colours=mesh.instanceColor.array
        const index=duff?scattered++:fern?ferns++:shoots?threads++:stony?chips++:count++
        if(index>=mesh.instanceMatrix.count)continue
        const t=index*16
        matrix[t]=c
        matrix[t+1]=sx*c-sz*s
        matrix[t+2]=-s
        const clipped=!stony&&!forest&&!duff&&!pasture
        const height=clipped?.693+.174*roll:margin?1.395:shoots?1.287:fern?.798+shape*.427:duff&&!forest?.933:1
        const mown=lawn&&!duff
        // The last pass misses a few long leaves beside the kerb.
        // A lateral lean catches light across shortened blade ends.
        const edgeHeight=1+(.277*shape-.053)*(1-rim)
        const ageFactor=mown?(.976+.331*trim+.111*growth)*edgeHeight:1
        const lean=mown?(.119*growth-.084*trim)*rim:0
        matrix[t+4]=lean
        const rise=(.688+.597*shape+.191*growth)*height*ageFactor
        // Keep blades upright in the narrow strip instead of shrinking
        // them proportionally in all three axes. The height limit leaves
        // space for the widest tip at maximum grassWind deflection.
        matrix[t+5]=mown?Math.min(rise,(2.77+.53*shape)*rim):rise
        matrix[t+6]=lean*.754
        matrix[t+8]=s
        matrix[t+9]=sx*s+sz*c
        matrix[t+10]=c
        matrix[t+12]=a;matrix[t+13]=y+(duff?.1336:stony?.134:.127);matrix[t+14]=b
        colours[index*3]=stony?.856+.413*shape:(.716+.409*hue-.141*growth)*(shoots?.861:1)
        colours[index*3+1]=(.899+.193*hue+.061*growth)*(shoots?.91:1)
        if(pasture||damp){
          // Allow the extra meadow and wetland height everywhere except
          // within a gust's reach of an actual step or sill.
          matrix[t+5]*=pasture?Math.max(.44,1.636+.852*growth+.721*shape-1.267*age):1.137+.714*shape+.286*growth
          if(limit<1)matrix[t+5]=Math.min(matrix[t+5],(2.77+.53*shape)*limit)
        }
        if(pasture){
          colours[index*3]*=(.437+.842*luma)*(.671+.946*age)
          colours[index*3+1]*=(.482+.889*luma)*(1.047-.191*age)
        }
        // Negative reach marks mown lawn in the shared grass shader.
        // The damp margin and the understory already have their own tint.
        colours[index*3+2]=(clipped&&!damp?-1:1)*pattern[idx+2]
        if(damp){
          colours[index*3]*=.637
          colours[index*3+1]*=.779
        }else if(pos>=0&&!forest&&!stony){
          const band=Math.min(pattern[idx+2],(mown?.361:.287)+.089*shape)
          if(d+(py-y-.127)**2>(radius*band+.537)**2)continue
          const flower=rim>.72&&age<.521&&Math.abs(sx)+Math.abs(sz)<.583&&roll<.0046+.023*Math.max(0,growth)
          const broad=flower&&shape>.669
          const white=flower&&mown&&shape<.247&&trim<.541
          const layer=flower?broad?'weed':white?'daisies':'clover':'thatch'
          const fine=this[layer]||this.create(layer)
          const slot=flower?broad?weeds++:white?daisies++:blooms++:fineCount++
          if(slot>=fine.instanceMatrix.count)continue
          const dst=fine.instanceMatrix.array,col=fine.instanceColor.array,k=slot*16
          dst[k]=c;dst[k+1]=sx*c-sz*s;dst[k+2]=-s
          dst[k+4]=lean*.71
          dst[k+5]=broad?.594+.205*shape:white?.813+.77*shape:flower?.684+.41*shape:
            (.722+.246*shape+.057*growth)*Math.min(1.49*rim,.491+.509*ageFactor)
          dst[k+6]=lean*.56
          dst[k+8]=s;dst[k+9]=sx*s+sz*c;dst[k+10]=c
          dst[k+12]=a;dst[k+13]=y+.129;dst[k+14]=b
          col[slot*3]=.721+.254*shape-.153*growth
          col[slot*3+1]=.879+.177*hue-.087*growth
          if(pasture){
            col[slot*3]*=(.492+.806*luma)*(.721+.882*age)
            col[slot*3+1]*=.521+.804*luma
          }
          col[slot*3+2]=!pasture&&layer==='thatch'?-band:band
        }
      }
    }
    if(this.grass)this.publish(this.grass,count,px,py,pz,edge)
    if(this.thatch)this.publish(this.thatch,fineCount,px,py,pz,edge*.39)
    if(this.clover)this.publish(this.clover,blooms,px,py,pz,edge*.39)
    if(this.daisies)this.publish(this.daisies,daisies,px,py,pz,edge*.39)
    if(this.weed)this.publish(this.weed,weeds,px,py,pz,edge*.39)
    if(this.duff)this.publish(this.duff,scattered,px,py,pz,edge)
    if(this.grit)this.publish(this.grit,chips,px,py,pz,edge)
    if(this.ferns)this.publish(this.ferns,ferns,px,py,pz,edge)
    if(this.threads)this.publish(this.threads,threads,px,py,pz,edge)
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
