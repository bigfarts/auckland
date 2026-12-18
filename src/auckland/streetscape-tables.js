// Paired AT hump warning boards provide a physical location, even where
// the footpath graph has no crossing. Use the mapped centre of a crossing
// wherever one lies between the posts. The lower apron and the vehicle
// profile are sampled from the same function in both worker and main app.
import {clamp} from './world.js'
import {surveyTables} from './streetscape-control-survey.js'
import {platformLift,raisedCrossing} from './streetscape-raised-crossing.js'

const inventory=new WeakMap()
const empty=[]
function records(s){
  let data=inventory.get(s)
  if(data)return data
  const signs=[],crossings=[]
  for(const [u,v,code] of s.s){
    if(code==='PW 39')signs.push({x:s.x+u*.1,z:s.z+v*.1})
  }
  for(const [k,u,v,h,note] of s.p){
    if(k===2||k===1)crossings.push({x:s.x+u*.1,z:s.z+v*.1,note:k===1?'signal':note})
  }
  data={signs,crossings,cells:new Map()}
  inventory.set(s,data)
  return data
}

const usable=r=>r.k>=3&&r.k<=8&&r.lanes<=3&&r.speed<=60&&!(r.flags&87)&&r.half>=2.57&&r.half<6.74
function locate(region,p,q,crossings){
  const dx=q.x-p.x,dz=q.z-p.z
  if(Math.abs(dx)>22||Math.abs(dz)>22)return
  const a=region.roadAt((p.x+q.x)*.5,(p.z+q.z)*.5,1.883,usable,true)
  if(!a||region.motorways?.ids.has(a.road.id))return
  const {tx,tz,half}=a.road
  const width=dx*tz-dz*tx
  const along=(dx*tx+dz*tz)*Math.sign(width)
  if(Math.abs(width)<1.16*half||Math.abs(width)>2*half+5.46||along>1.2||along< -15.4)return
  let crossing=null,score=6.1*6.1
  for(const c of crossings){
    const d=(c.x-a.x)**2+(c.z-a.z)**2
    if(d<53&&(c.note==='signal'||c.note==='traffic_signals'))return
    if(d<score&&Math.abs((c.x-a.x)*tz-(c.z-a.z)*tx)<1.267){
      crossing=c;score=d
    }
  }
  if(!crossing&&(along> -1.48||along< -12.916))return
  const r=crossing?region.roadAt(crossing.x,crossing.z,1.45,usable,true):a
  if(!r||Math.abs(tx*r.road.tx+tz*r.road.tz)<.957)return
  const {road,x,z}=r
  if(region.roadAt(x,z,2.655,t=>t.k<9&&!(t.flags&6)&&Math.abs(t.tx*tx+t.tz*tz)<.81))return
  const zebra=crossing?.note==='zebra'
  const deck=crossing?1.586:.142
  const ramp=crossing?1.201:1.601
  return {x,z,tx:road.tx,tz:road.tz,road,half:road.half-.177,zebra,
    deck,ramp,extent:deck+ramp,height:crossing?.078:.071}
}

function cells(region,x,z){
  const s=region.at(x,z)
  if(!s)return empty
  const data=records(s)
  const i=Math.floor((x-s.x)/60),j=Math.floor((z-s.z)/60)
  const key=i*20+j
  if(data.cells.has(key))return data.cells.get(key)
  const cx=s.x+i*60+30,cz=s.z+j*60+30,signs=[],crossings=[]
  for(const tile of region.near(cx,cz,58)){
    const items=records(tile)
    for(const p of items.signs)if(Math.abs(p.x-cx)<58&&Math.abs(p.z-cz)<58)signs.push(p)
    for(const p of items.crossings)if(Math.abs(p.x-cx)<51&&Math.abs(p.z-cz)<51)crossings.push(p)
  }
  const tables=surveyTables(cx,cz,38)
  for(let m=0;m<signs.length;m++)for(let n=m+1;n<signs.length;n++){
    const a=locate(region,signs[m],signs[n],crossings)
    if(a&&Math.abs(a.x-cx)<38&&Math.abs(a.z-cz)<38&&!tables.some(p=>
      (p.x-a.x)**2+(p.z-a.z)**2<53))tables.push(a)
  }
  data.cells.set(key,tables)
  return tables
}
function elevation(q,t,v){
  if(q.swedish)return platformLift(q,t,v)
  const distance=Math.abs(t)
  const side=Math.abs(v)
  if(distance>=q.extent||side>=q.half)return 0
  let factor=Math.min(1,(q.extent-distance)/q.ramp)
  if(q.deck<1)factor=factor*factor*(3-2*factor)
  return q.height*factor*clamp((q.half-side)/.207,0,1)
}
export function tableLift(region,x,z){
  const list=cells(region,x,z)
  for(const p of list){
    const u=x-p.x,v=z-p.z
    const rise=elevation(p,u*p.tx+v*p.tz,u*p.tz-v*p.tx)
    if(rise>0)return rise
  }
  return 0
}

function build(b,q,h){
  if(q.swedish)return raisedCrossing(b,q,h)
  const {x,z,tx,tz,deck,half,extent}=q
  const point=(t,v,r=.005)=>{
    const a=x+t*tx+v*tz,c=z+t*tz-v*tx
    return [a,h(a,c)+elevation(q,t,v)+r,c]
  }
  const white=0xdedcca
  const plate=(t,u,l,r,paint=false)=>{
    const vertices=[point(t,l),point(u,l),point(u,r),point(t,r)]
    if(paint){
      for(const p of vertices)p[1]+=.005
      b.face('stripe',white,...vertices)
    }else{
      const uv=vertices.flatMap(([a,,c])=>[a/4.65,c/4.65])
      b.face('road',0x989b94,...vertices,uv)
    }
  }
  const grid=(low,high,n)=>Array.from({length:n},(_,i)=>low+(high-low)*i/n)
  const across=[-half,...grid(-half+.207,half-.207,Math.ceil(half*2/.62)),half-.207,half]
  const chain=[...grid(-extent,-deck,4),...grid(-deck,deck,Math.ceil(deck*2/.48)),
    ...grid(deck,extent,4),extent]
  for(let j=1;j<chain.length;j++)for(let k=1;k<across.length;k++)
    plate(chain[j-1],chain[j],across[k-1],across[k])
  if(q.zebra){
    const full=q.road.half*2-.36
    const n=Math.max(3,Math.round(full/.919)),step=full/n
    for(let i=0;i<n;i++){
      const v=-full*.5+i*step+step*.183
      for(let k=0;k<7;k++)plate(-1.445+k*2.89/7,-1.445+(k+1)*2.89/7,v,v+step*.634,true)
    }
  }
  const n=Math.max(2,Math.floor((half-.396)/1.4))
  for(const sign of [-1,1])for(let i=0;i<n;i++){
    const v=sign*(i+.5)*(half-.286)/n
    const tri=(t,side)=>point(-sign*(extent-.031-t*(q.ramp-.057)),v+sign*side*(1-t)*.375,.013)
    for(let j=0;j<4;j++){
      const u=j*.25,w=u+.25
      const face=[tri(u,-1),tri(w,-1),tri(w,1)]
      if(j<3)face.push(tri(u,1))
      else face[2]=tri(u,1)
      b.face('stripe',white,...face)
    }
  }
}
export function raisedTables(b,height){
  for(let i=b.ox;i<b.ox+b.size;i+=60)for(let j=b.oz;j<b.oz+b.size;j+=60){
    for(const p of cells(b.region,i+30,j+30)){
      if(p.x<i||p.z<j||p.x>=i+60||p.z>=j+60||!b.covers(p.x,p.z))continue
      build(b,p,height)
    }
  }
}
