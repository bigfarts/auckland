import {Color} from '../../vendor/three/three.module.js'
// The heights below describe the contact points on our pole mesh. The
// lower arm and messenger share one solution so neither can disappear
// into a cutting, a railway gantry, or the roof of a house on a corner.
import {mix,clamp} from './world.js'
import {trackNear} from './streetscape-track-grade.js'
import {sideSpan,crossSpan} from './streetscape-brackets.js'

export const railOffset=1.415
export const sockets=[-1.07,-.391,.391,1.07]
const upper=[-1.07,0,1.07],short=[-.56,-.19,.19,.56]
export const head=.019,clampHeight=-2.014
export const armPins=(s,row)=>row===3?short:row||!s.fixture?sockets:s.fixture.eye?short:upper
export const lowerGap=s=>s.fixture?.gap??railOffset
export const messenger=s=>s.fixture?-lowerGap(s)-.565:clampHeight

// Four staggered tie points on a compact stem bracket. Use the same
// local coordinates when building the hardware and conductor curves.
export function tie(s,index){
  return [index&1?.127:-.127,s.h-s.fixture.eye+.058-.039*index,.091]
}
function sidePin(s,index){
  const [u,h,v]=tie(s,index)
  return [s.x+s.nx*u-s.nz*v,s.y+h,s.z+s.nz*u+s.nx*v]
}
const road=r=>!(r.flags&6)&&(r.k<=9||r.k===16)

export function pin(s,offset,row){
  if(row===3)return [s.x-s.nz*offset,s.y+s.h+head-s.fixture.stub,s.z+s.nx*offset]
  const arm=row===1?lowerGap(s):0,low=row===2
  const v=low?.136:0
  return [s.x+s.nx*offset-s.nz*v,s.y+s.h+(low?messenger(s):head-arm),s.z+s.nz*offset+s.nx*v]
}

// Check the displaced pole locations rather than map vertices. The 1.73 m
// buffer includes the outermost conductor and half the sampling period.
export function streetSpan(b,a,c,line){
  if(!a?.secondary||!c?.secondary)return
  const side=line?.spec===sideSpan,cross=line?.spec===crossSpan
  if(side&&!(a.fixture?.eye&&c.fixture?.eye))return
  if(cross&&!(a.fixture?.eye&&c.fixture?.gap))return
  if(!cross&&!!a.single!==!!c.single)return
  const gapA=side?a.fixture.eye+.078:a.single?0:lowerGap(a)
  const stub=cross&&c.fixture.stub
  const gapC=side?c.fixture.eye+.078:stub||(c.single?0:lowerGap(c))
  const sags=side||cross?line.sags:null
  const lowA=messenger(a),lowC=messenger(c)
  const w=b.region,span=Math.hypot(a.x-c.x,a.z-c.z)
  if(span<7.5||span>72)return
  const len=Math.ceil(span/1.225)
  let sag=sags?Math.max(...sags):clamp(.0185*span,.163,1.193),lowSag=Infinity
  for(let i=0;i<=len;i++){
    const t=i/len,x=mix(a.x,c.x,t),z=mix(a.z,c.z,t)
    if(w.blocked(x,z,1.73)||trackNear(w,x,z,4.974))return
    const y=b.ground(x,z)
    const height=mix(a.y+a.h,c.y+c.h,t)-y
    if(w.bridges?.at(x,z,y,null,1.52)||w.motorways?.obscures(x,z,y,height+.167,1.536))return
    const gap=height-(w.roadAt(x,z,1.33,road)?5.797:4.134)
    const curve=Math.max(.02,4*t*(1-t))
    sag=Math.min(sag,(gap+head-mix(gapA,gapC,t))/curve)
    if(!a.single)lowSag=Math.min(lowSag,(gap+mix(lowA,lowC,t))/(curve*1.296))
    if(sag<.095)return
  }
  const lowWire=!a.single&&lowSag>.137
  return {sag:lowWire?Math.min(lowSag,sag):sag,lowWire,span,side,cross,sags}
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
  const endRow=profile.cross?(c.fixture.stub?3:1):0
  const dot=endRow===3?a.nz*c.nx-a.nx*c.nz:a.nx*c.nx+a.nz*c.nz
  const reverse=dot<0?-1:1
  const factor=profile.sags?sag/Math.max(...profile.sags):1
  // Mid-chord error for a parabola of sag d is exactly d / steps².
  // Aim below a conductor diameter, tighter for the thin side wires and
  // steep service drops. All levels must meet at the same cell seams.
  const tolerance=profile.cross||profile.side?.005:.015
  const steps=clamp(Math.ceil(Math.max(span/5.49,Math.sqrt(sag/tolerance))),5,20)
  function strand(start,end,row,drop=sag){
    const radius=profile.side?.0068:row===2?.0147:row?.0103:.0084
    let p=start
    for(let i=1;i<=steps;i++){
      const t=i/steps
      const q=[mix(start[0],end[0],t),mix(start[1],end[1],t)-drop*4*t*(1-t)*(row===2?1.296:1),
        mix(start[2],end[2],t)]
      if(b.covers((p[0]+q[0])*.5,(p[2]+q[2])*.5))conductor(b,p,q,radius)
      p=q
    }
  }
  if(profile.side){
    // Preserve the four separate measured sags while respecting
    // the lowest live headroom anywhere along the span.
    for(let j=0;j<4;j++)if(!b.level||j===0||j===3)
      strand(sidePin(a,j),sidePin(c,j),0,profile.sags?profile.sags[j]*factor:sag*(.76+.08*j))
    return
  }
  for(let row=0;row<(b.level===2||a.single?1:2);row++){
    const first=armPins(a,row),last=armPins(c,endRow||row)
    const count=profile.sags?.length??Math.min(first.length,last.length)
    for(let j=0;j<count;j++){
      if(b.level&&j!==0&&j!==count-1)continue
      const i=Math.round(j*(first.length-1)/(count-1)),k=Math.round(j*(last.length-1)/(count-1))
      strand(pin(a,first[i],row),pin(c,last[k]*reverse,endRow||row),row,profile.sags?profile.sags[j]*factor:sag)
    }
  }
  if(lowWire&&b.level<2)strand(pin(a,0,2),pin(c,0,2),2)
}
