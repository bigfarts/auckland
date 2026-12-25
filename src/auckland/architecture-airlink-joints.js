// A host can project a car-park parapet, a roof edge or a window
// through the interior face of an adjoining gallery. Trim the host
// only inside the suspended corridor, between the floor and ceiling.
import {Box2,ShapeUtils,Vector2} from '../../vendor/three/three.core.js'
import {structureStamp} from './architecture-plan-stamp.js'
import {airlink,galleryLevel} from './architecture-airlink-plan.js'

const hosts=new Map([
  [3907178,[2290655040,-836948851]], // Elective Surgery Centre
  [4985243,[1295460922,-836948851]], // North Shore
  [-31651939,[770952640,-836948851]], // Tōtara Haumaru
  [3922249,[3638075642,-391682502,-391682974]] // Cross Street car park
])

function planes(b,site){
  const path=site.row[1],points=[]
  for(let i=0;i<path.length;i+=2)
    points.push(new Vector2(site.x-b.ox+path[i]*.1,site.z-b.oz+path[i+1]*.1))
  const edge=(a,c)=>[a.y-c.y,0,c.x-a.x,c.y*a.x-c.x*a.y]
  const floor=galleryLevel(site)-.021,ceiling=site.top-.171
  const bounds=points.reduce((box,p)=>box.expandByPoint(p),new Box2())
  const prisms=ShapeUtils.triangulateShape(points,[]).map(ids=>{
    const [a,c,d]=ids.map(k=>points[k])
    return [[0,1,0,-floor],[0,-1,0,ceiling],edge(a,c),edge(c,d),edge(d,a)]
  })
  return {floor,ceiling,min:bounds.min,max:bounds.max,prisms}
}

function split(polygon,volume){
  let remainder=polygon
  const outside=[]
  for(const [a,b,c,d] of volume){
    const values=remainder.map(p=>p[0]*a+p[1]*b+p[2]*c+d)
    if(values.every(v=>v<=1e-8))return
    if(values.every(v=>v>=-1e-8))continue
    const inner=[],outer=[]
    for(let i=0,j=values.length-1;i<values.length;j=i++){
      const A=values[j],B=values[i],u=remainder[j],v=remainder[i]
      if(A>0&&B<0||A<0&&B>0){
        const t=A/(A-B),q=u.map((x,k)=>x+(v[k]-x)*t)
        outer.push(q)
        inner.push(q)
      }
      if(B<=0)outer.push(v)
      if(B>=0)inner.push(v)
    }
    if(outer.length>=3)outside.push(outer)
    remainder=inner
  }
  return outside
}

function trim(g,start,{floor,ceiling,min,max,prisms}){
  const {p,n,c,u,i}=g
  const vertex=k=>{
    const j=3*k,t=2*k
    const v=[p[j],p[j+1],p[j+2],n[j],n[j+1],n[j+2],c[j],c[j+1],c[j+2],u[t],u[t+1]]
    v.id=k
    return v
  }
  const add=v=>{
    if(v.id!=null)return v.id
    v.id=p.length/3
    p.push(v[0],v[1],v[2])
    n.push(v[3],v[4],v[5])
    c.push(v[6],v[7],v[8])
    u.push(v[9],v[10])
    return v.id
  }
  const stop=i.length
  let cursor=start
  const append=[]
  for(let j=start;j<stop;j+=3){
    const a=i[j]*3,l=i[j+1]*3,r=i[j+2]*3
    if(Math.max(p[a+1],p[l+1],p[r+1])>floor&&Math.min(p[a+1],p[l+1],p[r+1])<ceiling&&
      Math.max(p[a],p[l],p[r])>min.x&&Math.min(p[a],p[l],p[r])<max.x&&
      Math.max(p[a+2],p[l+2],p[r+2])>min.y&&Math.min(p[a+2],p[l+2],p[r+2])<max.y){
      let original,faces
      prism:for(const volume of prisms){
        // Most triangles in a bent corridor's bounds miss the whole
        // cut. Reject them before interpolating any vertex attributes.
        for(let h=2;h<5;h++){
          const plane=volume[h],x=plane[0],z=plane[2],d=1e-8-plane[3]
          if(p[a]*x+p[a+2]*z<=d&&p[l]*x+p[l+2]*z<=d&&p[r]*x+p[r+2]*z<=d)continue prism
        }
        if(!original){
          original=[vertex(i[j]),vertex(i[j+1]),vertex(i[j+2])]
          faces=[original]
        }
        const keep=[]
        for(const poly of faces){
          const fragments=split(poly,volume)
          if(fragments)keep.push(...fragments)
          else keep.push(poly)
        }
        faces=keep
        if(!faces.length)break
      }
      if(faces&&(faces.length!==1||faces[0]!==original)){
        for(const poly of faces)for(let k=2;k<poly.length;k++)
          append.push(add(poly[0]),add(poly[k-1]),add(poly[k]))
        continue
      }
    }
    if(cursor!==j){
      i[cursor]=i[j]
      i[cursor+1]=i[j+1]
      i[cursor+2]=i[j+2]
    }
    cursor+=3
  }
  i.length=cursor
  for(const index of append)i.push(index)
}

// Snapshot the starting indices so earlier buildings in the same chunk
// cannot be changed. A revised host or missing link keeps its own faces.
export function galleryJoints(b,m){
  const row=hosts.get(m.id)
  if(!row||!b.batches||structureStamp(m.r)!==row[0])return
  const cuts=[]
  for(let i=1;i<row.length;i++){
    const r=m.s.b.find(r=>r[0]===row[i])
    const site=r&&airlink(r)
    if(site)cuts.push(planes(b,site))
  }
  if(!cuts.length)return
  const first=new Map()
  for(const batch of b.batches.values())first.set(batch,batch.i.length)
  return ()=>{
    for(const batch of b.batches.values()){
      const start=first.get(batch)||0
      if(start<batch.i.length)for(const cut of cuts)trim(batch,start,cut)
    }
  }
}
