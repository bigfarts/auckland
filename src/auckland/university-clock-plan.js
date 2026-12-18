// The measured Princes Street elevation is slightly oblique to NZTM.
// +u runs back through the tower. +v runs along the facade toward Alfred.
import {frame} from './architecture-frame.js'
const x=1743.1,z=-683.85,theta=.36765,c=Math.cos(theta),s=Math.sin(theta)
export const align=[x,z,theta],front=Math.PI*.5
export const centre=[11.42,-.445]
export const pale=0xe3ddce,cap=0xefeada,dress=0xdad2bf,cut=0xd5c9b5
export const reveal=0xbcb19c,deep=0x857e70,iron=0x40413e,lead=0x646259,arm=0x514843
export const roof=0x754736,roofedge=0x694033
export const point=(u,y,v)=>[x+c*u-s*v,y,z+s*u+c*v]
export const axis=(a,b)=>[(a-x)*c+(b-z)*s,(b-z)*c-(a-x)*s]

export function bay(b,u=0,v=0,angle=0,quiet=false){
  const [a,,h]=point(u,0,v),yaw=theta+angle
  const co=Math.cos(yaw),si=Math.sin(yaw)
  const xyz=(p,y,q)=>[a+co*p-si*q,y,h+si*p+co*q]
  const f=frame(b,[a,h,yaw],0)
  if(quiet)f.coarse=true
  function plane(col,l,r,y,t,d,crag=false,shade=.903){
    if(t-y<.001||r-l<.001)return
    if(f.far){
      f.face(col,[l,y,d],[r,y,d],[r,t,d],[l,t,d])
      return
    }
    const key=crag?200:0
    b.face('oldArtsStone',col,xyz(l,y,d),xyz(r,y,d),xyz(r,t,d),xyz(l,t,d),
      [key+l,y,key+r,y,key+r,t,key+l,t],[shade,shade,.987,.987])
  }
  // Beam with a dressed leading edge and a darker underside. For distant
  // masonry a two-triangle strip retains the course at sub-pixel widths.
  function string(l,r,y,t,d,col,back=0,ends=false){
    if(r-l<.003||t-y<.002)return
    const a=[l,y,d],c=[r,y,d],g=[r,t,d],h=[l,t,d]
    f.face(col,a,c,g,h)
    if(f.coarse||b.level>0&&d-back<.233&&t-y<.184)return
    f.face(cap,h,g,[r,t,back],[l,t,back])
    f.face(reveal,c,a,[l,y,back],[r,y,back])
    if(ends){
      f.face(col,[l,y,back],a,h,[l,t,back])
      f.face(col,c,[r,y,back],[r,t,back],g)
    }
  }
  function post(x,foot,height,w,d,col,back=0){
    const l=x-.5*w,r=x+.5*w
    const a=[l,foot,d],c=[r,foot,d],g=[r,height,d],h=[l,height,d]
    f.face(col,a,c,g,h)
    if(f.coarse||b.level>0&&d-back<.219&&w<.177)return
    f.face(col,[l,foot,back],a,h,[l,height,back])
    f.face(col,c,[r,foot,back],[r,height,back],g)
  }
  function tile(col,A,B,C,D){
    if(f.far){f.face(col,A,B,C,D,27);return}
    // Keep the rows of interlocking tiles parallel to the lower eave.
    const width=Math.hypot(B[0]-A[0],B[2]-A[2])
    const rise=Math.hypot(D[0]-A[0],D[1]-A[1],D[2]-A[2])
    b.face('panTiles',col,xyz(...A),xyz(...B),xyz(...C),xyz(...D),[0,0,width,0,width,rise,0,rise])
  }
  function insert(x,y,w,h,d,col,mode){
    const l=x-w*.5,r=x+w*.5,a=y-h*.5,t=y+h*.5
    f.face(col,[l,a,d],[r,a,d],[r,t,d],[l,t,d],mode)
  }
  function stone(col,points,d){
    const p=points.map(([x,y])=>[x,y,d])
    f.face(col,p[0],p[1],p[2],p[3])
  }
  function rod(points,width,d,col=pale,depth=width){
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],[u,v]=points[i]
      if(f.coarse||b.level>0||width<.053){
        const a=(y-v)*width*.5/Math.hypot(x-u,y-v)
        const c=(u-x)*width*.5/Math.hypot(x-u,y-v)
        if(!Number.isFinite(a))continue
        f.face(col,[x-a,y-c,d],[u-a,v-c,d],[u+a,v+c,d],[x+a,y+c,d])
      }else f.line([x,y,d],[u,v,d],width,col,depth)
    }
  }
  return {...f,b,u,v,xyz,yaw,plane,string,post,tile,insert,stone,rod,detail:!b.level&&!quiet}
}
