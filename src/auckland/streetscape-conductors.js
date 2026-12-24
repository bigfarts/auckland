import {Color} from '../../vendor/three/three.module.js'
// The heights below describe the contact points on our pole mesh. The
// lower arm and messenger share one solution so neither can disappear
// into a cutting, a railway gantry, or the roof of a house on a corner.
import {mix,clamp} from './world.js'
import {trackNear} from './streetscape-track-grade.js'

export const railOffset=1.415
export const sockets=[-1.07,-.391,.391,1.07]
export const head=.019,clampHeight=-2.014
const road=r=>!(r.flags&6)&&(r.k<=9||r.k===16)

export function pin(s,offset,row){
  const arm=row===1?railOffset:0,low=row===2
  const v=low?.136:0
  return [s.x+s.nx*offset-s.nz*v,s.y+s.h+(low?clampHeight:head-arm),s.z+s.nz*offset+s.nx*v]
}

// Check the displaced pole locations rather than map vertices. The 1.73 m
// buffer includes the outermost conductor and half the sampling period.
export function streetSpan(b,a,c){
  if(!a?.secondary||!c?.secondary)return
  if(!!a.single!==!!c.single)return
  const lower=a.single?0:railOffset
  const w=b.region,span=Math.hypot(a.x-c.x,a.z-c.z)
  if(span<7.5||span>72)return
  const len=Math.ceil(span/1.225)
  let sag=clamp(.0185*span,.163,1.193),lowSag=Infinity
  for(let i=0;i<=len;i++){
    const t=i/len,x=mix(a.x,c.x,t),z=mix(a.z,c.z,t)
    if(w.blocked(x,z,1.73)||trackNear(w,x,z,4.974))return
    const y=b.ground(x,z)
    const height=mix(a.y+a.h,c.y+c.h,t)-y
    if(w.bridges?.at(x,z,y,null,1.52)||w.motorways?.obscures(x,z,y,height+.167,1.536))return
    const gap=height-(w.roadAt(x,z,1.33,road)?5.797:4.134)
    const curve=Math.max(.02,4*t*(1-t))
    sag=Math.min(sag,(gap+head-lower)/curve)
    lowSag=Math.min(lowSag,(gap+clampHeight)/(curve*1.296))
    if(sag<.095)return
  }
  const lowWire=!a.single&&lowSag>.137
  return {sag:lowWire?Math.min(lowSag,sag):sag,lowWire,span}
}

// Pack direction times radius in the colour attribute. The WebGPU
// conductor shader integrates the projected circular edge over a pixel.
const wire=new Color()
export function conductor(b,p,q,radius){
  const x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2]
  const scale=radius/Math.hypot(x,y,z)
  wire.setRGB(x*scale,y*scale,z*scale)
  b.pipe(p,q,radius,wire,'conductor',radius,4,false)
}

export function streetWires(b,a,c,profile){
  const {sag,lowWire,span}=profile
  const reverse=a.nx*c.nx+a.nz*c.nz<0?-1:1
  const steps=clamp(Math.ceil(span/5.49),5,15)
  function strand(offset,row){
    const start=pin(a,offset,row),end=pin(c,offset*reverse,row)
    const radius=row===2?.0147:row?.0103:.0084
    let p=start
    for(let i=1;i<=steps;i++){
      const t=i/steps
      const q=[mix(start[0],end[0],t),mix(start[1],end[1],t)-sag*4*t*(1-t)*(row===2?1.296:1),
        mix(start[2],end[2],t)]
      if(b.covers((p[0]+q[0])*.5,(p[2]+q[2])*.5))conductor(b,p,q,radius)
      p=q
    }
  }
  for(let row=0;row<(b.level===2||a.single?1:2);row++){
    for(const offset of sockets)if(!b.level||Math.abs(offset)>1)strand(offset,row)
  }
  if(lowWire&&b.level<2)strand(0,2)
}
