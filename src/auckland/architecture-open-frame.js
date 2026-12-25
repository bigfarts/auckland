// Unroofed nursery structures. A ridge, two open rafter planes and the
// surviving purlin grid replace the solid building in both representations.
import {frame} from './architecture-frame.js'
import {hash} from './world-math.js'

const faded=(rgb,f)=>Math.round((rgb>>16)*f)*65536+Math.round((rgb>>8&255)*f)*256+Math.round((rgb&255)*f)

// An uncapped glazing bar. The lower web is narrower than the top flange,
// with oxidised grey below the joint. Ends enter the ridge and gutter.
function bar(face,u,v,e,r,tone,heavy){
  const w=Math.sign(v)*(heavy?.042:.025),h=heavy?.058:.034
  const V=(t,k)=>[u+w*t,e+h*k,v],R=(t,k)=>[u+w*t,r+h*k,0]
  const a=V(-1,1),b=V(1,1),c=R(1,1),d=R(-1,1)
  const A=V(-.59,-1),B=V(.59,-1),C=R(.59,-1),D=R(-.59,-1)
  face(tone,a,b,c,d)
  face(faded(tone,.82),a,d,D,A)
  face(faded(tone,.82),b,B,C,c)
  face(faded(tone,.68),A,D,C,B)
}

export function openFrame(b,site){
  const {axis,count,pitch,half,bars,y,grade,slope,cap,spar,growth}=site.frame
  const {line,strip,face,far,coarse}=frame(b,axis,0)
  const [x,z,a]=axis,c=Math.cos(a),s=Math.sin(a)
  const plan=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
  const length=count*pitch,crest=u=>y+grade*u
  const at=(u,v,d=0)=>[u,crest(u)-slope*Math.abs(v)+d,v]
  const beam=(v,d,w,h,colour)=>line(at(0,v,d),at(length,v,d),w,colour,h)
  const rail=0x777a71,dark=0x4e564f
  const gradeAt=(u,v)=>far?site.row[2]*.1:b.ground(...plan(u,v))
  // Estimate the heavier upright bays at whole repetitions of the
  // measured glazing bar grid. Both ends carry a full pair of posts.
  const bays=Math.max(2,Math.round(length/4))
  const posts=Array.from({length:bays+1},(_,k)=>Math.round(k*count/bays))
  beam(0,-.09,.15,.29,dark)
  if(coarse)beam(0,-.004,.092,.48,cap)
  else for(let k=1;k<=bays;k++){
    const l=posts[k-1]*pitch,r=posts[k]*pitch
    const key=hash(l,r,site.row[0])
    line(at(l,0),at(r,0),.088,faded(cap,.79+.017*(key%13)),.48)
    if(k!==bays)line(at(r-.034,0),at(r+.034,0),.119,faded(cap,.59),.507)
    line(at(r,-.59,-.026),at(r,.59,-.026),.05,dark,.051)
  }
  for(const side of [-1,1]){
    const v=side*half
    beam(v,-.03,.136,.142,rail)
    for(let i=1;i<bars;i++)beam(v*i/bars,-.069,.068,.058,rail)
    for(let i=0;i<=count;i++){
      const u=i*pitch,P=at(u,v),R=at(u,0)
      const tone=faded(spar,.865+(hash(u,v,site.row[0])%19)*.009)
      const heavy=posts.includes(i)
      // Preserve all the openings in flight, including the spacing of
      // the narrow bars. A full rectangular section is only needed close.
      if(!coarse)bar(face,u,v,P[1],R[1],tone,heavy)
      else if(heavy)line(P,R,.107,tone,.076)
      else{
        strip(P,R,.065,tone,[0,1,side*slope])
        if(!far)strip(R,P,.061,rail,[0,-1,-side*slope])
      }
    }
    for(const [i,n] of posts.entries()){
      const u=n*pitch,p=gradeAt(u,v),e=crest(u)-slope*half
      line([u,p-.08,v],[u,e,v],.089,rail,.094)
      if(!coarse){
        // Corner knees stay against the eave, out of the centre aisle.
        line([u,e-.39,v],at(u,v-side*.64,-.074),.044,dark,.04)
        line([u,e-.20,v],[u,e-.065,v],.126,dark,.124)
        line([u,p-.04,v],[u,p+.129,v],.114,0x585249,.116)
        if(i===0||i===posts.length-1){
          const adjacent=posts[i?i-1:1]*pitch
          line(at(u,v,-.107),at(adjacent,v/bars,-.093),.036,rail,.036)
        }
      }
      if(far)continue
      b.hit(...plan(u,v),.102,.102,-a)
      if(!i)continue
      // At a low eave the sloping bars reach head height before the
      // posts. Limit this collision to the affected part of each bay.
      const l=posts[i-1]*pitch,m=(l+u)/2
      const h=Math.max(...[l,m,u].map(t=>gradeAt(t,v)+1.83-crest(t)+slope*half+.105))
      if(h>0){
        const width=h/slope
        b.hit(...plan(m,v-side*width/2),u-l,width,-a)
      }
    }
  }
  if(!far)for(const [u,v,rx,rz,h] of growth){
    // Decimetre clusters, not individual stems. Use the same irregular
    // scrub, wind, LOD and contact shading as other connected thickets.
    const [X,Z]=plan(u*.1,v*.1),key=hash(X,Z,site.row[0])
    const turn=(key&1)*Math.PI+(rx===rz?(key%31)*.1:0)
    b.crowns.push({x:X-b.ox,z:Z-b.oz,y:b.ground(X,Z),h:h*.1,rx:rx*.1,rz:rz*.1,
      key,form:'scrub',yaw:turn-a,bank:true,dx:0,dz:0,light:6+(key%11)*.33})
  }
  return true
}
