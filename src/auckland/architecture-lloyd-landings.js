// BA32 4528 and the photographed return walls. Geometry and
// navigation share the same breakpoints in architecture-lloyd-plan.
import {padBack,padBreak,padFront,padStart,landingLevel,lloydAxis,lloydPoint,fixtures,
  eastLevel,flare,flareEnd,bankEnd,bankWidth,bankRoots} from './architecture-lloyd-plan.js'
import {top} from './architecture-lloyd-roof.js'

const grey=0x929491,edge=0xb6b8ad
function landing(b,f){
  const P=(u,w,h=0)=>[u,landingLevel(u)+h,w]
  const face=(a,u,v,w)=>f.face(0x888980,P(a,u,-.69),P(v,w,-.69),P(v,w),P(a,u),22)
  for(const [a,d,l,r] of [[padBack,padBreak,-2.96,3.18],[padBreak,padFront,-2.96,3.18],
    [padFront,padStart,-.77,.77]]){
    top(f,grey,P(a,l),P(a,r),P(d,r),P(d,l),22)
    face(d,l,a,l)
    face(a,r,d,r)
    if(!f.coarse&&a!==padFront){
      for(const w of [l,r]){
        const k=w-Math.sign(w)*.091
        top(f,edge,P(a,w,.009),P(d,w,.009),P(d,k,.009),P(a,k,.009))
      }
    }
  }
  face(padBack,-2.96,padBack,3.18)
  face(padFront,3.18,padFront,.77)
  face(padFront,-.77,padFront,-2.96)
  face(padStart,.77,padStart,-.77)
  const yaw=-lloydAxis[2]
  for(const [u,v,h] of fixtures){
    const y=landingLevel(u)
    if(!f.far)b.hit(...lloydPoint(u,v),.641,.641,yaw)
    if(f.coarse){
      f.box(u,y-.031,v,.592,h+.031,.592,0x888884,edge)
      continue
    }
    // Round, lightly reflective caps over a darker grey centre.
    b.at(lloydAxis[0],0,lloydAxis[1],yaw,()=>{
      const tube=(a,c,w,col,n=10,close=false)=>b.pipe([u,y+a,v],[u,y+c,v],w,col,'paint',w,n,close)
      tube(-.028,h-.034,.318,0x8d8e8b)
      tube(h-.034,h,.343,edge,10,true)
      if(!b.level){
        tube(h,h+.006,.242,0x737471,10,true)
        tube(-.025,.034,.361,0x626661)
      }
    })
  }
}

// The straight white bridge cheeks turn into the embankment along
// two 45 degree lines. Above each is a continuous return handrail.
function returns(b,f){
  // Reuse the root material from the ordinary tree wells on the
  // raised beds too. The contact collar follows the incline.
  if(!f.coarse)for(const [a,c] of bankRoots){
    const pt=(i,r,h)=>{
      const th=i*Math.PI/6,u=a+r*Math.sin(th),v=c+r*Math.cos(th)
      const [x,z]=lloydPoint(u,v)
      return [x,eastLevel(u)+h,z]
    }
    const uv=k=>[Math.sin(k*Math.PI/6),Math.cos(k*Math.PI/6)]
    for(let i=0;i<12;i++){
      const ring=k=>pt(k,.419+.04*Math.sin(k*2.618),.011)
      const tri=[pt(0,0,.046),ring(i),ring(i+1)]
      b.face('plantBed',0xd2c1aa,...tri,null,[0,0,...uv(i),...uv(i+1)],[.405,.86,.86])
    }
  }
  const end=bankEnd
  const Q=(u,k)=>[u,eastLevel(u),k]
  top(f,0x8a9093,Q(flare,-1.6),Q(flare,1.6),Q(end,1.28),Q(end,-1.28),22)
  top(f,0x8a9093,Q(end,-1.28),Q(end,1.28),Q(52.1,1.28),Q(52.1,-1.28),22)
  const wall=u=>13.78-(u-flare)*.179
  const inner=u=>1.6-.32*(u-flare)/(end-flare)
  for(const sign of [-1,1]){
    for(const [u,v] of [[flare,flareEnd],[flareEnd,end]]){
      const [l,r]=sign>0?[u,v]:[v,u]
      const p=(x,y=wall(x),e=0)=>[x,y,sign*(bankWidth(x)-e)]
      f.face(0xc4c5bf,p(l,9.98),p(r,9.98),p(r),p(l),22)
      f.face(0xb6b9b0,p(r,eastLevel(r)-.02,.18),p(l,eastLevel(l)-.02,.18),p(l,wall(l),.18),p(r,wall(r),.18),22)
      top(f,0xdddcd2,p(l),p(r),p(r,wall(r),.18),p(l,wall(l),.18))
      const soil=[p(l,eastLevel(l),.154),p(r,eastLevel(r),.154),Q(r,sign*inner(r)),Q(l,sign*inner(l))]
      if(f.far)top(f,0x61613e,...soil)
      else{
        const corners=soil.map(([u,h,w])=>{
          const [x,z]=lloydPoint(u,w)
          return [x,h,z]
        })
        b.face('lawn',0xa694be,...corners,soil.flatMap(([u,,w])=>[u*.31,w*.31]),[.62,.62,.85,.85])
      }
      if(!f.coarse){
        const rail=x=>p(x,wall(x)+.163,.089)
        f.line(rail(l),rail(r),.056,0x919a96)
        for(const x of [u,(u+v)*.5])f.line(p(x,wall(x)-.02,.089),rail(x),.038,0x919a96)
        if(v===end)f.line(p(v,wall(v)-.02,.089),rail(v),.038,0x919a96)
      }
    }
    const [a,c]=sign>0?[1.28,bankWidth(end)]:[-bankWidth(end),-1.28]
    f.face(0x777466,[end,10.18,c],[end,10.18,a],Q(end,a),Q(end,c),22)
    const v=sign*bankWidth(end),w=v-sign*.18
    const i=Math.max(v,w),j=Math.min(v,w)
    f.face(0xc4c5bf,Q(end,i),Q(end,j),[end,wall(end),j],[end,wall(end),i])
    // Close the underside along both sides of the high path.
    const [l,r]=sign>0?[end,52.1]:[52.1,end]
    f.face(grey,[l,eastLevel(l)-.72,sign*1.28],[r,eastLevel(r)-.72,sign*1.28],
      Q(r,sign*1.28),Q(l,sign*1.28),22)
  }
}

export function landings(b,f){
  landing(b,f)
  returns(b,f)
}
