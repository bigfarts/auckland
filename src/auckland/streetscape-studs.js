import {tracedReflectors} from './streetscape-traces.js'
import {centreSurvey,openReflector} from './streetscape-centre-gaps.js'
// Low-profile two-way raised pavement markers. Positions follow NZTA
// TCD Manual 5 figs 2-11, 2-28, 2-29, and table 6-16. KartaView 359426853
// and 359426857 show the pairs inside Dominion Road's painted median.
import {edenRoad,edenMedians,edenMedian,medianSpacing} from './streetscape-eden.js'
import {lanesAcross} from './streetscape-markings.js'
import {closest} from './streetscape-survey.js'

function marker(b,height,x,z,tx,tz,blue,face){
  const point=(t,v,y)=>{
    const u=x+t*tx+v*tz,w=z+t*tz-v*tx
    return [u,height(u,w)+y,w]
  }
  const rim=(l,d,h)=>[point(-l,-d,h),point(l,-d,h),point(l,d,h),point(-l,d,h)]
  const shade=blue?0x19428f:0xaaa69a,top=blue?0x1165d8:0xdad7c9
  const base=rim(.047,.055,.003),cap=rim(.024,.049,.023)
  b.face('metal',0x393834,...rim(.058,.064,.002))
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    b.face('metal',shade,base[i],base[j],cap[j],cap[i])
  }
  b.face('stripe',top,...cap)
  for(const s of [-1,1]){
    if(face&&s!==face)continue
    b.face('stripe',blue?0x3996fa:0xf7f9ee,point(s*.046,-s*.037,.006),point(s*.046,s*.037,.006),
      point(s*.029,s*.037,.021),point(s*.029,-s*.037,.021))
  }
}

// Place the edge pairs just inside the bounding lines. The separation
// from each 2:1 diagonal must also allow for the width of its paint.
function hatches(start,end,gap,width,half,put){
  const skip=gap<10?3:gap<20?2:1
  const spacing=gap*skip
  const edge=half-.187,offset=width*.5+.292
  const origin=start+gap*(skip===3?1.5:.5)
  for(let u=origin;u<end;u+=spacing){
    put(u-offset,0)
    for(const s of [-1,1])put(u+2*edge*s-offset,edge*s)
    if(spacing>=20)for(const s of [-1,1])put(u+spacing*.5+2*edge*s-offset,edge*s)
  }
}

export function reflectors(b,h,paint,mask,res){
  const ppm=res/(b.size+4)
  const done=[]
  function put(x,z,tx,tz,blue=false,face=0){
    if(!b.covers(x,z))return
    const u=Math.floor((x-b.ox+2)*ppm),v=Math.floor((z-b.oz+2)*ppm)
    const i=(v*res+u)*4
    // A blue marker straddles the base edge of the yellow hydrant
    // triangle, so antialiased yellow at this sample is expected.
    const hydrant=blue&&Math.abs(mask[i+1]-mask[i+2])<22
    if(mask[i]<155||!hydrant&&(mask[i+1]>68||mask[i+2]>54))return
    if(closest(done,x,z,.485)||closest(paint.places||[],x,z,3.41))return
    marker(b,h,x,z,tx,tz,blue,face)
    done.push({x,z})
  }
  for(const {x,z,tx,tz,median,stud=.169} of paint.markers||[]){
    const d=median+stud
    put(x+tz*d,z-tx*d,tx,tz,true)
  }
  // Consecutive segments share the same validated polyline.
  let checked,plan
  const projected=new Set()
  return function along(item,p,q){
    const {k,id,w,lanes,flags,speed,name}=item
    if(k>5||k<3||lanes<2||flags&80)return
    const {tx,tz}=p
    const station=(d,r,side)=>{
      if(d<p.d||d>=q.d)return
      const u=d-p.d
      put(p.x+tx*u+tz*r,p.z+tz*u-tx*r,tx,tz,false,side)
    }
    if(edenRoad(id)){
      if(tz<=0)return
      for(const [a,c] of edenMedians){
        if(c<p.z||a>=q.z)continue
        hatches(a,c,medianSpacing(a,c),1.342,edenMedian,(z,r)=>{
          if(z>a+.637&&z<c-.637)station(p.d+(z-p.z)/tz,r)
        })
      }
      return
    }
    const {pitch,count,median,single}=lanesAcross(w,lanes,flags,name,id)
    if(median){
      const gap=speed>80?20:speed>50?14:8
      const width=(speed>80?1.2:speed>50?.9:.6)*Math.sqrt(5)
      const period=gap*(gap<10?3:gap<20?2:1)
      // Bound the loop to this piece of a potentially very long way.
      hatches(Math.floor((p.d-4)/period)*period,q.d+4,gap,width,median,station)
      return
    }
    // The painted pattern starts with 3 metres of white, then 7 clear.
    // In a multi-lane direction only the approaching side has a lens.
    const step=k===3&&flags&128?10:20
    if(checked!==item){
      checked=item
      plan=(k===4||k===5)&&centreSurvey(item)
      if(plan?.trace&&!projected.has(id)){
        projected.add(id)
        for(const p of tracedReflectors(plan.trace))put(p.x,p.z,p.tx,p.tz)
      }
    }
    const origin=6.5-(plan?.start??0)
    for(let u=origin+Math.max(0,Math.ceil((p.d-origin)/step))*step;u<q.d;u+=step){
      if(plan&&openReflector(plan,u))continue
      for(let j=1;j<count;j++){
        const r=(j-count*.5)*pitch
        const travel=single?(flags&8192?-1:1):Math.sign(r)
        station(u,r,-travel)
      }
    }
  }
}
