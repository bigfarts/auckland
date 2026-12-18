// Metres, Y up. All the little pieces of each street section are drawn in
// batches, preserving a single transform and culling volume per material.
import * as T from '../vendor/three/three.core.js'

export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const PI=Math.PI, TAU=PI*2, clamp=T.MathUtils.clamp, mix=T.MathUtils.lerp
let state=202412
export function seed(n){state=n>>>0}
export function withSeed(n,fn){
  const saved=state
  seed(n)
  try{return fn()}finally{state=saved}
}
export function rand(a=0,b=1){
  state=(Math.imul(state,1664525)+1013904223)>>>0
  return a+(b-a)*state/4294967296
}
export const pick=a=>a[Math.floor(rand(0,a.length))]
const colors=new Map()
export function rgb(c){
  if(c.isColor) return c
  if(!colors.has(c)) colors.set(c,new T.Color(c))
  return colors.get(c)
}
export const shade=(c,k)=>rgb(c).clone().multiplyScalar(k)
const P=V()
const UP=V(0,1,0),X=V(1)
const xyz=p=>p.isVector3?p:V(...p)
// Each worker has its own module. Check out the scratch vectors while a
// face is emitted so nested builders cannot change its points or normal.
const scratch=()=>({a:V(),b:V(),c:V(),d:V(),A:V(),B:V(),N:V(),uv:[0,0,0,0,0,0,0,0]})
let spare=scratch()
const point=(p,t)=>p.isVector3?p:p.length===3?t.set(p[0]??0,p[1]??0,p[2]??0):V(...p)

const plain=new Set(['paint','metal','detail','far','iron','stripe'])
const unitUV=new Set(['plane','garden','folia','litter'])
// Preserve full precision in the metric positions. The smaller components
// only carry unit directions, colour and local coordinates. The bake
// exporter uses the original float channels for its independent layout.
function attributes(g,b,id,compact){
  g.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
  if(!compact||b.p.length<384){
    g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3))
    g.setAttribute('color',new T.Float32BufferAttribute(b.c,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(b.u,2))
    return
  }
  const n=new Int8Array(b.n.length)
  for(let i=0;i<n.length;i++)n[i]=Math.round(b.n[i]*127)
  g.setAttribute('normal',new T.BufferAttribute(n,3,true))
  const tint=new T.Float16BufferAttribute(b.c.length,3)
  for(let i=0;i<b.c.length;i++)tint.array[i]=T.DataUtils.toHalfFloat(b.c[i])
  g.setAttribute('color',tint)
  if(unitUV.has(id)){
    const uv=new Uint16Array(b.u.length)
    for(let i=0;i<uv.length;i++)uv[i]=Math.round(Math.min(1,Math.max(0,b.u[i]))*65535)
    g.setAttribute('uv',new T.BufferAttribute(uv,2,true))
  }else if(!plain.has(id))g.setAttribute('uv',new T.Float32BufferAttribute(b.u,2))
}

export class Build {
  constructor(scene,materials){
    this.scene=scene
    this.mat=materials
    this.batches=new Map()
    this.m=new T.Matrix4()
    this.normal=new T.Matrix3()
    this.solids=[]
    this.windowKey=null
  }
  world(x,y,z){return V(x,y,z).applyMatrix4(this.m)}
  at(x,y,z,yaw,fn,rx=0,rz=0){
    const m=this.m
    this.m=m.clone().multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,yaw,rz,'YXZ')).setPosition(x,y,z))
    this.normal.setFromMatrix4(this.m)
    fn()
    this.m=m
    this.normal.setFromMatrix4(m)
  }
  obstacle(x,z,w,d){
    const p=this.world(x,0,z),e=this.m.elements
    this.solids.push({x:p.x,z:p.z,cos:e[0],sin:e[8],w:w/2,d:d/2})
  }
  flush(name,limit=Infinity){
    for(const [id,b] of this.batches){
      const g=new T.BufferGeometry()
      attributes(g,b,id,this.mat.compact)
      g.setIndex(b.i)
      g.computeBoundingSphere()
      const mat=this.mat[id]
      const mesh=new T.Mesh(g,mat)
      mesh.name=name+' '+id
      mesh.castShadow=mat.userData.casts!==false
      mesh.receiveShadow=true
      mesh.userData.limit=mat.userData.limit||limit
      mesh.matrixAutoUpdate=false
      this.scene.add(mesh)
    }
    this.batches.clear()
  }
  batch(id){
    if(id==='glass'&&this.windowKey)id=this.windowKey
    if(!this.batches.has(id))this.batches.set(id,{p:[],n:[],c:[],u:[],i:[]})
    return this.batches.get(id)
  }
  vert(b,p,n,c,u,v,ao=1){
    P.copy(p).applyMatrix4(this.m)
    b.p.push(P.x,P.y,P.z)
    P.copy(n).applyMatrix3(this.normal)
    b.n.push(P.x,P.y,P.z)
    b.c.push(c.r*ao,c.g*ao,c.b*ao)
    b.u.push(u,v)
  }
  face(id,col,a,b,c,d,uv,ao,ns){
    const g=this.batch(id),i=g.p.length/3,color=rgb(col)
    const f=spare||scratch()
    spare=null
    const {A,B,N}=f
    a=point(a,f.a);b=point(b,f.b);c=point(c,f.c);if(d)d=point(d,f.d)
    N.crossVectors(A.subVectors(b,a),B.subVectors(d||c,a)).normalize()
    if(!uv){
      const s=this.mat[id].userData.tile||1
      uv=f.uv
      uv[2]=uv[4]=A.length()/s
      uv[5]=uv[7]=B.length()/s
    }
    this.vert(g,a,ns?.[0]||N,color,uv[0],uv[1],ao?.[0])
    this.vert(g,b,ns?.[1]||N,color,uv[2],uv[3],ao?.[1])
    this.vert(g,c,ns?.[2]||N,color,uv[4],uv[5],ao?.[2])
    g.i.push(i,i+1,i+2)
    if(d){
      this.vert(g,d,ns?.[3]||N,color,uv[6],uv[7],ao?.[3])
      g.i.push(i,i+2,i+3)
    }
    spare=f
  }
  box(x,y,z,w,h,d,col,id='paint',bottom=1){
    const a=x-w/2,b=x+w/2,l=y-h/2,r=y+h/2,f=z+d/2,t=z-d/2
    const ao=bottom===1?null:[bottom,bottom,1,1]
    this.face(id,col,[a,l,f],[b,l,f],[b,r,f],[a,r,f],null,ao)
    this.face(id,col,[b,l,t],[a,l,t],[a,r,t],[b,r,t],null,ao)
    this.face(id,col,[b,l,f],[b,l,t],[b,r,t],[b,r,f],null,ao)
    this.face(id,col,[a,l,t],[a,l,f],[a,r,f],[a,r,t],null,ao)
    this.face(id,col,[a,r,f],[b,r,f],[b,r,t],[a,r,t])
    this.face(id,col,[b,l,f],[a,l,f],[a,l,t],[b,l,t])
  }
  // Beam in the vertical XY plane, depth along Z.
  beam(x,y,x2,y2,z,h,d,col,id){
    this.at((x+x2)/2,(y+y2)/2,z,0,()=>this.box(0,0,0,Math.hypot(x2-x,y2-y),h,d,col,id),0,Math.atan2(y2-y,x2-x))
  }
  pipe(a,b,r,col,id='paint',r2=r,sides=8,cap=true){
    a=xyz(a);b=xyz(b)
    const dir=b.clone().sub(a).normalize()
    const ref=Math.abs(dir.y)>.95?X:UP
    const u=V().crossVectors(ref,dir).normalize(),v=V().crossVectors(dir,u)
    const batch=this.batch(id),color=rgb(col),start=batch.p.length/3
    const len=a.distanceTo(b),tile=this.mat[id].userData.tile||1
    for(let j=0;j<=sides;j++){
      const n=u.clone().multiplyScalar(Math.cos(j*TAU/sides)).addScaledVector(v,Math.sin(j*TAU/sides))
      const i=start+2*j
      this.vert(batch,a.clone().addScaledVector(n,r),n,color,j/sides*r*TAU/tile,0)
      this.vert(batch,b.clone().addScaledVector(n,r2),n,color,j/sides*r*TAU/tile,len/tile)
      if(j)batch.i.push(i-2,i,i+1,i-2,i+1,i-1)
      // The last ring sample closes the UV seam on the side. It
      // coincides with the fan centre, so both cap faces there have
      // zero area. Baked meshes still validate their old index counts.
      if(cap&&j>1&&(j<sides||!this.trimCapSeams))batch.i.push(start,i,i-2,start+1,i-1,i+1)
    }
  }
  disc(x,y,z,r,col,id='paint',sides=20){
    for(let i=0;i<sides;i++){
      const p=t=>[x+r*Math.cos(t),y,z-r*Math.sin(t)]
      this.face(id,col,[x,y,z],p(TAU*i/sides),p(TAU*(i+1)/sides))
    }
  }
}
