import {surveyFacets} from './architecture-roof-survey-data.js'

import {structureStamp as surveyKey} from './architecture-plan-stamp.js'
import {fold,flashing} from './architecture-crimp.js'
export {surveyKey}

function edge(x,z,u,v,y0,y1){
  const dx=u-x,dz=v-z,w=Math.hypot(dx,dz)
  return {x,z,u,v,y0,y1,w,cx:(x+u)*.5,cz:(z+v)*.5,nx:-dz/w,nz:dx/w,yaw:Math.atan2(-dz,dx)}
}
function stepFace(list,p,q,a,b,otherA,otherB){
  if(Math.abs(a-otherA)+Math.abs(b-otherB)<.0001)return
  if((a-otherA)*(b-otherB)<0){
    const t=(a-otherA)/(a-otherA-b+otherB)
    const middle=[p[0]+t*(q[0]-p[0]),a+t*(b-a),p[2]+t*(q[2]-p[2])]
    stepFace(list,p,middle,a,middle[1],otherA,middle[1])
    stepFace(list,middle,q,middle[1],b,middle[1],otherB)
    return
  }
  if(a+b<otherA+otherB)return stepFace(list,q,p,otherB,otherA,b,a)
  const e=edge(p[0],p[2],q[0],q[2],a,b)
  if(e.w>.0001)list.push({...e,low0:otherA,low1:otherB})
}

const cache=new WeakMap()
export function surveyRoof(m){
  const r=m.r,data=surveyFacets[m.id??r[0]]
  if(!data||surveyKey(r)!==data[0])return
  if(cache.has(r))return cache.get(r)
  const {s}=m,[,vertices,indices,planes]=data
  // Plan coordinates use integer millimetres relative to the sheet.
  // Vertical coordinates are absolute centimetres in NZVD2016.
  let tx=1,tz=0,span=0
  for(let i=0,j=r[1].length-2;i<r[1].length;j=i,i+=2){
    const x=r[1][i]-r[1][j],z=r[1][i+1]-r[1][j+1],w=Math.hypot(x,z)
    if(w>span){tx=x/w;tz=z/w;span=w}
  }
  const roof=surfaceFacets(s,vertices,indices,tx,tz,planes)
  cache.set(r,roof)
  return roof
}

// The same packed vertices can describe a separate roof over a light
// well. Without extra recorded gradients, use the face normals directly.
export function surfaceFacets(s,vertices,indices,tx,tz,planes){
  let g=0
  const pts=[],keys=[],open=new Map(),steps=[],faces=[],seams=[]
  for(let i=0;i<vertices.length;i+=3){
    pts.push([s.x+vertices[i]*.001,vertices[i+2]*.01,s.z+vertices[i+1]*.001])
    keys.push(vertices[i]*4000000+vertices[i+1])
  }
  for(let i=0;i<indices.length;i+=3){
    const a=pts[indices[i]],b=pts[indices[i+1]],c=pts[indices[i+2]]
    const u=b[0]-a[0],v=b[2]-a[2],w=c[0]-a[0],d=c[2]-a[2]
    const det=u*d-v*w
    const dx=((b[1]-a[1])*d-(c[1]-a[1])*v)/det
    const dz=((c[1]-a[1])*u-(b[1]-a[1])*w)/det
    // Preserve the measured sheet direction on each plane, including
    // narrow triangles where rounding a single vertex changes the normal.
    if(planes?.[g+3]===i)g+=3
    const gx=planes?planes[g+1]*.0001:dx,gz=planes?planes[g+2]*.0001:dz
    const f={a,b,c,dx,dz,det,gx,gz}
    faces.push(f)
    for(let j=0;j<3;j++){
      const pi=indices[i+j],qi=indices[i+(j+1)%3]
      const p=pts[pi],q=pts[qi],k=keys[pi],l=keys[qi]
      const key=k<l?k+':'+l:l+':'+k
      const other=open.get(key)
      if(!other)open.set(key,{p,q,f})
      else{
        open.delete(key)
        if(p[1]!==other.q[1]||q[1]!==other.p[1])
          stepFace(steps,p,q,p[1],q[1],other.q[1],other.p[1])
        else if(Math.hypot(gx-other.f.gx,gz-other.f.gz)>.133)
          seams.push([p,q,f,other.f])
      }
    }
  }
  const outside=Array.from(open.values())
  function height(x,z){
    let result
    for(const {a,b,c,det} of faces){
      const cross=(p,q)=>(q[0]-p[0])*(z-p[2])-(q[2]-p[2])*(x-p[0])
      const u=cross(b,c)/det,v=cross(c,a)/det,w=1-u-v
      if(Math.min(u,v,w)>=-1e-6)result=Math.max(result??-Infinity,u*a[1]+v*b[1]+w*c[1])
    }
    if(result!=null)return result
    // A cut point projected back onto a wall may differ by up to .71 mm
    // from its integer coordinates. Only extrapolate on the outer edge.
    for(const {p,q} of outside){
      const u=q[0]-p[0],v=q[2]-p[2],a=x-p[0],b=z-p[2]
      const t=Math.min(1,Math.max(0,(u*a+v*b)/(u*u+v*v)))
      if((a-u*t)**2+(b-v*t)**2<.00000064)
        result=Math.max(result??-Infinity,p[1]+t*(q[1]-p[1]))
    }
    return result
  }
  function runs(e){
    const result=[]
    const side=p=>(p[0]-e.x)*e.nx+(p[2]-e.z)*e.nz
    const along=p=>(p[0]-e.x)*e.nz-(p[2]-e.z)*e.nx
    for(const {p,q} of outside){
      if(Math.max(Math.abs(side(p)),Math.abs(side(q)))>.00085)continue
      const l=along(p),r=along(q)
      let a=Math.max(0,Math.min(l,r)),b=Math.min(e.w,Math.max(l,r))
      if(b-a<.0001)continue
      if(a<.00001)a=0
      if(b>e.w-.00001)b=e.w
      const y=t=>p[1]+(q[1]-p[1])*(t-l)/(r-l)
      result.push({a,b,y0:y(a),y1:y(b)})
    }
    result.sort((l,r)=>l.a-r.a)
    return result.map(({a,b,y0,y1})=>({
      ...edge(e.x+a*e.nz,e.z-a*e.nx,e.x+b*e.nz,e.z-b*e.nx,y0,y1),a,b
    }))
  }
  return {height,runs,faces,steps,seams,origin:pts[0],tx,tz,points:pts}
}

// Only upper walls between two roof faces belong to this pass.
// Outer walls and the inside of courts use the ordinary facade builder.
export function drawSurveyRoof(b,roof,{colour=0x817f79,skin='roof',body=0xbcb5ae,material='plaster',step,finish}={}){
  const distant=b.level===3,mode=b.mode
  const finishOf=f=>finish?.(Math.hypot(f.gx,f.gz),f)
  const colourOf=(f,q)=>q?.roof??(typeof colour==='function'?colour(f):colour)
  if(distant)b.mode=19
  for(const f of roof.faces){
    const {a,b:p,c,gx:dx,gz:dz}=f,q=finishOf(f)
    const slope=Math.hypot(dx,dz)
    const layer=q?.cover==='tile'?'panTiles':q?.cover==='iron'||skin==='roof'?'archIron':skin
    const tile=layer==='panTiles',scale=tile?1:layer==='archDeck'?3.12:.615
    // The normal scan spans 61 crests over 4.65 m. Keep the longitudinal
    // scale unaltered for folded sheet, and only adjust lap for clay tiles.
    const pitch=q?.spacing
    const sx=pitch&&layer==='archIron'?4.65/(61*pitch):1
    const sy=pitch&&tile?.326/pitch:1
    const tx=q?.across!=null?Math.cos(q.across):slope>.024?dz/slope:roof.tx
    const tz=q?.across!=null?Math.sin(q.across):slope>.024?-dx/slope:roof.tz
    const stretch=Math.sqrt(1+slope*slope)
    const uv=q=>{
      const x=q[0]-roof.origin[0],z=q[2]-roof.origin[2]
      return [(x*tx+z*tz)*sx/scale,(z*tx-x*tz)*stretch*sy/scale]
    }
    b.face(layer,colourOf(f,q),a,p,c,null,distant?[tx,tz]:[...uv(a),...uv(p),...uv(c)])
  }
  if(distant)b.mode=18
  else for(const [p,q,f,g] of roof.seams){
    const finish=finishOf(f),tile=finish?.cover==='tile'||!finish?.cover&&skin==='panTiles'
    const trim=flashing(colourOf(f,finish),tile,1.049)
    const x=(q[0]+p[0])*.5,z=(q[2]+p[2])*.5,y=(q[1]+p[1])*.5
    const slope=(a,b)=>{
      const side=(q[0]-p[0])*(b-z)-(q[2]-p[2])*(a-x)
      const plane=side<0?f:g
      return y+plane.gx*(a-x)+plane.gz*(b-z)
    }
    fold(b,p,q,tile,trim,slope)
  }
  for(const e of roof.steps){
    if(step?.(e))continue
    const {x,z,u,v,low0:l,low1:r,y0:a,y1:c}=e
    const A=[x,l,z],B=[u,r,v],C=[u,c,v],D=[x,a,z]
    if(c-r<.0001)b.face(material,body,A,B,D)
    else b.face(material,body,A,B,C,a-l>.0001?D:null)
  }
  if(distant)b.mode=mode
  return roof
}
