// The cement plant's steel loading frame is open over both mapped lanes.
// The adjoining shed has a single shallow fall towards the equipment yard.
import {frame} from './architecture-frame.js'
import {loaderSite,shedHeight} from './architecture-loader-plan.js'

const steel=0x959fa3,pale=0xbac2c7,dark=0x656d71,alloy=0xd5d6d1
const axis=loaderSite.axis

function shed(f,p){
  const l=-23.18,r=-9.64,a=-55.82,d=-29.9
  const roof=(x,z)=>[x,shedHeight(x,z),z]
  const corner=(x,z)=>[x,shedHeight(x,z)-.1,z]
  f.face(p.tone,roof(l,d),roof(r,d),roof(r,a),roof(l,a),27)
  f.face(dark,corner(l,d),corner(l,a),corner(r,a),corner(r,d),25)
  const eaves=[[l,a],[l,d],[r,d],[r,a]]
  for(let k=0;k<4;k++){
    const [u,v]=eaves[k],[x,z]=eaves[(k+1)%4]
    f.face(steel,corner(u,v),corner(x,z),roof(x,z),roof(u,v),25)
    const [s,t]=p.trace[(4-k)%4],[b,c]=p.trace[3-k]
    const low=(x,z)=>[x,2.46,z]
    f.face(0x9aa1a6,low(s,t),low(b,c),corner(b,c),corner(s,t),25)
    if(!f.coarse){
      f.line([s,3.86,t],[b,3.86,c],.074,dark)
      f.line([s,3.27,t],corner(s,t),.113,pale)
      for(let j=1;j<8;j++){
        const x=s+(b-s)*j/8,z=t+(c-t)*j/8
        f.line([x,3.36,z],corner(x,z),.051,steel)
      }
    }
  }
  if(f.far)return
  f.box(r,8.67,(a+d)/2,.172,.171,d-a,dark)
  for(const z of [-55.42,-30.41]){
    f.line([r-.2,3.1,z],[r-.2,8.71,z],.107,pale)
    f.line([r-.2,8.71,z],[r,8.71,z],.107,pale)
  }
  if(f.coarse)return
  // Bundled runs return around the SE corner of the shed.
  for(let i=0;i<4;i++){
    const z=-35.57+.42*i,x=-5.67-.4*i,v=-25.17+.4*i
    f.line([-10,6.26,z],[x,6.26,z],.184,pale)
    f.line([x,6.26,z],[x,6.26,v],.184,pale)
    f.line([x,6.26,v],[-3.92,6.26,v],.184,pale)
  }
}

function vessel(f,x,z,bands,n){
  for(let k=0;k<n;k++){
    const a=2*Math.PI*k/n,t=2*Math.PI*(k+1)/n
    const pt=([y,r],g)=>[x+Math.cos(g)*r,y,z-Math.sin(g)*r]
    for(let j=1;j<bands.length;j++){
      const low=bands[j-1],high=bands[j]
      f.face(high[2],pt(low,a),pt(low,t),pt(high,t),pt(high,a),25)
    }
    const head=bands.at(-1),foot=bands[0]
    f.face(alloy,pt(head,a),pt(head,t),[x,head[0],z],null,25)
    f.face(dark,pt(foot,t),pt(foot,a),[x,foot[0],z],null,25)
  }
}

function rail(f,l,r,a,d,h){
  if(f.far)return
  for(const x of [l,r]){
    f.line([x,h+1,a],[x,h+1,d],.057,pale)
    for(let k=0;k<=5;k++)f.box(x,h,a+(d-a)*k/5,.053,1,.053,steel)
  }
  for(const z of [a,d]){
    f.line([l,h+1,z],[r,h+1,z],.057,pale)
    for(let k=1;k<7;k++)f.box(l+(r-l)*k/7,h,z,.053,1,.053,steel)
  }
}

function gantry(b,f,p){
  const l=-40.1,r=-26.65,a=-29.6,d=-22.5,m=-33.18,h=p.eave
  for(const x of [l,m,r])for(const z of [a,d]){
    f.box(x,2.7,z,.249,h-2.85,.249,steel)
    if(f.far)continue
    f.box(x,2.7,z,.58,1.51,.58,0xaba89f)
    f.box(x,4.21,z,.38,.09,.38,dark)
    b.at(axis[0],0,axis[1],-axis[2],()=>b.hit(x,z,.58,.58))
  }
  f.box(-33.275,h-.46,-26.05,13.85,.46,7.42,dark,steel,true)
  for(const x of [l,m,r]){
    f.line([x,8.78,a],[x,8.78,d],.239,dark)
    f.line([x,8.78,a],[x,h-.43,d],.165,steel)
    if(!f.far)f.line([x,8.78,d],[x,h-.43,a],.133,steel)
  }
  for(const z of [a,d]){
    f.line([l,8.78,z],[r,8.78,z],.254,dark)
    f.line([l,8.78,z],[m,h-.43,z],.171,steel)
    f.line([r,8.78,z],[m,h-.43,z],.171,steel)
    if(f.coarse)continue
    f.line([m,8.78,z],[l,h-.43,z],.138,pale)
    f.line([m,8.78,z],[r,h-.43,z],.138,pale)
    f.line([l,h-.66,z],[r,h-.66,z],.29,steel)
  }
  // Composite loading hoppers. Keep the lowest sleeves above truck height.
  for(const x of [-36.5,-29.74]){
    const bands=f.coarse?[[8.23,.42],[11,.45,dark],[15.08,1.64,steel],[16.22,1.64,pale]]:
      [[8.23,.46],[8.49,.46,dark],[8.51,.363,alloy],[10.73,.363,dark],[10.76,.54,steel],
       [11.9,.54,pale],[14.36,1.62,steel],[14.47,1.66,dark],[16.21,1.66,pale]]
    vessel(f,x,-26.15,bands,f.coarse?8:18)
  }
  vessel(f,-33.35,-26.15,[[h,.64],[19.84,3.2,pale],[20.01,3.23,steel],
    [24.59,3.2,alloy],[24.76,3.24,pale]],f.far?14:f.coarse?22:36)
  f.box(-33.325,24.76,-26.915,4.05,1.56,2.23,steel,alloy)
  for(const x of [-29.82,-26.88])for(const z of [-29.1,-23.07]){
    f.box(x,h,z,.17,8.2,.17,steel)
  }
  for(const y of [20.04,24.78])f.box(-28.42,y-.19,-26.1,3.89,.19,6.62,steel,pale,true)
  if(f.far)return
  rail(f,l,r,a,d,h)
  rail(f,-30.19,-26.61,-29.24,-22.96,24.78)
  for(const z of [-29.1,-23.07]){
    f.line([-29.82,h,z],[-26.88,20,z],.136,pale)
    f.line([-26.88,20,z],[-29.82,24.78,z],.136,pale)
  }
  // North stair. The low landing is clear of both approaches.
  f.box(-38.39,11.52,-30.17,3.91,.18,1.26,steel,pale,true)
  f.box(-27.19,h-.21,-30.17,1.64,.21,1.26,steel,pale,true)
  for(const z of [-30.73,-29.61]){
    f.line([-36.46,11.63,z],[-27.94,h-.07,z],.173,dark)
    f.line([-36.46,12.71,z],[-27.94,h+1,z],.064,steel)
    for(let i=0;i<=6;i++){
      const x=-36.46+8.52*i/6
      f.box(x,11.6+(h-11.7)*i/6,z,.064,1.14,.064,steel)
    }
  }
  if(!f.coarse)for(let i=0;i<27;i++){
    f.box(-36.46+8.52*(i+.5)/27,11.625+(h-11.7)*(i+1)/27,-30.17,.336,.075,1.1,steel)
  }
  // Only span to the service shed on the truck-free side.
  for(const z of [-29.37,-29.03]){
    f.line([r,5.79,z],[-22.88,5.79,z],.183,steel)
  }
}

export function terminalStructure(b,m){
  const p=loaderSite.unit(m.r)
  if(!p)return false
  const f=frame(b,axis,0)
  if(b.level===1)f.coarse=true
  if(p.open)gantry(b,f,p)
  else shed(f,p)
  return true
}
