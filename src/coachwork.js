import * as T from '../vendor/three/three.module.js'
import {vanHandles,serviceTrim} from './service-van.js'
import {windowSeals} from './glass.js'
import {Build,V,PI,TAU,shade} from './mesh.js'

// Rest locations in the unscaled coordinate frame of each of the seven
// vehicle bodies. Project trim onto the finished body instead of a plane.
const pulls={
  wagon:[[.915,-1.038],[.92,-.102]],
  hatchback:[[.946,-1.12],[.919,-.149]],
  sedan:[[.911,-1.036],[.916,-.104]],
  suv:[[1.162,-1.002],[1.136,.002]],
  pickup:[[1.136,.293]]
}
const flap={
  wagon:[.853,-1.717],hatchback:[.864,-1.609],sedan:[.846,-1.72],
  pickup:[1.091,-1.02],suv:[1.028,-1.691]
}
export function reshapeDoors(g,info){
  const anchors=pulls[info.f]||[]
  const mirror={wagon:.633,hatchback:.629,sedan:.637,suv:.768,pickup:1.09,multivan:1.13,offroad:.351}[info.f]
  const p=g.attributes.position,indices=g.index.array,keep=[]
  const parent=Int32Array.from({length:p.count},(_,i)=>i)
  const root=i=>parent[i]===i?i:(parent[i]=root(parent[i]))
  function unite(i,j){parent[root(i)]=root(j)}
  const unique=new Map()
  // Vertices at material and normal seams can share a position. Identify
  // each loose handle and mirror to keep the original door skins intact.
  for(let i=0;i<p.count;i++){
    const key=[p.getX(i),p.getY(i),p.getZ(i)].map(n=>Math.round(n*1000)).join('/')
    if(unique.has(key))unite(i,unique.get(key))
    else unique.set(key,i)
  }
  for(let i=0;i<indices.length;i+=3){
    unite(indices[i],indices[i+1]);unite(indices[i],indices[i+2])
  }
  const protectedPart=new Set()
  for(let i=0;i<p.count;i++){
    const close=anchors.some(([y,z])=>Math.abs(p.getX(i))>.72&&
      Math.abs(p.getY(i)-y)<.042&&Math.abs(p.getZ(i)-z)<.175)
    const wing=Math.abs(p.getZ(i)-mirror)<.145&&Math.abs(p.getX(i))>.721&&p.getY(i)>info.height*.61
    const grip=info.f==='multivan'&&Math.abs(p.getX(i))>.848&&p.getY(i)>1.04&&
      p.getY(i)<1.19&&p.getZ(i)>-.05&&p.getZ(i)<.525
    const slat=info.service&&Math.abs(p.getX(i))<.56&&p.getY(i)>.731&&
      p.getY(i)<.961&&p.getZ(i)>2.30
    if(!close&&!wing&&!grip&&!slat)protectedPart.add(root(i))
  }
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2]
    if(!protectedPart.has(root(a)))continue
    keep.push(a,b,c)
  }
  g.setIndex(keep)
  return g
}
export function coachwork(mat,body,info,paint){
  const group=new T.Group(),b=new Build(group,mat),name=info.f
  const skin=new T.Mesh(body,mat.trim)
  const laser=new T.Raycaster()
  const handles=pulls[name]
  if(handles){
    for(const side of [-1,1]){
      function panel(y,z,offset=0){
        laser.set(V(side*1.7,y,z),V(-side,0,0))
        const hit=laser.intersectObject(skin,false)[0]
        const x=hit&&Math.abs(hit.point.x)>.59?hit.point.x:side*(info.track+.054)
        return V(x+side*offset,y,z)
      }
      for(const [y,z] of handles){
        const length=name==='suv'||name==='pickup'?.117:.099
        const path=[[-1,-.015,.014],[-.97,.01,.017],[-.88,.029,.022],
          [-.74,.036,.021],[-.63,.036,.02],[-.56,.036,.019],[-.36,.037,.017],
          [.45,.038,.018],[.68,.035,.021],[.89,.029,.021],[.98,.015,.02],[1,-.016,.017]]
        // Bow and round the handle section. Carry normals across the crown
        // so a narrow sky reflection can travel along the lacquer.
        const p0=panel(y,z-length*1.17),p1=panel(y,z+length*1.17)
        const pull=(s,x)=>V(T.MathUtils.lerp(p0.x,p1.x,.5+s*.424)+x*side,y,z+s*length)
        const batch=b.batch('trim')
        const ring=12
        for(let j=0;j<path.length;j++){
          const [s,x,r]=path[j],pos=pull(s,x)
          const prev=path[Math.max(0,j-1)],next=path[Math.min(path.length-1,j+1)]
          const slope=(next[1]-prev[1])/((next[0]-prev[0])*length)
          for(let i=0;i<=ring;i++){
            const a=TAU*i/ring,k=batch.p.length/3,l=k-ring-1
            const u=Math.cos(a),v=Math.sin(a)
            const norm=V(u*side,v,-slope*u).normalize()
            const pt=pos.clone().add(V(side*u*r*.71,v*r*.87,0))
            const c=shade(paint,j===4?.57:1.03)
            b.vert(batch,pt,norm,c,0,0,.86+.14*v)
            if(i&&j){
              if(side>0)batch.i.push(l-1,l,k,l-1,k,k-1)
              else batch.i.push(k,l,l-1,k-1,k,l-1)
            }
          }
        }
        const bolt=pull(-.8,.048)
        b.pipe(bolt,bolt.clone().add(V(side*.002)),.00556,0x3c4143,'trim',.0046,8)
      }
      if(side===-1&&flap[name]){
        const [y,z]=flap[name]
        let prev
        for(let j=0;j<=32;j++){
          const a=TAU*j/32,round=t=>Math.sign(t)*Math.pow(Math.abs(t),.487)
          const point=panel(y+round(Math.cos(a))*.079,z+round(Math.sin(a))*.095,.0014)
          if(prev)b.pipe(prev,point,.00163,0x302f2b,'trim',.00163,4,false)
          prev=point
        }
      }
    }
  }
  // Two slim wipers. Follow the actual windscreen, including its rake.
  windowSeals(b,info.glass)
  const glass=new T.Mesh(info.glass,mat.trim)
  function screen(x,y,off=.009){
    laser.set(V(x,y,4),V(0,0,-1))
    const point=laser.intersectObject(glass,false)[0]?.point
    if(!point||point.z<.2)return null
    point.z+=off
    return point
  }
  const base=info.service?1.418:{wagon:1.054,sedan:1.051,hatchback:1.092,suv:1.41,pickup:1.41,multivan:1.325,offroad:1.319}[name]
  for(const x of [-.295,.29]){
    let previous
    for(let i=0;i<=10;i++){
      const t=i/10,p=screen(x+(t-.5)*.521,base+.041*t)
      if(!p)continue
      if(previous)b.pipe(previous,p,.009,0x202427,'trim',.009,5,false)
      if(i===5){
        const q=screen(x+.24,base-.041)
        if(q)b.pipe(q,p,.012,0x252729,'trim',.009,6)
      }
      previous=p
    }
  }
  // The small paper card sits inside the glass. Project each edge onto
  // curved panes to keep the printing at a fixed depth behind reflections.
  const slip=(x,y,w,h,offset,col)=>{
    for(let i=0;i<4;i++){
      const low=x+i*w*.25,high=x+(i+1)*w*.25
      const pts=[screen(low,base+y,offset),screen(high,base+y,offset),
        screen(high,base+y+h,offset),screen(low,base+y+h,offset)]
      if(pts.every(Boolean))b.face('trim',col,...pts)
    }
  }
  slip(.411,.041,.126,.047,-.009,0xe8e4d8)
  slip(.414,.074,.119,.012,-.007,0x6597a2)
  slip(.422,.047,.061,.005,-.006,0x777f79)
  slip(.422,.055,.073,.003,-.006,0x494e4b)
  for(let j=0;j<4;j++)slip(.425+j*.015,.062,.008,.006,-.006,0x47454c)
  if(info.service){
    slip(.553,.024,.122,.076,-.009,shade(0xece7cf,1.63))
    slip(.565,.032,.094,.052,-.008,0x618485)
    slip(.576,.04,.069,.032,-.007,0xc1dbd5)
    slip(.588,.05,.041,.006,-.006,0x3f514a)
    slip(-.654,.429,.077,.054,-.01,0xe4e8df)
    slip(-.65,.466,.066,.013,-.009,0x5b8d78)
  }
  if(name==='wagon'){
    // High brake light tucked immediately below the lip of the rear roof.
    const c=V(0,1.452,-1.937)
    b.at(...c,PI,()=>{
      b.box(0,0,-.034,.542,.042,.086,0x3c2725,'trim')
      b.box(0,.003,.011,.525,.027,.007,0xa71217,'trim')
      for(let i=-14;i<=14;i++)b.box(i*.0177,.004,.015,.013,.01,.003,0xd02e2a,'trim')
    },-.651)
    for(const s of [-1,1]){
      // Raised rails follow the roof crown and taper into their feet.
      const path=[[-1.823,1.458],[-1.795,1.508],[-1.759,1.529],[-1.375,1.544],
        [-.826,1.556],[-.405,1.553],[-.147,1.548],[-.109,1.519],[-.062,1.481]]
      for(let i=1;i<path.length;i++){
        const k=j=>[s*.572,path[j][1],path[j][0]]
        b.pipe(k(i-1),k(i),.014,0xb1b7b1,'trim',.014,8,false)
      }
    }
  }
  if(name==='multivan')vanHandles(b,info.service)
  if(info.service)serviceTrim(b,skin)
  b.flush('Coachwork')
  return group.children[0]
}
