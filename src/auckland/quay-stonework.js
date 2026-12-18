// Repeated details of the sandstone dressings. Work in a local
// right-handed frame, with the outside of each facade on positive Z.
import {shade} from '../mesh.js'

export const stone=0xdca66c,cream=0xe3ddc6,trim=0xe7b97c,
  sill=0xb67e4a,soot=0x74452e,brick=0x984936,glass=0x484a49
export function panel(b,x,y,z,w,h,col,id='paint',bottom=.85){
  const l=x-w*.5,r=x+w*.5
  b.face(id,col,[l,y,z],[r,y,z],[r,y+h,z],[l,y+h,z],null,[bottom,bottom,1,1])
}
export function course(b,x,y,z,w,h,d,col){
  panel(b,x,y,z,w,h,col)
  if(b.level>1)return
  const l=x-w*.5,r=x+w*.5,t=y+h
  b.face('paint',col,[l,t,z],[r,t,z],[r,t,z-d],[l,t,z-d])
  b.face('paint',shade(col,.646),[l,y,z-d],[r,y,z-d],[r,y,z],[l,y,z])
  for(const p of [l,r])b.face('paint',col,[p,y,z],[p,y,z-d],[p,t,z-d],[p,t,z])
}

export function arch(b,x,y,z,w,r,thick,depth,col=stone,dentils=false){
  const count=b.level>1?8:b.level?14:24
  const point=(i,d,t=0)=>{
    const a=i*Math.PI/count
    return [x+(w+d)*Math.cos(a),y+(r+d)*Math.sin(a),z+t]
  }
  for(let i=0;i<count;i++){
    const a=point(i,0),c=point(i+1,0),d=point(i+1,thick),e=point(i,thick)
    const colour=i%2?col:shade(col,.953)
    b.face('paint',colour,a,e,d,c)
    if(b.level>1)continue
    b.face('paint',shade(col,.647),a,c,point(i+1,0,-depth),point(i,0,-depth))
    b.face('paint',col,e,point(i,thick,-depth),point(i+1,thick,-depth),d)
    if(dentils&&b.level===0){
      const [u,v]=point(i+.5,-.047)
      b.at(u,v,z-.064,0,()=>b.box(0,0,0,.126,.097,.147,trim),0,(i+.5)*Math.PI/count)
    }
  }
}
export function pane(b,x,y,z,w,h,col=glass){
  const a=x-w*.5,c=x+w*.5,t=y+h
  b.face('housePane',col,[a,y,z],[c,y,z],[c,t,z],[a,t,z],[0,0,1,0,1,1,0,1])
}
export function fanlight(b,x,y,z,w,h,bar=cream,fill=true){
  const count=b.level>1?8:14
  const pt=i=>[x+w*Math.cos(i*Math.PI/count),y+h*Math.sin(i*Math.PI/count),z]
  const uv=i=>[.5+.5*Math.cos(i*Math.PI/count),.5+.5*Math.sin(i*Math.PI/count)]
  if(fill)for(let i=0;i<count;i++){
    b.face('housePane',0x454b51,[x,y,z],pt(i),pt(i+1),null,[.5,.5,...uv(i),...uv(i+1)])
  }
  const n=Math.max(1,Math.round(w/.322))
  if(b.level>1)return
  for(let j=1-n;j<n;j++){
    const up=h*Math.sqrt(1-(j/n)**2)
    panel(b,x+j/n*w,y,z+.022,j?.043:.069,up,bar)
  }
  for(let j=0;j<h;j+=.412){
    const across=w*Math.sqrt(1-(j/h)**2)
    panel(b,x,y+j,z+.029,2*across,j?.043:.089,bar)
  }
}
export function sash(b,x,y,z,w,h,seed=0,fill=true){
  // Narrow upper sashes and the heavier meeting rail remain individually
  // visible in the pedestrian model. Use one pane of room parallax.
  if(fill){
    const k=Math.abs(Math.floor(x*407+y*86+seed*863))
    pane(b,x,y,z,w,h,0x343a41+0x010000*(k%19)+0x0100*((k>>2)%21)+((k>>5)%23))
  }
  if(b.level>1){
    panel(b,x,y,z+.051,.071,h,cream)
    panel(b,x,y+h*.584,z+.052,w,.063,cream)
    return
  }
  const face=z+.049
  for(const q of [-1,1]){
    panel(b,x+q*(w*.5-.024),y,face,.086,h,cream)
    panel(b,x,y+(q<0?0:h-.063),face,w,.068,cream)
  }
  panel(b,x,y+h*.584,face+.006,w,.079,cream)
  panel(b,x,y,face,.051,h,cream)
  if(!b.level){
    panel(b,x,y+h*.797,face,w,.031,cream)
    for(const q of [-1,1])panel(b,x+q*w*.251,y+h*.581,face,.028,h*.419,cream)
  }
}
export function pediment(b,x,y,z,w,h){
  b.face('paint',stone,[x-w,y,z],[x+w,y,z],[x,y+h,z])
  for(const s of [-1,1]){
    b.line(x,y+h,z+.051,x+s*(w+.062),y,z+.051,.143,.222,trim)
    if(!b.level)b.line(x,y+h-.181,z+.036,x+s*w*.741,y,z+.036,.051,.115,sill)
  }
  course(b,x,y-.161,z+.086,w*2+.171,.169,.26,trim)
}
export function column(b,x,z,y,t,r){
  const a=y+.421,h=t-.407
  if(b.level>1){
    b.pipe([x,y,z],[x,t,z],r,stone,'paint',r*.908,6,false)
    panel(b,x,t-.256,z+r*1.151,r*2.673,.266,trim)
    panel(b,x,y,z+r*1.114,r*2.421,.277,sill)
    return
  }
  const n=b.level?7:12
  b.pipe([x,a-.112,z],[x,h+.074,z],r,stone,'paint',.879*r,n,false)
  b.box(x,y+.106,z,2.486*r,.218,2.486*r,sill)
  b.pipe([x,a-.221,z],[x,a,z],r*1.192,trim,'paint',r*1.062,n)
  b.pipe([x,h,z],[x,h+.241,z],r*.932,stone,'paint',r*1.319,n)
  b.box(x,t-.091,z,2.749*r,.181,2.718*r,trim)
  if(b.level===0){
    for(const k of [a-.157,a-.048,h+.023,h+.181]){
      b.pipe([x,k,z],[x,k+.053,z],r*1.196,trim,'paint',r*1.196,n)
    }
    // Paired volutes, one small dark recess within each rolled end.
    for(const side of [-1,1]){
      const u=x+side*r*.841
      b.pipe([u,h+.106,z],[u,h+.106,z+r*1.224],.13,stone,'paint',.136,10)
      b.pipe([u,h+.106,z+r*1.222],[u,h+.106,z+r*1.251],.083,sill,'paint',.079,10)
      b.pipe([u,h+.106,z+r*1.249],[u,h+.106,z+r*1.268],.047,trim,'paint',.045,8)
    }
  }
}


// The cavity under a clay overlap follows the slope, including the
// triangular end hips. Project metric UVs from each actual eave.
export function hipTiles(b,f,site,col){
  if(f.far)return (a,c,d,e)=>f.face(col,a,c,d,e,27)
  const angle=site.angle??site.r
  const cs=Math.cos(angle),sn=Math.sin(angle)
  const at=([u,y,v])=>[site.x+cs*u-sn*v,site.y+y,site.z+sn*u+cs*v]
  return (a,c,d,e)=>{
    const dx=c[0]-a[0],dy=c[1]-a[1],dz=c[2]-a[2],w=Math.hypot(dx,dy,dz)
    const uv=([x,y,z])=>{
      x-=a[0];y-=a[1];z-=a[2]
      const t=(x*dx+y*dy+z*dz)/w
      return [t,Math.sqrt(Math.max(0,x*x+y*y+z*z-t*t))]
    }
    b.face('panTiles',col,at(a),at(c),at(d),e&&at(e),[0,0,w,0,...uv(d),...(e?uv(e):[])])
  }
}
