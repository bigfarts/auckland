import * as T from '../../vendor/three/three.module.js'
import {frame} from './architecture-frame.js'
import {origin,airportPoint,localAirport} from './airport-plan.js'
import {groundAt} from './streetscape-height.js'

export const silver=0xbec3c2,white=0xe1e3df,steel=0x6a767b,zinc=0x9da8ab,
  navy=0x19335a,ink=0x1e2527,blue=0x186fb6,gold=0xf3c326,ochre=0x926c44

export function airportFrame(b){
  const f=frame(b,origin,0)
  const top=(u,y,v)=>{
    const [x,z]=airportPoint(u,v)
    return [x,y,z]
  }
  const quad=(colour,points,mode)=>f.face(colour,...points,mode)
  const cap=(l,r,a,d,h,colour,mode=27)=>f.face(colour,[l,h,d],[r,h,d],[r,h,a],[l,h,a],mode)
  const glass=(a,p,y,h,colour=0xa1abad,form=0,rows=1,pitch=1.725)=>{
    const w=Math.hypot(p[0]-a[0],p[1]-a[1])
    if(w<.002)return
    f.glass(colour,form,Math.max(1,Math.round(w/pitch)),rows,[a[0],y,a[1]],
      [p[0],y,p[1]],[p[0],h,p[1]],[a[0],h,a[1]])
  }
  const wall=(a,p,y,h,col,mode=18)=>f.face(col,[a[0],y,a[1]],[p[0],y,p[1]],
    [p[0],h,p[1]],[a[0],h,a[1]],mode)
  const ring=(q,y,h,col,roof=white,form=-1,rows=1,pitch)=>{
    const points=q.map(([x,z])=>new T.Vector2(x,z))
    if(T.ShapeUtils.area(points)>0)points.reverse()
    for(let i=0;i<points.length;i++){
      const a=points[i].toArray(),c=points[(i+1)%points.length].toArray()
      if(form<0)wall(a,c,y,h,col)
      else glass(a,c,y,h,col,form,rows,pitch)
    }
    if(roof==null)return
    const tris=T.ShapeUtils.triangulateShape(points,[])
    const at=i=>[points[i].x,h,points[i].y]
    for(const [a,p,c] of tris){
      const tri=[at(a),at(c),at(p)]
      const uv=tri.flatMap(([x,,z])=>[x/.615,z/.615])
      if(f.far){
        const old=b.mode
        b.mode=19
        b.face('roof',roof,...tri.map(q=>top(...q)),null,uv)
        b.mode=old
      }else b.face('roof',roof,...tri.map(q=>top(...q)),null,uv)
    }
  }
  const corners=m=>{
    const {s,r}=m,out=[]
    for(let i=0;i<r[1].length;i+=2)out.push(localAirport(s.x+r[1][i]*.1,s.z+r[1][i+1]*.1))
    return out
  }
  const floor=(u,v,offset=.13)=>f.far?5.56:groundAt(b,...airportPoint(u,v))+offset
  const place=(u,y,v,angle,draw)=>b.at(...top(u,y,v),-origin[2]-angle,draw)
  const post=(u,v,y,h,w,col=steel)=>{
    if(h<=y)return
    f.box(u,y,v,w,h-y,w,col)
  }
  return {...f,b,top,quad,pane:f.glass,glass,wall,cap,ring,corners,place,floor,post}
}

export function bayFace(f,bay){
  const {pt}=bay
  const quad=(l,r,y,h,d)=>[pt(r,y,d),pt(l,y,d),pt(l,h,d),pt(r,h,d)]
  const panel=(l,r,y,h,d,col,mode=18)=>f.face(col,...quad(l,r,y,h,d),mode)
  const band=(l,r,d,m,h,col,mode=18)=>f.face(col,pt(l,h,m),pt(r,h,m),pt(r,h,d),pt(l,h,d),mode)
  const glass=(l,r,y,h,d,col=0xaab8bc,form=0,n=0,k=1)=>{
    const [a,p,c,w]=quad(l,r,y,h,d)
    // The sky and curb use the same physically aligned glazing frame.
    f.pane(col,form,n||Math.max(1,Math.round((r-l)/1.591)),k,a,p,c,w)
  }
  const cross=(t,y,h,d,m,col)=>f.face(col,pt(t,y,d),pt(t,y,m),pt(t,h,m),pt(t,h,d))
  const sign=(t,y,d,w,h,label,fg=white,bg=navy,light=true)=>{
    panel(t-w*.5,t+w*.5,y-h*.5,y+h*.5,d,bg)
    if(f.far||f.b.level>1)return
    const [u,v]=bay.at(t,d-.017)
    f.place(u,y,v,Math.atan2(bay.dz,bay.dx)+Math.PI,()=>{
      f.b.label(label,0,0,0,w*.94,Math.min(h*.839,w*1.632/Math.max(2,label.length)),fg,bg,light?'shopfront':'shop')
    })
  }
  return {...bay,quad,panel,band,glass,cross,sign}
}
