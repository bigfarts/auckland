// Auckland 2024 BB32 1221 and 1530. The grain bins are closed to grade. The
// beams crossing their centres belong to a separate transfer gallery.
// Heights are NZVD2016. See scripts/auckland/grain-bins.md and feedmill.md.
import {frame} from './architecture-frame.js'
import {feedmill} from './architecture-feedmill-plan.js'
import {tankBody} from './architecture-tanks.js'

const steel=0x89959b,pale=0xb9c4c6,dark=0x657078
const axes=[9730.035,17792.29,-.4073]

// Surveyed tower extents. Uprights have their own small ground
// contacts. Bracing starts above the passages between the bins.
function trestle(f,b,l,r,a,d){
  const base=20.32,top=48.28
  for(const x of [l,r])for(const z of [a,d]){
    f.box(x,base,z,.18,top-base,.18,steel)
    if(f.far)continue
    f.box(x,base,z,.38,1.08,.38,0x9c9c93)
    b.at(axes[0],0,axes[1],-axes[2],()=>b.hit(x,z,.38,.38))
  }
  if(f.far)return
  const first=24.57,steps=f.coarse?4:8
  for(let k=0;k<steps;k++){
    const y=first+(top-first)*k/steps,h=first+(top-first)*(k+1)/steps
    for(const x of [l,r]){
      f.line([x,y,a],[x,y,d],.123,dark)
      f.line([x,y,k%2?a:d],[x,h,k%2?d:a],.107,steel)
    }
    for(const z of [a,d]){
      f.line([l,y,z],[r,y,z],.123,dark)
      if(!f.coarse)f.line([k%2?r:l,y,z],[k%2?l:r,h,z],.102,steel)
    }
  }
  f.box((l+r)*.5,47.96,(a+d)*.5,r-l+.35,.23,d-a+.35,dark,steel,true)
}

function gallery(f,a,c,off,top,deck=48.22){
  const dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz)
  const point=(k,y,u)=>[a[0]+k*dx+u*dz/len,y,a[1]+k*dz-u*dx/len]
  const run=(y,v,w,col,d=w)=>f.line(point(0,y,v),point(1,y,v),w,col,d)
  run(deck,0,.23,dark,1.98)
  run(top-.24,off,.48,pale,.76)
  const steps=Math.ceil(len/1.58)
  for(const side of [-.94,.94]){
    run(deck-.33,side,.22,steel,.15)
    if(f.far)continue
    run(deck+1.12,side,.057,steel)
    if(!f.coarse)run(deck+.61,side,.046,steel)
    for(let k=0;k<=steps;k++){
      const t=k/steps
      f.line(point(t,deck-.03,side),point(t,deck+1.13,side),.065,steel)
      if(!f.coarse&&k<steps){
        f.line(point(t,k%2?deck:deck-.36,side),point(t+1/steps,k%2?deck-.36:deck,side),.065,dark)
      }
    }
  }
  for(let k=0;k<=steps;k+=2)f.line(point(k/steps,deck+.06,off),point(k/steps,top-.36,off),.129,steel)
}

function feedTransfer(b){
  const axes=[...feedmill.origin,feedmill.angle],f=frame(b,axes,0)
  const deck=38.17
  gallery(f,[-21.83,-15.43],[25.51,-15.43],-.41,39.02,deck)
  gallery(f,[-10.31,-15.51],[-10.32,26.34],.44,39.93,deck)
  gallery(f,[-17.95,26.2],[11.12,26.2],.36,40.29,deck)
  for(const [x,z] of [[13.4,-15.38],[-10.11,-15.38],[-10.15,8.13]]){
    f.box(x,37.4,z,1.35,.74,1.44,steel,pale,true)
  }
  for(const x of [-11.43,.66])f.box(x,33.18,26.14,.61,4.88,.61,steel,pale,true)
  f.box(-10.22,38.29,-15.39,1.92,1.85,2.34,steel,pale)
  f.box(-10.37,38.29,26.16,2.4,2.31,3.25,steel,pale)
  // Three narrow support frames either side of the smaller bins.
  for(const x of [-17.74,-5.39,7.13]){
    const a=22.89,d=29.39
    for(const z of [a,d]){
      f.box(x,10.96,z,.185,27.24,.185,steel)
      if(f.far)continue
      f.box(x,11,z,.39,1.45,.39,0xadaea6)
      b.at(axes[0],0,axes[1],-axes[2],()=>b.hit(x,z,.39,.39))
    }
    f.box(x,37.8,(a+d)/2,.38,.29,d-a+.28,dark,steel,true)
    if(f.far)continue
    for(let i=0;i<5;i++){
      const y=13.8+4.8*i
      f.line([x,y,a],[x,y,d],.13,steel)
      f.line([x,y,i%2?a:d],[x,y+4.8,i%2?d:a],.113,dark)
    }
  }
  if(f.coarse)return
  for(const z of [24.03,28.25]){
    f.line([-17.89,38.11,z],[10.12,38.11,z],.16,pale)
    for(const x of [-17.74,-5.39,7.13])f.line([x,38.11,z],[x,38.11,26.14],.146,steel)
  }
}

function transfer(b){
  const f=frame(b,axes,0)
  // x follows the two large cap centres. z points away from the mill.
  gallery(f,[-20.55,-.61],[9.52,.12],-.56,49.44)
  gallery(f,[9.52,.47],[20.64,.48],.568,49.44)
  gallery(f,[9.59,-22.75],[9.06,.86],.47,50.48)
  f.box(9.02,48.01,.31,2.68,2.48,2.2,steel,pale,true)
  trestle(f,b,-2.58,-1.26,-2.05,2.03)
  trestle(f,b,8.22,9.63,-.97,2.26)
  trestle(f,b,10.45,13.03,-11.05,-9.82)
  f.box(11.11,48.01,-10.43,4.2,.27,1.49,dark,steel,true)
  // Four divergent chutes meet the lower caps below the gallery.
  for(const [u,z] of [[-7.68,6.28],[-7.40,-5.67],[3.33,6.53],[3.6,-5.45]]){
    f.line([u,48.25,0],[u,40.82,z],.42,steel,.42)
    if(!f.coarse){
      f.line([u+.3,48.29,.02],[u+.3,40.84,z],.074,dark)
      f.line([u-.3,48.29,.02],[u-.3,40.84,z],.074,dark)
    }
  }
  if(f.far)return
  for(const x of [-20,20])f.box(x,48,0,1.09,1.36,1.63,steel,pale)
  f.line([20,48.29,.46],[27.41,48.29,.57],.19,steel,1.61)
  if(!f.coarse)for(const z of [-.25,1.27]){
    f.line([20,49.33,z],[27.41,49.33,z],.061,steel)
    f.line([20,48.15,z],[27.41,44.09,z],.139,dark)
    for(let k=0;k<=5;k++)f.line([20+k*1.48,48.29,z],[20+k*1.48,49.34,z],.061,steel)
    f.line([27.41,44.09,z],[27.41,48.33,z],.161,steel)
  }
}

export function grainBin(b,p,id){
  // Reuse the analytic metal cone, smooth wall normals, field joints
  // and plinth. This group has no tank-specific roof plant.
  const stays=p.r>6?45:20
  tankBody(b,p,null,stays)
  if(id===4079972)transfer(b)
  if(id===-1348139784)feedTransfer(b)
  const {x,z,r,lip,peak,base}=p
  const f=frame(b,[x,z,0],0)
  if(f.coarse)return true
  const n=r>6?60:30
  for(let k=0;k<n;k++){
    const a=k*Math.PI*2/n,point=(d,h)=>[Math.cos(a)*d,h,Math.sin(a)*d]
    f.line(point(.28,peak-.119),point(r,lip+.025),.037,0x929da2,.046)
  }
  for(let k=0;k<stays;k++){
    const a=k*Math.PI*2/stays
    const point=h=>[Math.cos(a)*(r+.032),h,Math.sin(a)*(r+.032)]
    f.line(point(base+.12),point(lip-.08),.122,steel,.087)
  }
  b.pipe([x,peak-.18,z],[x,peak+.23,z],.31,steel,'metal',.31,12)
  return true
}
