// Local exterior observations on a few closed tanks. See tank-survey.md
// for the imagery, elevation checks and limits on inferred detail.
import {frame} from './architecture-frame.js'
import {meshSpan} from './streetscape-mesh-fence.js'

const steel=0x848d8b,rail=0xb8bfbc,porcelain=0xe9e9e4,shadow=0x646960
const turn=2*Math.PI
const radial=(a,d,y)=>[Math.cos(a)*d,y,Math.sin(a)*d]

function rim(f,r,h,n,low=.48,high=.985){
  for(let i=0;i<n;i++){
    const a=turn*i/n,g=turn*(i+1)/n
    for(const k of [low,high])f.line(radial(a,r,h+k),radial(g,r,h+k),.043,rail)
    f.line(radial(a,r,h-.04),radial(a,r,h+high+.02),.05,steel)
  }
}

function fence(b,x,z,ax,az,bx,bz,h,pickets=false){
  const w=Math.hypot(bx-ax,bz-az)
  const tx=(bx-ax)/w,tz=(bz-az)/w
  const ground=u=>b.ground(x+ax+u*tx,z+az+u*tz)
  b.at(x+ax,0,z+az,Math.atan2(-tz,tx),()=>{
    if(!pickets)return meshSpan(b,{ground},0,w,h,false)
    const paint=0x383a33
    const count=Math.ceil(w/2.25)
    for(let i=0;i<count;i++){
      const u=i*w/count,v=(i+1)*w/count,a=ground(u),c=ground(v)
      b.box(u,a+h*.5-.015,0,.086,h+.21,.086,paint,'metal')
      if(i===count-1)b.box(v,c+h*.5-.015,0,.086,h+.21,.086,paint,'metal')
      for(const rail of [.21,h-.15])b.line(u,a+rail,0,v,c+rail,0,.046,.04,paint,'metal')
      if(b.level===2)continue
      for(let j=1;j<14;j++){
        const s=u+(v-u)*j/14,y=a+(c-a)*j/14
        b.box(s,y+h*.5+.054,0,.023,h,.024,paint,'metal')
      }
    }
    b.hit(w*.5,0,w,.096)
  })
}

// Small irregular pale boulders along the inside of the western fence.
function block(b,x,z,k){
  const y=b.ground(x,z),colour=[0x897d70,0x9c9182,0x787165,0x978975][k%4]
  const d=.29+.064*(k%3)
  const path=Array.from({length:6},(_,j)=>{
    const a=j*turn/6+k*1.8,u=Math.cos(a)*d,v=Math.sin(a)*d*.88
    return [[x+u,y-.17,z+v],[x+u*.74+.039,y+d*(.71+.17*Math.cos(k+3*j)),z+v*.69]]
  })
  for(let j=0;j<6;j++){
    const [l,t]=path[j],[p,q]=path[(j+1)%6]
    b.face('rock',colour,l,t,q,p)
    b.face('rock',colour,t,[x,y+d*1.08,z],q)
  }
  b.hit(x,z,d*1.72,d*1.62)
}

function sunhill(b,p,f){
  const {x,z,r,lip}=p
  // The road continues outside this line. Keep the northwest entry clear.
  fence(b,x,z,-31.6,-33.2,-44.15,3.68,1.76,true)
  const offsets=[-32.1,-30.9,-29.6,-28.5,-27.7,-26.2,-23.9,-17.8,
    -14.9,-14.2,-12.6,-10.1,-9.2,-7.6,-6.5,-5.9,-2.5,-1.1,.5,1.9,3.4]
  offsets.forEach((v,k)=>block(b,x-30.51-(v+33.2)*.34+.18*Math.sin(k*3),z+v,k))
  // Protective frame over the west roof hatch and a separate ladder.
  const hatch=lip+.4
  f.box(-26.9,hatch-.65,-2.06,2.34,.68,2.14,steel,rail)
  f.box(-26.87,hatch,-2.05,1.66,.15,1.64,shadow,0xbcc0bf)
  for(const v of [-3.27,-.77]){
    for(const u of [-28.32,-25.74])f.line([u,lip,v],[u,hatch+.79,v],.05,steel)
    f.line([-28.32,hatch+.78,v],[-25.74,hatch+.78,v],.047,rail)
  }
  f.line([-28.32,hatch+.78,-3.27],[-28.32,hatch+.78,-.77],.047,rail)
  const u=-r-.33,v=3.55,foot=b.ground(x+u,z+v)
  f.box(u+.38,lip-.14,v,1.52,.17,1.44,steel,rail,true)
  for(const gap of [-.305,.305]){
    f.line([u,foot,v+gap],[u,lip+.92,v+gap],.066,steel)
    f.line([u,lip+.92,v+gap],[u+1.28,lip+.92,v+gap],.047,rail)
    f.line([u+1.28,lip+.92,v+gap],[u+1.28,lip,v+gap],.052,steel)
    for(let h=foot+.38;h<lip-.18;h+=1.63)f.line([u,h,v+gap],[u+.76,h,v+gap],.055,steel)
  }
  for(let h=foot+.28;h<lip;h+=.311)f.line([u,h,v-.32],[u,h,v+.32],.042,rail)
  if(!f.coarse)for(let h=foot+2.35;h<lip+.7;h+=.75){
    for(let j=0;j<8;j++){
      const at=a=>[u-.44*Math.sin(a),h,v+.31*Math.cos(a)]
      f.line(at(j*Math.PI/8),at((j+1)*Math.PI/8),.031,rail)
    }
  }
  if(!f.coarse)for(const k of [.25,.5,.75]){
    const dx=u-.44*Math.sin(k*Math.PI),dz=v+.31*Math.cos(k*Math.PI)
    f.line([dx,foot+2.35,dz],[dx,lip+.56,dz],.029,steel)
  }
  b.hit(x+u,z+v,.36,.76)
}

function hillcrest(b,p,f){
  const {x,z,peak,lip,r}=p
  // Two fields of radial battens separated by the light inner band.
  // The strips project onto the same polygonal roof as the main mesh.
  const H=d=>peak-(peak-lip)*(d/r)**2
  const n=f.coarse?3:6
  for(const [count,start,end] of [[54,2.12,14.76],[108,14.83,r-.16]]){
    for(let j=0;j<count;j++){
      const a=turn*j/count
      for(let k=0;k<n;k++){
        const d=Math.max(start,r*k/n),e=Math.min(end,r*(k+1)/n)
        if(e-d<.05)continue
        const at=(t,w)=>radial(a+w/t,t,H(t)+.026)
        f.face(0x686b68,at(d,-.126),at(d,.126),at(e,.126),at(e,-.126),25)
      }
    }
  }
  for(let j=0;j<54;j++){
    const a=turn*j/54,g=turn*(j+1)/54
    const q=d=>radial(d,14.77,H(14.77)+.097)
    f.line(q(a),q(g),.102,0xc9c9be)
  }
  if(!f.coarse)rim(f,r-.27,lip+.027,72,.45,.86)
  fence(b,x,z,-11.5,37.7,29.6,26.33,1.58)
  // Small ground cabinets beside the pavement. No connection to the
  // road or underground services is inferred.
  for(const [u,v,w] of [[17.1,26.4,.74],[24.62,24.9,.62]]){
    const h=b.ground(x+u,z+v)
    f.box(u,h-.11,v,w,.88,.52,0x90968b,0xa7aba1)
    b.hit(x+u,z+v,w,.52)
  }
}

function helier(b,p,f){
  const {x,z,lip,r}=p
  rim(f,r-.13,lip,24,.44,.86)
  // The flat cover is set inside the parapet, with pale projecting
  // panels on the western rim and a rectangular raised hatch.
  f.box(-3.02,lip+.006,1.64,1.41,.178,1.18,steel,rail)
  for(const [a,w,h] of [[3.29,.43,1.05],[3.018,.51,1.42],[2.864,.52,1.62],
    [2.706,.54,1.61],[.073,.46,1.08],[.25,.48,.98]]){
    const A=radial(a,r-.14,lip+.39),B=radial(a,r+.31,lip+.39)
    f.line(A,B,.096,steel)
    const rack=frame(b,[x+B[0],z+B[2],a],lip)
    rack.box(0,h*.07,0,.174,h,w,porcelain,rail,true)
    rack.line([-.11,-.62,0],[-.11,h,0],.052,steel)
  }
  if(f.coarse)return
  for(const a of [3.14,2.855]){
    const [u,,v]=radial(a,r+.126,0)
    const y=b.ground(x+u,z+v)
    const at=k=>[x+u,k,z+v]
    b.pipe(at(y+.092),at(lip+.14),.071,rail,'metal',.071,8)
    for(let j=y+.69;j<lip;j+=2.48)b.pipe(at(j),at(j+.056),.10,steel,'metal',.10,8)
  }
}

export function tankWorks(b,m,p){
  if(b.level===3)return
  const f=frame(b,[p.x,p.z,0],0)
  if(m.id===3726169)sunhill(b,p,f)
  if(m.id===3911893)hillcrest(b,p,f)
  if(m.id===3940644)helier(b,p,f)
}
