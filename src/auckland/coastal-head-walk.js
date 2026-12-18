import {beachStairs,headPath,headSpur,headSite} from './coastal-head-level.js'
import {mix,hash,jitterSeed} from './world.js'
import {shade} from '../mesh.js'

function point({a,b},t,v,lift=0){
  return [mix(a.x+v*a.nx,b.x+v*b.nx,t),mix(a.y,b.y,t)+lift,mix(a.z+v*a.nz,b.z+v*b.nz,t)]
}
function barrier(b,p,q){
  const dx=q[0]-p[0],dz=q[2]-p[2]
  b.hit((p[0]+q[0])*.5,(p[2]+q[2])*.5,Math.hypot(dx,dz)+.02,.116,Math.atan2(-dz,dx))
}

// Lay the long grain along each rail. Its top occupies a single plank
// in the deck material, independent of the pitch or length of the run.
function railBeam(b,e,side,y,depth,width,col){
  const l=depth*.5,u=width*.5
  const p=(t,v,h)=>point(e,t,side+v,y+h)
  const face=(v,h,w,g,c)=>{
    const a=.142*Math.floor((side+y+.061)*57)+.013
    const r=.116+e.s
    b.face('lookoutDeck',c,p(0,v,h),p(1,v,h),p(1,w,g),p(0,w,g),
      [a,r,a,r+e.d,a+.116,r+e.d,a+.116,r],[.924,.957,.99,.987])
  }
  face(-u,l,u,l,col)
  face(u,l,u,-l,shade(col,.862))
  face(u,-l,-u,-l,shade(col,.623))
  face(-u,-l,-u,l,shade(col,.878))
  if(e.first||e.last){
    const t=e.first?0:1
    b.face('lookoutDeck',col,p(t,-u,l),p(t,u,l),p(t,u,-l),p(t,-u,-l))
  }
}

// Tread surfaces use the same split planes as headAt().
function timber(b,e){
  const {a,b:c,d,s,n,half:w}=e
  const rng=jitterSeed(hash(a.x,a.z,677))
  const post=0x726854,cap=0x958573
  const boards=n||1
  for(let i=0;i<boards;i++){
    const l=i/boards,r=(i+1)/boards
    const y=mix(a.y,c.y,r)
    const run=(t,v,h=0)=>point(e,t,v,h+y-mix(a.y,c.y,t))
    const uv=[s+l*d,0,s+r*d,0,s+r*d,w*2,s+l*d,w*2]
    const warm=shade(0x8d7e67,rng(.858,1.063))
    b.face('lookoutDeck',warm,run(l,-w),run(r,-w),run(r,w),run(l,w),uv,[.903,.852,.872,.927])
    if(n){
      const rise=(a.y-c.y)/n
      b.face('lookoutDeck',0x766756,run(l,w,rise),run(l,-w,rise),run(l,-w,-.037),run(l,w,-.037),
        [0,2*w,0,0,.173,0,.173,2*w],[.861,.822,.516,.563])
      if(!b.level){
        // Rounded wear line under the outer lip and the screws fixing
        // each tread to the pair of stringers.
        b.line(...run(l,-w,rise-.014),...run(l,w,rise-.014),.028,.031,0x867a63,'paint')
        for(const v of [-w+.174,w-.174])for(const f of [.202,.799]){
          const p=run(mix(l,r,f),v,.0026)
          b.disc(...p,.0094,0x564d41,'lookoutRail',6)
        }
      }
    }
  }
  const posts=Math.ceil(d/1.817)
  for(const side of [-1,1]){
    const v=(w-.067)*side
    const rail=(y,d,w,col=post)=>railBeam(b,e,v,y,d,w,col)
    rail(-.215,.316,.119,0x695f50)
    rail(.969,.068,.119,cap)
    rail(.474,.115,.042)
    if(!b.level){
      rail(.177,.09,.043)
      rail(.913,.092,.05)
      rail(-.048,.104,.058)
    }
    const top=point(e,0,v),bottom=point(e,1,v)
    barrier(b,top,bottom)
    for(let i=0;i<posts+Number(e.last);i++){
      const t=i/posts,[x,y,z]=point(e,t,v)
      const ground=b.ground(x,z)
      const foot=Math.min(y-.421,ground-.146)
      const angle=Math.atan2(-e.tz,e.tx)
      b.at(x,0,z,angle,()=>{
        b.box(0,(foot+y+.969)*.5,0,.122,y+.969-foot,.113,shade(post,rng(.873,1.049)),'lookoutDeck',.582)
        if(b.level)return
        for(const h of [-.204,.488,.88]){
          const front=side*.07
          b.pipe([0,y+h,-front],[0,y+h,front],.013,0x767b79,'lookoutRail',.013,6)
        }
      })
    }
  }
  // The dark sloping soffit lies underneath the individual boards.
  b.face('lookoutDeck',0x504537,point(e,0,-w,-.287),point(e,0,w,-.287),
    point(e,1,w,-.287),point(e,1,-w,-.287))
}

function span(b,e){
  const {s,d,half:w}=e
  const a=(v,h=0)=>point(e,0,v,h)
  const c=(v,h=0)=>point(e,1,v,h)
  const u=s*.423,v=(s+d)*.423
  const uv=[u,0,v,0,v,.677,u,.677]
  b.face('aggregate',0xafaca3,a(-w),c(-w),c(w),a(w),uv,[.632,.684,.969,.991])
  b.face('tidalConcrete',0x8e8980,a(w),c(w),c(w,-.172),a(w,-.172),null,[.946,.961,.732,.698])
  b.face('tidalConcrete',0x76736b,a(-w,-.172),c(-w,-.172),c(-w),a(-w))
  b.face('aggregate',0x615c53,a(-w,-.172),a(w,-.172),c(w,-.172),c(-w,-.172))
  if(e.first)b.face('tidalConcrete',0x73716b,a(-w),a(w),a(w,-.211),a(-w,-.211))
  if(e.last)b.face('tidalConcrete',0x73716b,c(w),c(-w),c(-w,-.211),c(w,-.211))
  // Low toe protecting the seaward slab edge.
  b.line(...a(w-.046,.026),...c(w-.046,.026),.073,.092,0xaba69c,'tidalConcrete')
  if(!b.level)b.line(...a(-w,.002),...a(w,.002),.004,.015,0x58584e)
  // Precast posts, a stainless top tube and nine strands on the
  // sections hanging over the tuff. Grounded stretches use a low kerb.
  const outer=w-.081
  const cable=(y,r,ink,sides=5)=>b.pipe(a(outer,y),c(outer,y),r,ink,'lookoutRail',r,sides,false)
  if(e.s<1)return
  cable(1.061,.0265,0x858783,8)
  if(!b.level)for(let j=0;j<9;j++)cable(.147+.0973*j,.0052,0x82817a,4)
  else if(b.level===1)cable(.549,.015,0x66665e)
  barrier(b,a(outer),c(outer))
  const count=Math.ceil(d/1.823)
  for(let j=0;j<count+Number(e.last);j++){
    const t=j/count
    const [x,y,z]=point(e,t,outer)
    const yaw=Math.atan2(-e.tz,e.tx)
    b.at(x,y,z,yaw,()=>{
      b.box(0,.51,0,.116,1.012,.087,0x868780,'aggregate',.62)
      if(b.level)return
      b.box(0,1.051,0,.042,.113,.076,0x717571,'lookoutRail')
      b.box(0,.057,0,.124,.083,.106,0x7b7b75,'tidalConcrete')
      b.box(0,1.108,0,.042,.006,.076,0x86877a,'lookoutRail')
    })
    if(j%2===0&&!e.last){
      // Tapered T-shaped brackets recess into the supporting rock.
      const p=point(e,t,-.231,-.347)
      b.at(...p,yaw,()=>{
        b.box(0,.011,0,.294,.377,1.558,0x76746d,'tidalConcrete',.721)
        b.box(0,-.085,.575,.461,.587,.396,0x686760,'tidalConcrete',.63)
      })
    }
  }
}
// The old route beyond the southern slip is interrupted. Keep the
// public end of the seaward platform visible at its actual height.
function endGate(b,e){
  const {x,z,y}=e.b
  const yaw=Math.atan2(-e.tz,e.tx)
  b.at(x,y,z,yaw,()=>{
    b.box(0,.15,0,.18,.311,1.761,0x77736a,'tidalConcrete')
    for(const v of [-.777,.777])b.box(0,.784,v,.092,1.693,.091,0x6a726d,'lookoutRail')
    for(const h of [.26,1.561])b.box(0,h,0,.064,.057,1.527,0x717870,'lookoutRail')
    for(let i=-6;i<=6;i++)b.box(0,.887,i*.116,.026,1.321,.025,0x787e77,'lookoutRail')
    b.box(-.023,1.179,0,.034,.329,.523,0xd3cdc2)
    b.hit(0,0,.147,1.61)
    b.at(-.045,1.178,0,-Math.PI*.5,()=>{
      b.label('TRACK CLOSED',0,.031,0,.474,.16,0xf9f6f2,0x9e352a,'street')
      b.box(.008,-.096,.002,.393,.024,.008,0x80534c)
    })
  })
}

export function headWalk(b){
  const {cx,cz,size}=b
  if(!headSite(cx,cz,size*.5+9))return
  for(const list of [beachStairs,headPath,headSpur])for(const e of list){
    if(!b.covers((e.a.x+e.b.x)*.5,(e.a.z+e.b.z)*.5))continue
    if(e.wood)timber(b,e)
    else{
      span(b,e)
      if(e.last)endGate(b,e)
    }
  }
}
