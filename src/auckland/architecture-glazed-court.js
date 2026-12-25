// The full street geometry and the packed silhouette use the same
// surveyed two rings and source elevations. No image assets at runtime.
import {roomCoordinates} from './architecture-rooms.js'
import {facade} from './architecture-survey-wall.js'
import {courtyard} from './architecture-shop-parts.js'
import {customers} from './architecture-arcades.js'

const frame=0xeaece8,plaster=0xdadcd9,aluminium=0x5d6669,navy=0x24315c
const orange=0xc46037
const blend=(a,b,t)=>a+(b-a)*t

// Privacy film retains a broad diffuse reflection even when the whole
// window is shaded. Encode the physical dimensions of each covered light.
// The existing obscure-glass tag also suppresses duplicate room lamps.
function film(f,l,r,a,d,z,n,col){
  const {b,pos}=f
  const start=b.batches.get('housePane')?.u.length||0
  for(let k=0;k<n;k++){
    const x=blend(l,r,k/n),u=blend(l,r,(k+1)/n)
    b.face('housePane',col,pos(x,a,z),pos(u,a,z),pos(u,d,z),pos(x,d,z),[0,0,1,0,1,1,0,1])
  }
  roomCoordinates(b,start,{id:f.p.salt,modern:true},{x:l,y:a,obscure:true})
}

function glass(f,face,base){
  const {e}=f
  const {lights=[],top,liner,returns=[]}=face
  const bays=returns.length?lights.concat(returns.map(([l,r,n])=>
    [l,r,n,'infill',top-2.06])).sort((a,b)=>a[0]-b[0]):lights
  let start=0
  for(const [l,r,count,kind,sill,depth=.085] of bays){
    const door=kind==='door'||kind==='pair'
    f.fill(start,l,base,top,0,liner)
    if(kind==='infill'){
      f.window(l,r,base,top,{sill,depth,insert:(l,r,a,d,z)=>{
        if(f.b.level<2){
          film(f,l,r,a,d,z,count,0xb2bfc0)
          for(let j=0;j<=count;j++){
            const x=blend(l,r,j/count)
            f.band(x-.032,x+.032,a,d,.015,z,frame,false,f.close)
          }
          f.band(l,r,a,a+.094,.024,z,frame,false,f.close)
        }else f.fill(l,r,a,d,z,0x6e7d81,'paint')
      }})
    }else{
      f.window(l,r,base,top,{sill,lights:count,depth,door,room:true,meeting:door?.905:.966})
    }
    start=r
    if(f.b.level>1||kind==='infill')continue
    // Frosted film, suspended glass and the two contrasting rails are
    // separate from the recessed glass. Keep the aluminium stiles clear.
    const band=(a,d,col)=>f.fill(l+.019,r-.019,a,d,-depth+.021,col,'paint')
    const frost=(a,d,col)=>film(f,l+.009,r-.009,a,d,-depth+.021,count,col)
    if(kind==='pair'){
      band(sill+(top-sill)*.905,top-.052,orange)
      band(sill+.91,sill+1.022,frame)
    }else if(kind==='blue'){
      band(sill+.073,top-.036,navy)
    }else if(kind==='panel'){
      band(top-.369,top-.057,orange)
      band(sill+.072,sill+.273,navy)
      const n=(r-l)/count
      f.fill(r-n+.016,r-.016,sill+.074,top-.062,-depth+.017,navy,'paint')
    }else if(kind==='film'){
      frost(sill+.479,top-.343,0xd0d5d1)
      band(top-.334,top-.306,navy)
      band(sill+.271,sill+.478,navy)
    }else if(kind==='milk'){
      frost(sill+.058,sill+.786,0x91a6ac)
      frost(sill+.786,top-.073,0xd5d9d4)
    }else if(!door)frost(sill+.227,top-.273,0xb5c1bf)
  }
  f.fill(start,e.w,base,top,0,liner)
}

function signs(b,e,g,face,names){
  const y=(g.head+g.cap)*.5
  if(face.blade&&names.has(face.blade[1])){
    const [u,title]=face.blade
    b.at(u-e.w*.5,face.top-.078,.613,Math.PI*.5,()=>{
      b.box(0,0,0,1.226,.274,.148,navy)
      for(const yaw of [0,Math.PI])b.at(0,0,0,yaw,()=>b.label(title,0,0,.084,1.092,.14,frame,navy,'shop'))
    })
  }
  for(const [l,r,name,bg,ink=0xffffff] of face.signs||[]){
    const x=(l+r-e.w)*.5
    b.box(x,y,.092,r-l,.693,.19,frame)
    b.box(x,y,.174,r-l-.059,.625,.075,bg)
    if(names.has(name))b.label(name,x,y,.224,r-l-.197,.454,ink,bg,'shop')
  }
}

// A ribbon over a clipped corner need not have parallel edges or equal
// lengths at the gutter and the parapet. A peaked return has two halves
// sharing a ridge that runs from the glazing to the outer gable.
function cover(b,walk,i,names){
  const {gallery:g,lines,rim}=walk,face=g.faces[i],e=lines[i]
  const j=(i+1)%rim.length,far=b.level===3,near=b.level<2
  const {ridge,bars}=face
  const point=(t,h,outer)=>outer?
    [blend(rim[i][0],rim[j][0],t),h,blend(rim[i][1],rim[j][1],t)]:
    [blend(e.x,e.u,t),h,blend(e.z,e.v,t)]
  const lip=t=>blend(g.lip[i],g.lip[j],t)
  const edge=(t,outer)=>{
    const y=outer?lip(t):g.head
    return point(t,ridge?blend(ridge,y,Math.abs(2*t-1)):y,outer)
  }
  const A=point(0,lip(0)-.366,true),B=point(1,lip(1)-.366,true)
  const D=edge(0,true),C=edge(1,true)
  b.face('paint',frame,A,B,C,D)
  if(!far){
    const a=point(0,A[1],false),d=point(1,B[1],false)
    b.face('paint',plaster,A,a,d,B)
    if(i===g.first)b.face('paint',frame,A,D,edge(0,false),a)
    if(!j)b.face('paint',frame,B,d,edge(1,false),C)
  }
  if(ridge){
    const [name,bg]=face.gable
    b.face('paint',bg,D,C,edge(.5,true))
    // The raised sloping return meets the original roof behind it.
    b.face('paint',plaster,edge(1,false),edge(0,false),edge(.5,false))
    if(near&&names.has(name)){
      const x=C[0]-D[0],z=C[2]-D[2]
      b.at((D[0]+C[0])*.5,lip(.5)+.814,(D[2]+C[2])*.5,Math.atan2(-z,x),()=>{
        b.label(name,0,0,.039,Math.hypot(x,z)*.443,.428,frame,bg,'shop')
      })
    }
  }
  for(const a of ridge?[0,.5]:[0]){
    const d=ridge?a+.5:1
    const l=edge(a,true),r=edge(d,true),u=edge(d,false),v=edge(a,false)
    b.face('growPane',0x66737c,l,r,u,v,[bars*a,0,bars*d,0,bars*d,2,bars*a,2])
    if(near){
      const middle=(p,q)=>p.map((c,k)=>(c+q[k])*.5)
      b.line(...middle(l,v),...middle(r,u),.042,.042,aluminium,'metal')
      if(!b.level)for(let k=Math.round(bars*a);k<bars*d;k++){
        b.line(...edge(k/bars,true),...edge(k/bars,false),.041,.049,aluminium,'metal')
      }
      if(ridge)b.line(...l,...r,.095,.091,aluminium,'metal')
    }
  }
}

export function glazedCourt(b,m,walk,height){
  const {gallery:g,lines}=walk,far=b.level===3
  const names=b.level<2?new Set(customers(b,m).map(q=>q.name)):null
  names?.add(m.r[9])
  const p={base:m.r[2]*.1,body:plaster,frame,trim:frame,material:'plaster',salt:m.id}
  for(const [i,e] of lines.entries()){
    const f=facade(b,e,p),face=g.faces[i],w=e.w
    const base=far?p.base-6.86:Math.min(p.base,b.ground(e.x,e.z),
      b.ground(e.u,e.v),b.ground(e.cx,e.cz))-.68
    if(!face){
      const bends=height.bends?.(e)??[0,1]
      const y=t=>height(blend(e.x,e.u,t),blend(e.z,e.v,t))
      for(let k=1;k<bends.length;k++){
        const a=bends[k-1],d=bends[k]
        f.poly([[a*w,base],[d*w,base],[d*w,y(d)],[a*w,y(a)]])
        if(!far)b.line(...f.pos(a*w,y(a)),...f.pos(d*w,y(d)),.115,.173,frame)
      }
    }else{
      if(far){
        f.fill(0,w,base,g.head,0,face.lights||face.returns?0x788587:plaster)
        f.fill(0,w,g.head,g.cap)
      }else{
        if(face.lights||face.returns)glass(f,face,base)
        f.fill(0,w,face.top??base,g.cap)
        if(b.level<2){
          f.band(0,w,g.cap-.087,g.cap+.014,.055,-.16,frame)
          b.at(e.cx,0,e.cz,e.yaw,()=>signs(b,e,g,face,names))
        }
      }
      // The interior face of the parapet is visible from above. Continue
      // down behind the lowest point of every slope meeting this wall.
      b.face('paint',plaster,f.pos(w,height.wall,-.063),f.pos(0,height.wall,-.063),
        f.pos(0,g.cap,-.063),f.pos(w,g.cap,-.063))
      if(b.level>=2)b.face('paint',frame,f.pos(0,g.cap,.025),f.pos(w,g.cap,.025),
        f.pos(w,g.cap,-.116),f.pos(0,g.cap,-.116))
      cover(b,walk,i,names)
    }
    if(!b.level)b.at(e.cx,0,e.cz,e.yaw,()=>courtyard(b,e))
  }
}
