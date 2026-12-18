import {along,across,ux,uz,nx,nz,terrace} from './streetscape-albert-levels.js'

// Split only the triangles straddling the wall. Both copies of the
// terrain (road and raised footway) get independent seam vertices on the
// two grades. This keeps the old UVs, aerial colours and mask filtering
// continuous and avoids a diagonal green or asphalt face falling 4.6 m.
export function splitAlbert(packet,step){
  const {positions,metric,index,normals,raised}=packet
  const vertices=raised.length
  const offsets=new Float64Array(vertices)
  const u=new Float64Array(vertices)
  const additions={positions:[],metric:[],normals:[],uv:[],raised:[],colour:[]}
  const channels=['positions','metric','normals','uv','raised','colour']
  const compute=(v,d,upper)=>{
    const g=(terrace(v+.05,d,upper)-terrace(v-.05,d,upper))*10
    const f=upper?-.015:-.018
    const s=32767/Math.sqrt(1+g*g+f*f)
    return [-Math.round(s*(ux*g+nx*f)),Math.round(s),-Math.round(s*(uz*g+nz*f))]
  }
  for(let i=0;i<vertices;i++){
    const x=metric[i*2],z=metric[i*2+1]
    const v=u[i]=along(x,z),d=offsets[i]=across(x,z)
    if(Math.abs(d)>step*1.507||v< -2.26||v>104.3)continue
    // A central difference across a cliff gives the facing of the wall
    // to the flat road above it. Use the derivative of the same terrace.
    normals.set(compute(v,d,d<0),i*3)
  }
  const seams=new Map(),faces=[]
  function intersection(a,c,upper){
    const key=(Math.min(a,c)*65536+Math.max(a,c))*2+(upper?1:0)
    if(seams.has(key))return seams.get(key)
    const t=offsets[a]/(offsets[a]-offsets[c])
    const v=u[a]+t*(u[c]-u[a])
    const next=vertices+additions.raised.length
    seams.set(key,next)
    for(const id of channels){
      const out=additions[id],src=packet[id],dim=src.length/vertices
      if(id==='normals')out.push(...compute(v,0,upper))
      else for(let j=0;j<dim;j++){
        const h=src[a*dim+j]+t*(src[c*dim+j]-src[a*dim+j])
        out.push(id==='positions'&&j===1&&v>=-1.36&&v<=103.4?terrace(v,0,upper)+raised[a]*.132:h)
      }
    }
    return next
  }
  function clip(a,b,c,upper){
    const poly=[]
    const segment=(i,j)=>{
      const inside=(offsets[i]<0)===upper
      if(inside)poly.push(i)
      if(inside!==((offsets[j]<0)===upper))poly.push(intersection(i,j,upper))
    }
    segment(a,b);segment(b,c);segment(c,a)
    for(let i=2;i<poly.length;i++)faces.push(poly[0],poly[i-1],poly[i])
  }
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2]
    const left=offsets[a]<0
    if((offsets[b]<0)===left&&(offsets[c]<0)===left||
       Math.max(u[a],u[b],u[c])< -1.36||Math.min(u[a],u[b],u[c])>103.4){
      faces.push(a,b,c)
      continue
    }
    clip(a,b,c,true)
    clip(a,b,c,false)
  }
  if(!seams.size)return packet
  const Index=vertices+seams.size>65535?Uint32Array:Uint16Array
  const result={index:new Index(faces)}
  for(const id of channels){
    const src=packet[id],add=additions[id]
    const arr=new src.constructor(src.length+add.length)
    arr.set(src);arr.set(add,src.length)
    result[id]=arr
  }
  return result
}
