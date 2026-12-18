// Moorings, safety rails and boarding equipment. The inclined plate
// and its tactile nosings use the same hinge line as the walking mesh.
import {V} from '../mesh.js'
import {publicStairs} from './quay-ferry-prom.js'
import {plate} from './quay-ferry-signs.js'
import {edgeAt,plateLevel,aftStair} from './quay-ferries.js'
const trim=0xb6c0c2,white=0xe5e7e5,iron=0x4b5558,shadow=0x222a32
const life=0xea6b36,amber=0xe3ae2d,stainless=0x9fabae
const p=(u,d,y)=>[u,y,-d]
export function ramp(b,f){
  const {side:s,gate:g,open:w,heel:a,sill:t,gap,shore,y}=f
  const at=(u,d,v=0)=>p(s*(f.w+u),g+d,plateLevel(f,u)-y+v)
  const quad=(l,r,d,e,h,col)=>b.face('paint',col,at(l,d,h),at(l,e,h),at(r,e,h),at(r,d,h))
  const bar=(l,r,d,h,width,depth,col)=>b.line(...at(l,d,h),...at(r,d,h),width,depth,col,'marine')
  const spoke=(u,d,h,c,width,col)=>b.pipe(at(u,d,h),at(u,d,c),width,col,'marine',width,5,false)
  if(b.level){
    quad(-t,a,-w,w,0,0x899496)
    quad(-t,a,-w,w,-.049,iron)
    for(const u of [-t,a]){
      b.line(...at(u,-w,-.014),...at(u,w,-.014),.041,.089,iron)
      b.line(...at(u,-w,.019),...at(u,w,.019),.012,.117,amber)
    }
    for(const j of [-1,1]){
      bar(-t,a,j*(w-.047),-.041,.156,.079,iron)
      bar(-t,a,j*(w-.107),.012,.018,.091,amber)
      if(gap<1.31)continue
      bar(-t+.167,a-.166,j*w,1.126,.055,.052,trim)
      bar(-t+.167,a-.166,j*w,.186,.165,.054,stainless)
      const count=Math.ceil((a+t-.333)/1.42)
      for(let k=0;k<=count;k++)spoke(-t+.167+(a+t-.333)*k/count,j*w,-.11,1.134,.032,trim)
    }
  }else{
    for(const j of [-1,1]){
      if(gap>=1.31)for(const h of [.42,.652,.883])bar(-t+.167,a-.166,j*w,h,.027,.022,trim)
      bar(-t+.086,a-.086,w*j,.054,.037,.051,trim)
    }
    const n=Math.ceil((a+t-.214)/.157)
    for(let k=0;k<=n;k++){
      const u=-t+.107+(a+t-.214)*k/n
      quad(u-.016,u+.016,-w+.168,w-.168,.008,k%2?0x565e5d:0x687272)
    }
    // The slip tongue bears on top of the fender, each wheel just in
    // from the floating lip. A short cylinder on the boat pins the heel.
    b.pipe(at(-.226,-w,.018),at(-.226,w,.018),.037,stainless,'marine',.036,8)
    if(gap>=1.31)for(const j of [-1,1]){
      const q=u=>p(s*(f.w+gap+.164),g+j*w+u,shore-y+.063)
      b.pipe(q(-.071),q(.071),.063,shadow,'paint',.063,8)
    }
  }
}
function doorway(b,f){
  const {side:k,w,lamp:h,gate:d,open:a}=f
  const x=(w-.344)*k
  if(b.level){
    for(const s of [-1,1]){
      const e=d+s*(a+.119)
      b.box(x,h*.5,-e,.117,h,.129,trim,'marine')
      b.box(x,h+.063,-e,.756,.116,.186,white,'marine')
    }
    b.box(x,h+.083,-d,.417,.129,2*a+.443,white,'marine')
  }else{
    b.box(x,h-.019,-d,.051,.147,.97,rim)
    for(const s of [-1,1]){
      const e=d+s*.514
      const u=x+s*.031
      plate(b,4,u,-d+s*.476,u,-d-s*.476,h-.087,.134)
      b.pipe(p(x,e,h+.013),p(x,e,h+.041),.132,rim,'marine',.131,9)
      b.pipe(p(x,e,h),p(x,e,h+.019),.096,0xebe5d6,'archLantern',.097,9)
      for(const t of [.321,.462,.604]){
        b.box(x,t,-d-s*(a+.119),.126,.062,.152,amber)
      }
    }
  }
}
const rim=0x788289

function stairs(b,f){
  const q=aftStair(f)
  if(!q)return
  const {from:a,to:d,x,half:r}=q,h=f.h+.142
  const point=(s,t,y)=>p(x+s*r,a+(d-a)*t,h*t+y)
  const n=13
  for(const s of [-1,1]){
    if(b.level){
      b.line(...point(s,0,.018),...point(s,1,.018),.227,.077,trim,'marine')
      b.line(...point(s,0,.948),...point(s,1,.948),.041,.041,stainless,'marine')
      b.box(x+s*r,h+.477,-(d+a)*.5,.061,.062,d-a,steel)
      b.box(x+s*r,h+.997,-(d+a)*.5,.054,.053,d-a,steel)
    }else{
      for(let i=0;i<4;i++){
        b.line(...point(s,i/3,0),...point(s,i/3,.974),.038,.041,trim)
        b.box(x+s*r,h+.511,-a-(d-a)*i/3,.048,1.022,.049,trim)
      }
    }
  }
  if(b.level){
    b.face('paint',iron,point(-1,0,-.021),point(1,0,-.021),point(1,1,-.021),point(-1,1,-.021))
    b.box(x,h+.987,-a,2*r,.066,.071,trim)
    b.box(x,1.012,-a+.01,.423,.142,.074,trim)
  }else{
    plate(b,6,x-.203,-a+.052,x+.203,-a+.052,.949,.126)
    const step=(d-a)/n
    for(let i=0;i<n;i++){
      const y=h*(i+1)/n
      b.box(x,y-.039,-a-step*(i+.5),2*r,.081,step+.007,0x969e9e)
      b.box(x,y,-a-step*i-.036,2*r,.026,.047,amber)
    }
  }
}
const steel=0x838e91

function guard(b,f,x,z,u,d,stern=false){
  const len=Math.hypot(u-x,d-z)
  if(len<.042)return
  const point=(t,y)=>p(x+(u-x)*t,z+(d-z)*t,y)
  const n=Math.ceil(len/1.306),h=1.108
  const aft=z<f.aft+.01&&d<f.aft+.01
  const base=stern?.782:aft?(f.big?.863:.659):.197
  if(b.level){
    b.face('marine',white,point(0,0),point(1,0),point(1,base),point(0,base),null,[.782,.782,.994,.994])
    b.line(...point(0,base-.026),...point(1,base-.026),.061,.091,trim,'marine')
    b.line(...point(0,h),...point(1,h),.046,.047,stainless,'marine')
    for(let j=0;j<=n;j++){
      b.line(...point(j/n,base-.043),...point(j/n,h),.042,.038,steel,'marine')
    }
  }else{
    const count=base>.636?2:4
    for(let k=1;k<count;k++){
      const y=base+(h-base)*k/count
      b.line(...point(0,y),...point(1,y),.021,.019,stainless,'marine')
    }
    if(base>.54&&len>1.106){
      for(let k=0;k<n;k++){
        const a=(k+.5)/n
        b.line(...point(a-.123/len,.384),...point(a+.123/len,.384),.114,.084,shadow)
        b.line(...point(a-.169/len,.438),...point(a+.169/len,.438),.031,.116,steel)
      }
    }
  }
}
function gunwale(b,f){
  const {side,open,gate,w,l,fore,aft}=f
  const span=edgeAt(f,l-.137)
  guard(b,f,-w,.643,w,.643,true)
  guard(b,f,-span,l-.137,span,l-.137)
  for(const s of [-1,1]){
    const start=gate-open-.111,end=gate+open+.111
    for(const [a,c] of [[.643,aft],[fore,l-.137]]){
      if(f.big&&a===fore)continue
      const run=(u,v)=>{
        if(v-u<.005)return
        const n=u<fore?1:Math.ceil((v-u)/.796)
        for(let j=0;j<n;j++){
          const l=u+(v-u)*j/n,h=u+(v-u)*(j+1)/n
          guard(b,f,s*edgeAt(f,l),l,s*edgeAt(f,h),h)
        }
      }
      if((!f.dynamic&&s!==side)||end<a||start>c)run(a,c)
      else{
        if(start>a)run(a,start)
        if(end<c)run(end,c)
      }
    }
  }
}
function lifering(b,x,d,y){
  // Seamless life ring with reflective bands and a separate grab line.
  const at=(u,t,h)=>p(x+u,d+h,y+t)
  const span=24,steps=7,make=(i,j)=>{
    const theta=i*Math.PI*2/span,angle=j*Math.PI*2/steps
    const c=Math.cos(theta),s=Math.sin(theta),q=Math.cos(angle),h=Math.sin(angle)
    const r=.291+.066*q
    return {p:at(c*r,s*r,h*.066),n:V(c*q,s*q,-h)}
  }
  const rope=i=>{
    const a=i*Math.PI/8,r=.367+.034*Math.abs(Math.sin(a*2))
    return at(r*Math.cos(a),r*Math.sin(a),.047)
  }
  for(let i=0;i<span;i++){
    const colour=i%6<2?white:life
    for(let j=0;j<steps;j++){
      const q=[make(i,j),make(i,j+1),make(i+1,j+1),make(i+1,j)]
      b.face('marine',colour,...q.map(e=>e.p),null,null,q.map(e=>e.n))
    }
  }
  for(let j=0;j<16;j++)b.pipe(rope(j),rope(j+1),.01,0xe7dfc5,'paint',.01,4,false)
  b.box(x,y-.221,-d+.068,.321,.06,.119,iron)
}

function lifesaving(b,f){
  const {big,h,w,id}=f
  const high=h+.142+(big?2.243:2.102)
  if(big){
    for(const s of [-1,1]){
      const u=s*(w-.503)
      for(let j=0;j<2;j++){
        const d=3.463+j*1.516,y=high+.386
        const axis=t=>p(u,d+t,y)
        if(b.level){
          b.pipe(axis(-.487),axis(.487),.292,trim,'marine',.292,8,false)
          for(const c of [-1,1])b.pipe(axis(c*.487),axis(c*.592),.292,white,'marine',.147,8)
        }else{
          for(const c of [-1,1]){
            b.pipe(axis(c*.29),axis(c*.347),.301,white,'marine',.301,9,false)
            b.box(u,y-.313,-d+c*.31,.572,.121,.056,steel)
          }
          b.line(u+.294*s,y,-d+.51,u+.294*s,y,-d-.51,.038,.03,iron)
        }
      }
    }
  }else{
    // Surveyed orange equipment lockers aft of the wheelhouse.
    const y=high+.112,d=id==='queensS'?8.372:id==='pier4e'?8.414:5.861
    if(!b.level)for(const s of [-1,1])for(let i=0;i<3;i++){
      b.box(s*.298,y,-d-i*.457,.514,.284,.442,0xc65f2f)
      b.box(s*.298,y+.117,-d-i*.457,.329,.056,.423,trim)
    }
  }
}

function bollard(b,u,d,y){
  b.pipe(p(u,d,y),p(u,d,y+.217),.061,iron,'marine',.058,6)
  b.pipe(p(u,d,y+.207),p(u,d,y+.244),.097,steel,'marine',.087,6)
}
function tie(b,f,d,heel,run,t){
  const {side:s,gate,w,gap,y,shore}=f
  const u=w+gap+heel
  const high=(d<f.aft?(f.big?.863:.659):.203)
  const a=edgeAt(f,d)-.115
  const r=shore-y
  if(b.level){
    if(t)bollard(b,s*u,run,r)
    bollard(b,s*a,d,high)
    const q=p(s*(a+.084),d,high+.134)
    const z=p(s*(u-.065),run,r+.142)
    const half=[.5*(q[0]+z[0]),.5*(q[1]+z[1])-.117,.5*(q[2]+z[2])]
    b.pipe(q,half,.036,0x514941,'paint',.036,5,false)
    b.pipe(half,z,.036,0x514941,'paint',.036,5,false)
  }else{
    const q=(u,d,y1,c)=>b.pipe(p(s*u,d,y1),p(s*u,d,y1+.026),.076,c,'paint',.076,7)
    for(let k=0;k<3;k++){
      q(u,run,r+.063+k*.032,0x756c5d)
      q(a,d,high+.059+k*.032,0x756c5d)
    }
  }
}
function ties(b,f){
  // The mooring eyes sit just short of the contact rails and attach
  // to the cleats already placed by each pontoon's construction plan.
  switch(f.id){
    case 'pier4w':return tie(b,f,1.27,.297,-.913),tie(b,f,6.991,.297,7.146)
    case 'pier4e':return tie(b,f,1.222,.297,.596),tie(b,f,17.566,.297,14.656)
    case 'west':return tie(b,f,2.123,1.483,3.414,true),tie(b,f,17.84,-.615,18.357,true)
    case 'north':return tie(b,f,2.398,.392,1.945,true),tie(b,f,25.653,.731,22.944,true)
    default:
      tie(b,f,f.gate-1.443,.616,f.gate-2.15)
      tie(b,f,f.gate+1.466,.616,f.gate+2.15)
  }
}
export function outfitFerry(b,f){
  if(!f.dynamic){ramp(b,f);ties(b,f)}
  if(f.decks)publicStairs(b,f)
  else stairs(b,f)
  doorway(b,f)
  if(f.dynamic)doorway(b,{...f,side:-f.side})
  gunwale(b,f)
  lifesaving(b,f)
  if(b.level)return
  lifering(b,f.side*(f.w-1.036),.772,.896)
  lifering(b,-f.side*(f.aisle+.531),f.fore+.146,1.21)
}
