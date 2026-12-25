// A full steel casement behind a rendered masonry opening. The glass
// uses one office room across the spring line. Cut the curved soffit
// into the wall instead of laying a flat arch over a rectangular window.
import {field} from './architecture-public-foyer.js'

const iron=0x262725,graphite=0x363836
export function steelSash(b,x,w,base,head,rise,lower,upper,tone,index){
  const round=rise>w*.31
  const n=round?[14,8,6][b.level]:[6,4,2][b.level]
  const l=x-w/2,r=x+w/2,spring=head-rise
  const radius=(w*w*.25+rise*rise)/(2*rise)
  const angle=Math.asin(.5*w/radius)
  const point=(t,d=0,z=0)=>[x+(radius+d)*Math.sin(t),head-radius+(radius+d)*Math.cos(t),z]
  const reveal=[.742,.699,.56,.728]
  const depth=b.level===2?-.026:-.168
  const jamb=depth+.027
  const glass=depth+.0001
  const u=1024+index%32+.024,v=index*128+.277
  // Continue the plaster across spandrels. Resetting UV and ambient
  // occlusion at the top of every arch leaves a visible horizontal seam.
  const span=(p,q,top)=>b.face('plaster',tone,p,q,[q[0],top,0],[p[0],top,0],
    [p[0]/2,p[1]/2,q[0]/2,q[1]/2,q[0]/2,top/2,p[0]/2,top/2])
  span([l,lower,0],[r,lower,0],base)
  if(b.level!==2){
    b.face('plaster',tone,[l,base,0],[l,base,depth],[l,spring,depth],[l,spring,0],null,reveal)
    b.face('plaster',tone,[r,base,depth],[r,base,0],[r,spring,0],[r,spring,depth],null,reveal)
    b.face('plaster',tone,[l,base,0],[r,base,0],[r,base,depth],[l,base,depth])
  }
  // An uninterrupted crop of an office pane. Its physical mullions
  // set the width of the opening, independent of the room proportions.
  b.face('urbanGlass',0x676762,[l,base,glass],[r,base,glass],[r,head,glass],[l,head,glass],
    [u,v,u+.952,v,u+.952,v+.518,u,v+.518],[.781,.781,.926,.926])
  for(let j=0;j<n;j++){
    const a=angle*(2*j/n-1),h=angle*(2*(j+1)/n-1)
    const p=point(a),q=point(h)
    span(p,q,upper)
    if(b.level===2)continue
    b.face('plaster',tone,p,point(a,0,depth),point(h,0,depth),q,null,reveal)
    b.face('paint',iron,point(a,-.041,jamb),point(h,-.041,jamb),point(h,0,jamb),point(a,0,jamb))
    if(round){
      b.face('plaster',tone,point(a,0,.041),point(h,0,.041),point(h,.067,.041),point(a,.067,.041))
      if(!b.level){
        b.face('paint',tone,point(a,0,0),point(h,0,0),point(h,0,.041),point(a,0,.041),null,reveal)
        b.face('paint',tone,point(a,.067,.041),point(h,.067,.041),point(h,.067,0),point(a,.067,0))
      }
    }
  }
  const transom=round?spring:head-.908
  const band=(y,d)=>field(b,l,r,y-d,y+d,jamb+.005,iron)
  band(transom,.024)
  if(!b.level){
    field(b,l,r,base,base+.046,jamb,iron)
    field(b,l,l+.038,base,spring,jamb,iron)
    field(b,r-.038,r,base,spring,jamb,iron)
    const h=transom+(round?.454:.414)
    const p=Math.sqrt(radius**2-(h-head+radius)**2)
    field(b,x-p,x+p,h-.013,h+.013,jamb,iron)
  }
  const divisions=b.level===2?3:6
  for(let i=1;i<divisions;i++){
    const a=l+w*i/divisions,t=head-radius+Math.sqrt(radius*radius-(a-x)**2)
    const s=i%2===0||divisions===3
    field(b,a-(s?.016:.011),a+(s?.016:.011),s?base:transom,t-.008,jamb+.003,graphite)
  }
}
