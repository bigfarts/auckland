import {frame} from './architecture-frame.js'
import {axes,ring} from './architecture-achilles-plan.js'

const metal=0x656a6b,zinc=0x80837e,seal=0x555754
const stone=0xc3bdb0,roofTile=27

export function achillesRoof(b){
  const f=frame(b,axes,0)
  // The east hip stops short of the neighbouring taller rear addition.
  // The open corner remains outside both the roof and the walking wall.
  for(let j=1;j<=4;j++){
    const [x,z]=ring[j],[u,v]=ring[j+1]
    const h=25.43
    f.face(stone,[u,2.83,v],[x,2.83,z],[x,h,z],[u,h,v],22)
    f.line([u,h,v],[x,h,z],.106,stone,.304)
  }
  function plane(tint,a,p,q,r){
    if((p[2]-a[2])*(q[0]-a[0])>(p[0]-a[0])*(q[2]-a[2]))f.face(tint,a,p,q,r,roofTile)
    else f.face(tint,a,r??q,r?q:p,r?p:null,roofTile)
  }
  // Party walls are out of square. Carry each shared valley point from
  // one slope to its neighbour. The valley at the short hip has a step.
  const eave=(x,z)=>[x,24.814,z]
  const A=eave(1.305,.64),B=eave(9.179,.565),C=eave(16.934,.417),D=eave(25.617,.235)
  const J=eave(2.129,31.08),K=eave(9.683,31.08),L=eave(17.337,31.08)
  const M=eave(17.272,26.146),N=eave(25.634,26.146)
  function hip(a,c,d,e,r,t){
    plane(metal,a,c,r)
    plane(metal,c,d,t,r)
    plane(metal,d,e,t)
    plane(metal,e,a,r,t)
    f.line(r,t,.089,zinc,.176)
    if(f.coarse)return
    for(const [l,q] of [[a,r],[c,r],[d,t],[e,t]])f.line(l,q,.056,zinc,.141)
    f.line(c,d,.066,seal,.178)
  }
  hip(A,B,K,J,[5.157,27.166,4.31],[5.742,27.129,27.323])
  hip(B,C,L,K,[12.986,27.164,4.23],[13.308,27.191,27.222])
  hip(C,D,N,M,[21.499,27.554,4.591],[21.755,27.573,21.859])
  // Short metal aprons behind the rendered parapets hide the gap to the
  // three valleys. Keep the part below the projected cornice in shadow.
  const back=ring.map(([x,z])=>[x,24.79,z])
  for(const [a,c,p,q] of [[A,B,back[1],back[0]],[B,C,back[1]],[C,D,back[1]],[D,N,back[2],back[1]],[N,M,back[3],back[2]],
    [M,L,back[4],back[3]],[L,J,back[5],back[4]],[A,J,back[5],back[0]]])plane(seal,a,c,p,q)
  for(let j=0;j<6;j++){
    const p=back[j],q=back[(j+1)%6],h=j===0||j===5?26:25.43
    f.face(stone,p,q,[q[0],h,q[2]],[p[0],h,p[2]])
  }
  // Two returns of the pale air-handling enclosure above the last valley.
  const plant=(l,r,u,v,h)=>f.box((l+r)/2,24.745,(u+v)/2,r-l,h-24.745,v-u,0xa2a397,0xc4c3af)
  plant(16.464,19.53,6.743,9.415,28.169)
  plant(16.464,20.433,9.415,12.227,28.204)
  plant(16.952,18.726,12.227,13.471,27.835)
  // Separate the three condenser banks. Their opaque housings stay
  // in the skyline mesh so distant reflections see the same heights.
  for(const [x,z,h] of [[7.26,16.29,27.34],[8.49,16.29,27.06],[14.451,16.603,27.671],
    [16.319,16.603,27.19],[19.052,15.928,27.819],[20.248,15.928,27.913]]){
    if(f.coarse)plant(x-.322,x+.322,z-.55,z+3.104,h)
    else for(let j=0;j<3;j++){
      const v=z+j*1.273
      plant(x-.322,x+.322,v-.55,v+.55,h)
      if(!b.level)f.box(x,h,v,.501,.061,.78,seal)
    }
  }
  plant(10.36,11.027,15.816,16.971,26.749)
  plant(11.695,12.354,15.532,16.703,27.412)
  if(f.coarse)return
  // Six dark roof lights between the central rows of condensers.
  for(const side of [-1,1])for(const z of [9.51,13.082,21.39]){
    const point=(d,y)=>[13.001+.0102*y+side*d,27.24-.627*d,y]
    const a=point(1.521,z-.656),c=point(2.694,z-.656),d=point(2.694,z+.656),e=point(1.521,z+.656)
    plane(0x313c42,a,c,d,e)
    for(const [l,r] of [[a,c],[c,d],[d,e],[e,a]])f.line(l,r,.089,zinc)
  }
}
