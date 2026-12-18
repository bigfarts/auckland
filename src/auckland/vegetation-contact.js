// Roots occlude light from the lowest part of the sky, well below the
// resolution of the regional irradiance grid. Keep the real sun shadow
// independent. Each little footprint follows the supporting triangles.
import * as T from '../../vendor/three/three.module.js'
import {groundHugging} from './vegetation-flora.js'
import {vergeCoordinates} from './vegetation-lawn.js'
import {sampleOffsets} from './vegetation-sites.js'
import {species,trunkSize} from './vegetation-species.js'
import {gardenWalls} from './vegetation-hedgerows.js'
import {trunkMargin,fenceClearance} from './vegetation-root-edge.js'
import {clamp} from './world.js'

const fields=16
const dense=new Set(['scrub','hedge','shrub','sideShrub','flowers','karamu','kawakawa','creeper','citrus','camellia','griselinia'])

// Only ground-level trees with a well resolved stem have a matching
// footprint in the worker's rolling high-resolution terrain layer.
export function measuredRoots(t,diameter=trunkSize(t)){
  return !t.wet&&!t.market&&!t.deck&&!t.vessel&&t.h>=2.1&&Math.max(t.rx,t.rz)*diameter>=.155
}

const kerbed=r=>r.k>=3&&r.k<=8&&!(r.flags&6)
// The root flare can be much wider than the bole. On a narrow verge
// constrain just the kerb-facing side, leaving the measured upper stem
// and its overhang alone. Store a 64-way bearing and 16 mm distances.
function kerbRoom(world,x,z,width){
  const road=world.roadAt(x,z,.218+1.18*width,kerbed)
  if(!road)return
  const room=road.d-road.road.half-.198-.064*width
  return rootEdge(room,Math.atan2(road.z-z,road.x-x))
}

function rootEdge(room,bearing){
  return 3+64*Math.floor(clamp(room,.128,1.824)/.016)+(Math.round(bearing*32/Math.PI)&63)
}

// Reuse the kerb treatment along measured parcels and footings. A fence
// crossing the bole needs its own opening. The extra height steps keep a
// leaning stem away from the rail without changing the crown's position.
function gardenRoom(site,t,x,z,width){
  if(width<.195||t.h<2.1)return
  const limit=Math.min(2.012,.163+1.678*width)
  let best=limit*limit,dx,dz,top
  function edge(ax,az,bx,bz,height){
    const a=ax-x,b=az-z,u=bx-ax,v=bz-az
    const k=clamp(-(a*u+b*v)/(u*u+v*v||1),0,1)
    const ex=a+k*u,ez=b+k*v,d2=ex*ex+ez*ez
    if(d2>=best)return
    best=d2
    dx=ex;dz=ez;top=height
  }
  if(t.beside){
    const {walls,sides}=site.lotWalls??=gardenWalls(site.block,site.world)
    for(let i=sides;i<walls.length;i++){
      const e=walls[i],span=limit+e.length*.5
      if(Math.abs(e.x-x)>span||Math.abs(e.z-z)>span)continue
      edge(e.ax,e.az,e.bx,e.bz,e.height)
    }
  }
  if(width>.27)for(const m of site.houses){
    if(m.a>x+limit||m.b>z+limit||m.c<x-limit||m.d<z-limit)continue
    const {s,r}=m
    if(r[6]===11||r[6]===13||.1*(r[2]+r[3])<t.y+.17)continue
    const p=r[1]
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)
      edge(s.x+p[j]*.1,s.z+p[j+1]*.1,s.x+p[i]*.1,s.z+p[i+1]*.1,2.4)
  }
  if(dx===undefined)return
  const distance=Math.sqrt(best)
  if(distance<fenceClearance(width))return
  const room=distance-trunkMargin(width)
  const height=site.elevation(x+dx,z+dz)-t.y+top+.118
  if(!Number.isFinite(height)||height<.038)return
  const lift=clamp(Math.ceil(height/.348),1,6)
  return rootEdge(room,Math.atan2(dz,dx))+lift*8192
}

// At a corner a gate path may meet the boundary at right angles.
// Constrain the flare along the walking side as well, but never undo
// the first constraint by expanding it toward the wall.
function walkRoom(site,x,z,width,first){
  if(width<.195)return
  let best=Math.min(1.89,.078+1.628*width),angle
  for(const p of site.paths){
    const a=p.ax-x,b=p.az-z,u=p.bx-p.ax,v=p.bz-p.az
    const k=clamp(-(a*u+b*v)/(u*u+v*v||1),0,1)
    const dx=a+u*k,dz=b+v*k,d2=dx*dx+dz*dz
    if(d2>=(best+p.half)**2)continue
    const gap=Math.sqrt(d2)-p.half
    if(gap<.219||gap<.329*width)continue
    let turn=Math.round(Math.atan2(dz,dx)*32/Math.PI)&63
    if(first){
      // Work in quantised bearings so a nearly square junction stays
      // square after the instance record crosses the worker boundary.
      const axis=(first-3)&63,delta=((turn-axis+32)&63)-32
      const d=Math.abs(delta)
      if(d<6||d>18)continue
      if(d>16)turn=(axis+16*Math.sign(delta)+64)&63
    }
    best=gap
    angle=turn
  }
  if(angle!==undefined)return rootEdge(best-.067-.039*width,angle*Math.PI/32)
}

// Sample the four cardinal points and corners, reducing the footprint
// at a sharp crease. Both the stem and the ground mask must see the
// same treatment when a fence ends on a bank.
function contactRadius(site,x,z,grade,radius,data,k){
  radius=site.bedRadius(x,z,radius,Math.SQRT2)
  let bend=0
  while(radius>=.092){
    bend=site.probe(x,z,grade,radius,data,k+4)
    if(bend<.157+.184*radius)break
    radius*=.563
  }
  data[k+15]=clamp(bend*.16,0,.017)
  return radius
}

export function rootConstraint(site,t,x=t.x,z=t.z,diameter=trunkSize(t),sample=true){
  if(t.vessel||t.shallow||t.bluff||t.pit||t.well||t.market||!diameter)return
  const spread=Math.max(t.rx,t.rz)*diameter
  const kerb=t.beside?kerbRoom(site.world,x,z,spread):undefined
  const primary=kerb??gardenRoom(site,t,x,z,spread)
  const walk=walkRoom(site,x,z,spread,primary)
  if(primary&&walk)t.walkEdge=walk
  const mode=primary??walk
  if(!sample||!mode)return mode
  const stem=Math.sqrt(t.rx*t.rz)*diameter*.61
  const data=site.contactProbe??=new Float32Array(fields)
  const r=contactRadius(site,x,z,t.y,clamp(.318+stem*3.13,.36,1.663),data,0)
  if(r<Math.max(.092,1.2*stem))return
  const gx=(data[4]-data[6])/(2*r),gz=(data[5]-data[7])/(2*r)
  if(gx*gx+gz*gz<=1.08**2)return mode
}

export function plantContacts(site,trees){
  const b=site.block
  if(b.level||!trees.length)return
  const data=new Float32Array(fields*trees.length)
  let n=0
  for(const t of trees){
    // Raised planters on suspended floors carry the vessel marker
    // only. A ground-level pot also supplies its measured base radius.
    if(t.wet||t.deck&&!t.vessel?.r||t.form==='nest'||t.y<.076)continue
    const width=Math.sqrt(t.rx*t.rz)
    const diameter=trunkSize(t),stem=width*diameter*.61
    const rock=t.form==='basalt'||t.form==='stone'
    const shrub=dense.has(t.form||species(t)),low=groundHugging.has(t.form)
    if(!stem&&!shrub&&!low&&t.h<(rock?.311:b.quality?.622:1.497))continue
    let radius,falloff,occluded
    const grade=t.vessel?.floor??t.y
    if(t.vessel){
      radius=t.vessel.r*1.866
      falloff=.414
      occluded=.737
    }else if(stem){
      radius=clamp(.318+stem*3.13,.36,1.663)
      falloff=clamp(stem/radius,.119,.512)
      occluded=.81
    }else if(rock){
      radius=clamp(width*1.276,.338,1.564)
      falloff=.392
      occluded=.641
    }else if(shrub){
      radius=clamp(.162+width*.906,.369,1.41)
      falloff=.179
      occluded=.529
    }else{
      radius=clamp(.171+width*.527,.266,.774)
      falloff=.127
      occluded=.357
    }
    const x=b.ox+t.x,z=b.oz+t.z,k=fields*n
    radius=contactRadius(site,x,z,grade,radius,data,k)
    // Pinch in the buried end on sharp creases and steep cuttings.
    // The probe may have found no flat area even at the smallest scale.
    if(stem&&!t.vessel&&!t.shallow&&!t.bluff){
      if(radius<Math.max(.092,1.2*stem))t.rootForm=2
      else t.rootForm=rootConstraint(site,t,x,z,diameter,false)
    }
    if(radius<.092)continue
    n++
    data[k]=t.x
    data[k+1]=grade+.136
    data[k+2]=t.z
    data[k+3]=radius
    if(!t.vessel&&(stem||shrub||low)){
      // The same four samples support the 3D root collar above this
      // contact patch, even across a stream seam or cross-slope.
      const gx=(data[k+4]-data[k+6])/(2*radius)
      const gz=(data[k+5]-data[k+7])/(2*radius)
      if(Math.abs(gx)+Math.abs(gz)>.021){
        if(stem){
          t.gradeX=gx
          t.gradeZ=gz
          if(gx*gx+gz*gz>1.08**2&&!t.shallow&&!t.bluff)t.rootForm=2
        }else if(t.pitch===undefined){
          // A low, spreading shrub or trimmed hedge follows the grade.
          // Limit the rise across its skirt as a fraction of its height.
          const slope=Math.max(t.rx,t.rz)*Math.hypot(gx,gz)
          const reach=t.form==='kiokio'?.927:low?.643:t.form==='hedge'?.789:.618
          const m=Math.min(reach,(low?.759:.417)*t.h/slope)
          t.pitch=m*gx
          t.roll=m*gz
        }
      }
    }
    data[k+12]=falloff
    data[k+13]=measuredRoots(t,diameter)?-occluded:occluded
    data[k+14]=t.h<1.5?45:t.h<4.9?73:95
  }
  if(n)return {form:'contacts',data:data.subarray(0,n*fields)}
}

function contactMaterial(mat){
  return new T.ShaderMaterial({
    uniforms:{focusPatch:mat.roadFootprint?.focusPatch||{value:new T.Vector3()}},
    transparent:true,depthWrite:false,
    blending:T.CustomBlending,
    blendSrc:T.DstColorFactor,blendDst:T.ZeroFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
    vertexShader:`
      ${vergeCoordinates}
      uniform vec3 focusPatch;
      attribute vec4 root;
      attribute vec4 slope;
      attribute vec4 corners;
      attribute vec4 penumbra;
      varying vec2 groundUV;
      varying vec2 contact;
      void main(){
        int i=int(position.y);
        float rise=0.;
        if(i<4)rise=slope[i];
        else if(i<8)rise=corners[i-4];
        groundUV=position.xz;
        vec3 p=root.xyz+vec3(position.x*root.w,rise+penumbra.w,position.z*root.w);
        vec4 v=modelViewMatrix*vec4(p,1.);
        float reach=penumbra.z;
        contact=penumbra.xy;
        float d=length(v.xyz);
        contact.y=abs(contact.y)*(1.-smoothstep(.649*reach,reach,d));
        // Keep a small contact on raised leaf litter and twigs. Hand
        // the rest over to the detailed ground alpha at walking range.
        if(penumbra.y<0.&&focusPatch.z>0.&&d<18.5){
          vec2 xz=surveyGrass((modelMatrix*vec4(p,1.)).xyz);
          vec2 uv=abs((xz-focusPatch.xy)*focusPatch.z);
          float sharp=1.-smoothstep(.337,.466,max(uv.x,uv.y));
          contact.y*=1.-.778*sharp*(1.-smoothstep(10.5,18.5,d));
        }
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec2 groundUV;
      varying vec2 contact;
      void main(){
        float r=length(groundUV);
        float core=1.-smoothstep(contact.x*.661,contact.x+.224,r);
        float fringe=1.-smoothstep(.0,1.,r);
        float shade=contact.y*(.553*core+.447*fringe);
        gl_FragColor=vec4(vec3(1.)-vec3(1.,.987,.939)*shade,1.);
      }`
  })
}

export function contactMesh({data},mat){
  const geo=new T.InstancedBufferGeometry()
  const p=[],index=[]
  for(let i=0;i<8;i++){
    const [x,z]=sampleOffsets[i]
    p.push(x,i,z)
    if(i<4)index.push(8,4+i,i,8,(i+1)%4,4+i)
  }
  p.push(0,8,0)
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setIndex(index)
  const buffer=new T.InstancedInterleavedBuffer(data,fields)
  for(const [i,name] of ['root','slope','corners','penumbra'].entries())
    geo.setAttribute(name,new T.InterleavedBufferAttribute(buffer,4,i*4))
  geo.instanceCount=data.length/fields
  const box=new T.Box3(),point=new T.Vector3()
  for(let i=0;i<data.length;i+=fields)box.expandByPoint(point.fromArray(data,i))
  geo.boundingSphere=box.getBoundingSphere(new T.Sphere())
  geo.boundingSphere.radius+=3.94
  const mesh=new T.Mesh(geo,mat.plantContact??=contactMaterial(mat))
  mesh.name='Auckland vegetation contact'
  mesh.renderOrder=-4
  return mesh
}
