// Kingsland. The 2024 BA31 laser strips resolve six membranes with
// distinct centre lines and a three-metre rhythm in the fabric. The
// constant datum offsets fit their heights above each simulated platform.
// The paired standards, alternating trusses and upward luminaires follow
// Prosperosity's photograph of 1 May 2025. Units are metres in platform
// coordinates. Each entry gives the crown level and grade, lateral
// axis and skew, curvature, then distances to rear and boarding eaves.
import {section,surface,groundPoint} from './station-index.js'

const profiles=[
  [[50.231,.0003,.138,.0016,.084,2.558,1.614],
   [50.837,.0010,.186,.0019,.0866,2.548,1.603],
   [51.49,.0007,.339,.0013,.0817,2.487,1.514]],
  [[49.902,.0006,-1.15,.0039,.0824,2.633,1.632],
   [50.855,-.0014,-.705,.0045,.0832,2.515,1.565],
   [51.359,-.0003,-.554,.0047,.081,2.593,1.526]]
]

export function sailPlan(s,roof,index,accessLane){
  const [height,grade,axis,skew,curve,rear,front]=profiles[s.order][index]
  const side=s.low?-1:1,mid=(roof.l+roof.r)*.5
  const frames=[],n=Math.round((roof.r-roof.l)/3)
  for(let j=0;j<=n;j++){
    const u=roof.l+j*3,p=section(s,u)
    const y=height+grade*(u-mid)
    const v=axis+skew*(u-mid)
    const back=v-rear*side,edge=v+front*side
    // The rear edge of P2 flares out past the fabric towards the
    // eastern end. Keep the gutter and both uprights under the roof.
    const post=s.low?Math.min(p.b-.401,back-.463):Math.max(p.a+.401,back+.463)
    const floor=surface(p,post)
    // Main frames support the secondary bows between them. Do not put
    // a column at the passage to the overbridge or its lift doors.
    const pillar=!(j%2)&&!accessLane(s,u,.61)
    frames.push({u,y,v,post,floor,back,edge,pillar})
  }
  return {frames,side,curve,rear,front}
}

const cream=0xd9d9cb,chrome=0xa3a59d,shade=0x252b2d,blue=0x202c3c
function crossMember(b,f,plan,j){
  const {u,y,v,back,edge,post,floor,pillar}=f
  const {side,curve}=plan
  const chord=y-.584
  const crown=w=>y+.017-curve*(w-v)**2
  const w=k=>back+(edge-back)*k
  const coarse=b.level!==0
  b.box(u,chord,(back+edge)*.5,.073,.068,Math.abs(edge-back),cream,'metal')
  const n=coarse?4:10
  for(let k=0;k<n;k++){
    const l=w(k/n),r=w((k+1)/n)
    b.line(u,crown(l),l,u,crown(r),r,.057,.062,cream,'metal')
  }
  for(const k of [.282,.615,.841]){
    const a=w(k),high=crown(a)
    b.box(u,(high+chord)*.5,a,.048,high-chord,.049,cream,'metal')
  }
  for(const [a,k] of [[.044,.282],[.282,.615],[.883,.615]]){
    b.line(u,chord,w(a),u,crown(w(k)),w(k),.047,.049,cream,'metal')
  }
  if(!pillar){
    if(!coarse&&j%4===1){
      b.box(u,chord-.044,v-.3*side,.163,.066,.152,shade,'metal')
      b.pipe([u,chord-.152,v-.3*side],[u,chord-.073,v-.3*side],.044,0x952822,'paint',.06,7)
      b.box(u,chord-.047,edge-.252*side,.13,.057,.133,cream,'metal')
      b.pipe([u,chord-.127,edge-.252*side],[u,chord-.073,edge-.252*side],.043,shade,'metal',.064,8)
    }
    return
  }
  for(const d of [-.127,.127]){
    const a=post+side*d
    b.pipe([u,floor-.047,a],[u,crown(a),a],.079,cream,'metal',.072,coarse?5:10)
    if(!coarse){
      b.box(u,floor+.026,a,.197,.052,.196,chrome,'metal')
      b.pipe([u,floor+.307,a],[u,floor+.337,a],.084,chrome,'metal',.084,8)
    }
  }
  const h=chord-floor-.553
  b.box(u,floor+.078+h*.5,post,.182,h,.218,blue,'paint')
  if(coarse)return
  // Gutter pipe, a braced cantilever and the cowl of an uplight.
  const down=post-.293*side
  b.pipe([u,floor+.097,down],[u,chord,down],.036,cream,'metal',.036,8)
  for(const k of [.21,.715])b.box(u,floor+(chord-floor)*k,down,.085,.025,.086,chrome,'metal')
  b.line(u,chord-.33,post,u,chord,back,.043,.047,cream,'metal')
  b.line(u,chord-.33,post,u,chord,v-.664*side,.054,.043,shade,'metal')
  const q=post+.568*side
  b.box(u,chord-.318,q,.092,.062,.974,shade,'metal')
  b.box(u,chord-.276,q+.258*side,.328,.095,.497,0x444641,'metal')
  b.box(u,chord-.222,q+.258*side,.289,.016,.443,0xffefb1,'archLantern')
}

// Retain one mesh per existing material. The half-bay UV lets the
// membrane evaluate an indirect light under every second truss, with
// the same phase on both sides of a streamed tile boundary.
export function fabric(b,s,roof){
  const plan=roof.sail
  const {frames,curve,side}=plan
  const n=b.level===2?4:b.level?6:11
  const slices=b.level===2?1:b.level?2:4
  for(let i=0;i<frames.length;i++){
    const a=frames[i],c=frames[i+1]
    if(b.level<2&&b.covers(...groundPoint(s,a.u,0)))crossMember(b,a,plan,i)
    if(!c||!b.covers(...groundPoint(s,(a.u+c.u)*.5,0)))continue
    const point=(t,k)=>{
      const offset=(k*(plan.front+plan.rear)-plan.rear)*side
      const y=a.y+t*(c.y-a.y)-curve*offset*offset+.359*(t-.5)**2-.029
      return [a.u+3*t,y,a.v+t*(c.v-a.v)+offset]
    }
    for(let j=0;j<slices;j++){
      const t=j/slices,r=(j+1)/slices
      const u0=(i+t)*.5,u1=(i+r)*.5
      for(let k=0;k<n;k++){
        const l=(side>0?k:k+1)/n,h=(side>0?k+1:k)/n
        b.face('stationSail',0xf2f0e5,point(t,l),point(t,h),point(r,h),point(r,l),
          [u0,l-.5,u0,h-.5,u1,h-.5,u1,l-.5])
      }
    }
    for(const k of [0,1]){
      const p=point(0,k),q=point(1,k)
      p[1]-=.06;q[1]-=.06
      b.line(...p,...q,.174,.126,cream,'metal')
      if(!b.level){
        p[1]+=.086;q[1]+=.086
        b.line(...p,...q,.026,.151,chrome,'metal')
      }
    }
    if(b.level<2){
      for(const k of [.145,.84]){
        const p=point(0,k),q=point(1,k)
        p[1]-=.11;q[1]-=.11
        b.line(...p,...q,.056,.057,cream,'metal')
      }
    }
    if(!b.level){
      const v=a.edge-.253*side
      b.line(a.u,a.y-.604,v,c.u,c.y-.604,c.edge-.253*side,.069,.064,cream,'metal')
      b.line(a.u,a.y-.604,v,a.u,a.y-.224,v,.04,.041,cream,'metal')
    }
  }
}
