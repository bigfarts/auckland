import {bloomGeometry,bloomWindow,floweringForm} from './vegetation-bloom.js'
import {seasonalShoots} from './vegetation-phenology.js'
import * as T from '../../vendor/three/three.module.js'
import {toRegion,home} from './archive.js'
import {shootVolume} from './vegetation-transport.js'
import {deciduousHabit} from './vegetation-deciduous.js'
import {shootHabit,evergreenTip} from './vegetation-shoots.js'
import {jetMesh} from './vegetation-spray.js'
import {pondMesh} from './vegetation-pond-reflection.js'
import {contactMesh} from './vegetation-contact-mesh.js'
import {vec} from './vegetation-geometry.js'
import {gardenForms,plant,leafyShrub} from './vegetation-flora.js'
import {profiles} from './vegetation-profiles.js'
import {crown,tipMatrices,tipPattern} from './vegetation-growth.js'
import {plantBands,hedgeBands,leafRange,needleRange,innerFraction} from './vegetation-materials.js'
import {conifers,stride,treePacket} from './vegetation-packet.js'

function instances(group,geo,material,count,name){
  const mesh=new T.InstancedMesh(geo,material,count)
  mesh.name='Auckland '+name
  mesh.visible=false
  mesh.userData.shared=true
  mesh.castShadow=mesh.receiveShadow=true
  if(material.plantDepth)mesh.customDepthMaterial=material.plantDepth
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  // The instance buffer moves independently of this local frame.
  mesh.matrixAutoUpdate=false
  group.add(mesh)
  mesh.updateMatrixWorld(true)
  return mesh
}

// Keep all shadow casters in one resident buffer. Compact the part
// intersecting the main lens at the start of the same list. Shadows,
// environment probes and reflected views always draw the full count.
const viewFrustum=new T.Frustum(),clipMatrix=new T.Matrix4()
function limitToView(renderer,scene,camera){
  if(camera===this.mainLens)this.count=this.viewCount
}
function restoreAll(){
  this.count=this.fullCount
}

// Spatially separated stems in one instanced draw span a whole 60 m
// cell. A shared cylinder encloses each growth model, including its
// trunk, lower branches and leaves. Project the measured, sheared
// cylinder onto each side plane so broad but short trees stay visible.
function envelope(parts,form){
  if(parts.envelope)return parts.envelope
  let lo=Infinity,hi=-Infinity,r2=0
  for(const [g] of parts){
    const p=g.attributes.position.array
    for(let i=0;i<p.length;i+=3){
      lo=Math.min(lo,p[i+1]);hi=Math.max(hi,p[i+1])
      r2=Math.max(r2,p[i]*p[i]+p[i+2]*p[i+2])
    }
  }
  return parts.envelope={lo,hi,r2,margin:form.startsWith('vault')?3.32:1.04}
}

function seen(data,k,d,box){
  const x=data[k+12],y=data[k+13],z=data[k+14]
  // Tolerate a partial walking step, projection jitter, turning and
  // displacement in strong gusts. Pollarded trees have an extra lift.
  // The vertical basis is 0.097 of tree height, so this permits
  // a wind deflection of 18% of total height before the fixed margin.
  const pad=box.margin+.024*d+1.86*Math.abs(data[k+5])
  for(let i=0;i<4;i++){
    const p=viewFrustum.planes[i],n=p.normal
    const offset=n.x*x+n.y*y+n.z*z+p.constant+pad
    if(offset>=0)continue
    const dy=n.x*data[k+4]+n.y*data[k+5]+n.z*data[k+6]
    const end=offset+dy*(dy>0?box.hi:box.lo)
    if(end>=0)continue
    const u=n.x*data[k]+n.y*data[k+1]+n.z*data[k+2]
    const v=n.x*data[k+8]+n.y*data[k+9]+n.z*data[k+10]
    if(end*end>box.r2*(u*u+v*v))return false
  }
  return true
}

// Reuse one set of buffers per block, species and distance. When a tree
// crosses into the overlap band only that species needs to be rebatched.
class Cohort{
  constructor({form,data,bank},mat){
    this.form=form;this.data=data;this.bank=bank
    this.habit=floweringForm(form)
    this.count=data.length/stride
    this.distance=new Float32Array(this.count)
    this.parts=[];this.active=[];this.shoots=[]
    // An extra batch shares the close material, wind and shadow pass.
    // Partition the existing instances so even a long hedge only needs
    // curved blades for the plants within a few metres of the lens.
    this.detail=form==='griselinia'&&mat.plantQuality>0&&!!mat.treeGriseliniaClose
    this.sizes=new Uint32Array(this.detail?4:3)
    this.prefix=new Uint32Array(this.sizes.length)
  }
  measure(eye){
    const {data,distance}=this
    for(let i=0,k=0;i<this.count;i++,k+=stride){
      const x=eye.x-data[k+12],y=eye.y-data[k+22],z=eye.z-data[k+14]
      const d=x*x+y*y+z*z
      distance[i]=d>data[k+25]?Infinity:Math.sqrt(d)/data[k+24]
    }
  }
  update(group,cache,slot){
    const close=slot===3,level=close?0:slot
    const detail=this.detail&&level===0
    const {form,active,distance,data}=this
    const {x:lo,w:hi}=detail?hedgeBands[close?1:0]:group.bands[level]
    const list=active[slot]??=new Uint32Array(this.count)
    if(!cache.extra||cache.extra.length<this.count)cache.extra=new Uint32Array(this.count)
    let n=0,extra=0,dirty=false,box
    for(let i=0;i<this.count;i++){
      // Include at least one camera update on either side, even for a
      // small fern in the shortest quality tier.
      const apron=Math.max(.95,.426/data[i*stride+24])
      if(distance[i]<lo-apron||distance[i]>hi+apron)continue
      if(group.cropping&&this.count>1){
        box??=envelope(model(form,level,cache,close),form)
        if(!seen(data,i*stride,distance[i]*data[i*stride+24],box)){
          cache.extra[extra++]=i*stride
          continue
        }
      }
      if(list[n]!==i*stride)dirty=true
      list[n++]=i*stride
    }
    const prefix=n
    for(let i=0;i<extra;i++){
      if(list[n]!==cache.extra[i])dirty=true
      list[n++]=cache.extra[i]
    }
    const flowers=this.habit&&n&&bloomWindow(this.habit,group.day)
    if(!dirty&&this.sizes[slot]===n&&!(this.habit&&n&&group.newDate)){
      if(this.prefix[slot]!==prefix){
        for(const [mesh] of this.parts[slot])mesh.viewCount=prefix
        this.prefix[slot]=prefix
      }
      return
    }
    this.sizes[slot]=n;this.prefix[slot]=prefix
    const parts=this.parts[slot]??=model(form,level,cache,close).map(([g,id])=>{
      const name=detail?(close?'treeGriseliniaClose':'treeGriselinia'):
        this.bank&&level?id.replace('tree','treeBank'):id
      return [instances(group,g,cache.mat[name],this.count,name),id.startsWith('treeWood')?16:19]
    })
    if(flowers&&!parts.at(-1)[2]){
      const key=form+level+' in bloom'
      if(!cache.models.has(key))cache.models.set(key,bloomGeometry(cache.forms.get(form),this.habit,level))
      const name='treeBloom'+level
      parts.push([instances(group,cache.models.get(key),cache.mat[name],this.count,name),19,true])
    }
    for(const [mesh,colour,isBloom] of parts){
      if(isBloom&&!flowers){mesh.visible=false;continue}
      mesh.visible=n!==0;mesh.count=n
      if(!n)continue
      if(this.count>1){
        mesh.mainLens=cache.mat.plantLens
        mesh.fullCount=n;mesh.viewCount=prefix
        mesh.onBeforeRender=limitToView
        mesh.onAfterRender=restoreAll
      }
      const m=mesh.instanceMatrix.array,c=mesh.instanceColor.array
      for(let j=0;j<n;j++){
        const src=list[j],p=src+colour
        for(let k=0;k<16;k++)m[16*j+k]=data[src+k]
        c[j*3]=data[p];c[j*3+1]=data[p+1];c[j*3+2]=data[p+2]
      }
      changed(mesh)
      mesh.computeBoundingSphere()
      // Allow for lateral crown motion at the frustum edge.
      mesh.boundingSphere.radius+=Math.min(2.7,mesh.boundingSphere.radius*.196)
    }
  }
  leaflets(group,cache,eye,radius){
    const {form,shoots,data,distance}=this
    for(let i=0,k=0;i<this.count;i++,k+=stride){
      const gap=distance[i]*data[k+24]-data[k+23]-1
      if(gap>radius){
        hide(shoots[i]);hide(shoots[i]?.core)
        continue
      }
      // Only plants within reach of the walker need a separate local
      // coordinate frame for their individual foliage.
      const tree=shoots[i]??={form,m:new T.Matrix4().fromArray(data,k),leaves:new T.Color().fromArray(data,k+19)}
      const atlas=detail(tree,group,cache,eye,radius)
      if(atlas<2&&gap<=radius*innerFraction&&cache.mat.plantQuality!==0){
        // Inner foliage uses the same blades at a shorter range. Reuse
        // its small local batches when a walker returns to this crown.
        const core=tree.core??={form,m:tree.m,leaves:tree.leaves,interior:true}
        detail(core,group,cache,eye,radius*innerFraction)
      }else hide(tree.core)
    }
  }
}

function model(form,level,cache,close=false){
  const key=form+level+(close?' near':'')
  if(!cache.models.has(key)){
    const parts=gardenForms.has(form)?plant(form,level,cache.forms,close):
      crown(form,level,cache.forms,profiles[form])
    for(const [g,id] of parts)if(/^tree(Plane|Crown)/.test(id))seasonalShoots(g,form)
    cache.models.set(key,parts)
  }
  return cache.models.get(key)
}

// Near the viewer use separate, fully dimensional tips. Cull at shoot
// granularity so a tall tree overhead doesn't submit its entire crown.
function leafletMesh(tree,group,cache,atlas,count,compact,near=false){
  const {interior}=tree
  const habit=atlas===1?shootHabit(tree.form):atlas===0?deciduousHabit(tree.form):''
  const key=atlas+(near?16:compact?8:0)+habit
  if(!cache.patterns.has(key))cache.patterns.set(key,
    atlas===1&&habit?evergreenTip(habit,compact,near):tipPattern(atlas,compact,near,habit))
  const mat=atlas===0?cache.mat.treeLamina:atlas>=4?cache.mat.treeBushBlade:
    atlas===3?cache.mat.treeSpines:cache.mat.treeBlade
  const tag=key+'/'+tree.form+(interior?'/in':'')
  if(!cache.patterns.has(tag)){
    const source=cache.patterns.get(key)
    const tips=shootVolume(source,tree.form,cache.forms.get(tree.form),true)
    if(atlas<3){
      seasonalShoots(tips,tree.form,true)
      tips.setAttribute('exterior',new T.BufferAttribute(new Uint8Array(tips.attributes.position.count).fill(interior?0:1),1))
    }
    cache.patterns.set(tag,tips)
  }
  const mesh=instances(group,cache.patterns.get(tag),mat,count,compact?'tips':'leaflets')
  mesh.matrix.copy(tree.m)
  const sphere=mesh.geometry.boundingSphere
  mesh.tipRadius2=(sphere.center.length()+sphere.radius)**2
  mesh.pollard=tree.form.startsWith('vault')
  mesh.onBeforeRender=limitToView
  mesh.onAfterRender=restoreAll
  group.sprays.push(mesh)
  mesh.updateMatrixWorld(true)
  mesh.boundingSphere=new T.Sphere()
  mesh.bounds=new T.Box3()
  mesh.count=0
  return mesh
}

function publish(mesh){
  mesh.visible=mesh.count>0
  if(!mesh.visible)return
  mesh.fullCount=mesh.viewCount=mesh.count
  mesh.bounds.getBoundingSphere(mesh.boundingSphere)
  mesh.boundingSphere.radius+=mesh.extent*1.257+1.21
  changed(mesh)
}
function changed(mesh){
  const {instanceMatrix:m,instanceColor:c,count}=mesh
  m.clearUpdateRanges();m.addUpdateRange(0,count*16)
  c.clearUpdateRanges();c.addUpdateRange(0,count*3)
  m.needsUpdate=c.needsUpdate=true
}

function hide(tree){
  if(tree?.detail)tree.detail.visible=false
  if(tree?.tips)tree.tips.visible=false
  if(tree?.near)tree.near.visible=false
}

// The leaf fan extends almost one unit along its local Y axis. A branch
// behind a hedge can still put its last leaves within reach of the eye.
// Use the closest point on the stem, after the instance's stretch and lean.
function nearFoliage(e,m,k,u,v,w){
  const a=m[k+4],b=m[k+5],c=m[k+6]
  const x=e[0]*a+e[4]*b+e[8]*c,y=e[1]*a+e[5]*b+e[9]*c,z=e[2]*a+e[6]*b+e[10]*c
  const s=Math.min(1,Math.max(0,-(x*u+y*v+z*w)/Math.max(1e-8,x*x+y*y+z*z)))
  return (u+x*s)**2+(v+y*s)**2+(w+z*s)**2<.88*.88
}

function detail(tree,group,cache,eye,radius){
  const {form,interior=false}=tree
  if(!cache.forms.has(form))return
  const key=interior?form+'/in':form
  if(!cache.tips.has(key))cache.tips.set(key,tipMatrices(form,cache.forms,interior))
  const {count,atlas,matrices,colours,extent}=cache.tips.get(key)
  const {leaves,m}=tree,e=m.elements
  const dx=e[12]-eye.x,dy=e[13]-eye.y,dz=e[14]-eye.z
  const garden=atlas===4&&cache.mat.plantQuality>0
  const limit=(radius+.49)**2
  const scale=Math.max(Math.abs(e[5])*.816,Math.hypot(e[0],e[2]),Math.hypot(e[8],e[10]))
  if(tree.near)tree.near.count=0
  if(tree.detail)tree.detail.count=0
  if(tree.tips)tree.tips.count=0
  const centre=group.tipCentre
  for(let i=0,k=0;i<count;i++,k+=16){
    const x=matrices[k+12],y=matrices[k+13],z=matrices[k+14]
    const u=dx+e[0]*x+e[4]*y+e[8]*z,v=dy+e[1]*x+e[5]*y+e[9]*z,w=dz+e[2]*x+e[6]*y+e[10]*z
    const distance=u*u+v*v+w*w
    if(distance>limit)continue
    // Stagger simplification by the apparent size of a shoot. Retaining
    // the same random sequence in both models prevents leaf locations
    // jumping when a distant twig becomes individually resolvable.
    const range=radius*(.31+.124*Math.min(2,scale*extent[i])+.027*(i%3))
    const compact=interior||cache.mat.plantQuality===0||distance>range*range
    // A blade immediately above the lens can fill half the frame.
    // Sample the same curve more finely only inside arm's reach.
    const broad=atlas===0&&cache.mat.plantQuality!==0
    const fine=broad?1.298+Math.min(.666,scale*extent[i]*.535):
      atlas===1&&cache.mat.plantQuality!==0?1.334+Math.min(.738,scale*extent[i]*.517):.88
    const near=distance<fine*fine&&(broad||atlas===1||atlas===4)||
      garden&&!compact&&nearFoliage(e,matrices,k,u,v,w)
    const mesh=near?(tree.near??=leafletMesh(tree,group,cache,atlas,count,false,true)):
      compact?(tree.tips??=leafletMesh(tree,group,cache,atlas,count,true)):
      (tree.detail??=leafletMesh(tree,group,cache,atlas,count,false))
    const index=mesh.count++
    if(!index){mesh.bounds.makeEmpty();mesh.extent=0}
    const dst=mesh.instanceMatrix.array,tint=mesh.instanceColor.array
    for(let j=0;j<16;j++)dst[index*16+j]=matrices[k+j]
    tint[index*3]=colours[i*3]*leaves.r
    tint[index*3+1]=colours[i*3+1]*leaves.g
    tint[index*3+2]=colours[i*3+2]*leaves.b
    mesh.bounds.expandByPoint(centre.set(x,y,z))
    mesh.extent=Math.max(mesh.extent,extent[i])
  }
  if(tree.near)publish(tree.near)
  if(tree.detail)publish(tree.detail)
  if(tree.tips)publish(tree.tips)
  return atlas
}

// Split an already active batch around the main lens. A moving frustum
// usually crosses just a few shoots. Swap those instances in place,
// keeping the complete draw available to shadows and reflections.
const tipPlanes=new Float64Array(16)
function visibleTip(m,k,r2){
  const x=m[k+12],y=m[k+13],z=m[k+14]
  for(let j=0;j<16;j+=4){
    const a=tipPlanes[j],b=tipPlanes[j+1],c=tipPlanes[j+2]
    const gap=x*a+y*b+z*c+tipPlanes[j+3]
    if(gap>=0)continue
    // Project the growing tip's bounding sphere onto this plane.
    // Both the parent tree and the shoot may shear along their axes.
    const u=a*m[k]+b*m[k+1]+c*m[k+2]
    const v=a*m[k+4]+b*m[k+5]+c*m[k+6]
    const w=a*m[k+8]+b*m[k+9]+c*m[k+10]
    if(gap*gap>r2*(u*u+v*v+w*w))return false
  }
  return true
}
function cropTips(mesh,camera,margin,storm){
  const e=mesh.matrix.elements,girth=Math.abs(e[5])
  // Bound bending in vegetation-wind. A fully deflected woody shoot can
  // reach ~16% of its height along the wind, plus a small branch flutter.
  // Lower boughs of pollards also arch over the carriageway at rest.
  if(storm)margin+=.85+2.1*girth
  const drop=mesh.pollard?Math.max(2.42,3.32*(girth-1.244)+.49):0
  for(let i=0;i<4;i++){
    const plane=viewFrustum.planes[i],{x,y,z}=plane.normal,j=i*4
    tipPlanes[j]=x*e[0]+y*e[1]+z*e[2]
    tipPlanes[j+1]=x*e[4]+y*e[5]+z*e[6]
    tipPlanes[j+2]=x*e[8]+y*e[9]+z*e[10]
    const lift=mesh.pollard?.57+drop*Math.abs(y):0
    tipPlanes[j+3]=x*e[12]+y*e[13]+z*e[14]+plane.constant+margin+lift
  }
  const m=mesh.instanceMatrix.array,c=mesh.instanceColor.array,r2=mesh.tipRadius2
  let a=0,b=mesh.count,dirty=false
  while(a<b){
    if(visibleTip(m,16*a,r2)){a++;continue}
    while(--b>a&&!visibleTip(m,16*b,r2)){}
    if(a===b)break
    for(let i=0;i<16;i++){
      const t=m[a*16+i]
      m[a*16+i]=m[b*16+i]
      m[b*16+i]=t
    }
    for(let i=0;i<3;i++){
      const t=c[a*3+i]
      c[a*3+i]=c[b*3+i]
      c[b*3+i]=t
    }
    dirty=true
    a++
  }
  mesh.mainLens=camera
  mesh.fullCount=mesh.count
  mesh.viewCount=a
  if(dirty)changed(mesh)
}

class Copse extends T.LOD{
  constructor(mat,chunk){
    super()
    this.cache=mat.vegetation??={mat,forms:new Map(),models:new Map(),tips:new Map(),patterns:new Map()}
    this.name='Auckland vegetation'
    this.radius=leafRange(mat.plantQuality)
    this.shrubRadius=leafRange(mat.plantQuality,true)
    this.ox=chunk.x;this.oz=chunk.z
    this.previous=vec(Infinity,Infinity,Infinity)
    this.eye=vec()
    this.tipCentre=vec()
    this.heading=new T.Quaternion()
    const list=chunk.trees[0]?.data?chunk.trees:treePacket(chunk.trees,mat.plantQuality)
    this.cohorts=[]
    this.sprays=[]
    for(const packet of list){
      if(packet.form==='contacts')this.add(contactMesh(packet,mat))
      else if(packet.form==='jets')this.add(jetMesh(packet,mat))
      else if(packet.form==='pond')this.add(pondMesh(packet,mat,chunk))
      else this.cohorts.push(new Cohort(packet,mat))
    }
  }
  update(camera){
    const {cache,cohorts,eye}=this
    const p=cache.mat.plantEye||camera.position
    // Reflections, film tiles, near and distant shadow passes all see
    // the same tree, including when their own cameras are kilometres away.
    const day=cache.mat.weather?.canopyDay?.value??46
    this.newDate=day!==this.day
    this.bands=plantBands(cache.mat)
    const extent=this.bands[1].z
    const moved=this.previous.distanceToSquared(p)>=.146
    const direct=camera?.isPerspectiveCamera&&camera===cache.mat.plantLens
    const projection=direct?camera.projectionMatrix.elements:null
    const storm=cache.mat.weather?.weatherMode?.value>.5
    const angled=direct&&(!this.cropping||storm!==this.storm||Math.abs(camera.quaternion.dot(this.heading))<.999975||
      this.fx!==projection[0]||this.fy!==projection[5]||
      Math.abs(this.px-projection[8])>.003||Math.abs(this.py-projection[9])>.003)
    if(!moved&&!angled&&!this.newDate&&this.extent===extent)return
    const refresh=moved||this.newDate||this.extent!==extent
    this.extent=extent
    this.day=day
    if(refresh)this.previous.copy(p)
    this.cropping=direct
    if(direct){
      this.heading.copy(camera.quaternion)
      this.fx=projection[0];this.fy=projection[5]
      this.px=projection[8];this.py=projection[9]
      clipMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(this.matrixWorld)
      viewFrustum.setFromProjectionMatrix(clipMatrix)
    }
    const [x,z]=toRegion(p.x,p.z)
    eye.set(x-this.ox,p.y+home.alt,z-this.oz)
    for(const cohort of cohorts){
      if(!refresh&&cohort.count<2)continue
      if(refresh)cohort.measure(eye)
      for(let slot=0;slot<cohort.sizes.length;slot++)cohort.update(this,cache,slot)
      if(!refresh||!cohort.sizes[0]&&!cohort.shoots.length)continue
      const radius=leafyShrub.has(cohort.form)?this.shrubRadius:gardenForms.has(cohort.form)?0:
        this.radius*(conifers.has(cohort.form)?needleRange:1)
      if(!radius)continue
      // The mobile tier does not load the close-up plane leaf atlas.
      // Keep the opaque models with fully dimensional blades.
      if(cache.mat.plantQuality===0){
        const atlas=cache.forms.get(cohort.form)?.cfg?.atlas
        if(atlas!==1&&atlas!==4&&atlas!==5)continue
      }
      cohort.leaflets(this,cache,eye,radius)
    }
    if(direct){
      this.storm=storm
      // Between updates the lens can turn .0142 rad, its projection
      // centre can move .003 and either end of a turn can lie .383 m
      // from the last refitted crown. Include ordinary breeze as well.
      const arc=.0142+.003/Math.min(this.fx,this.fy)
      const margin=.89+arc*(this.radius*needleRange+1)
      for(const mesh of this.sprays)if(mesh.visible)cropTips(mesh,camera,margin,storm)
    }
  }
}

export function treeMeshes(group,mat,chunk){
  group.add(new Copse(mat,chunk))
}
