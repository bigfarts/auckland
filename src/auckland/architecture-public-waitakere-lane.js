// Henderson. The library and the campus flank a continuous paved
// plaza. End it before the carriageway descending to the east.
// https://architectus.co.nz/work/waitakere-central-library-unitec-facilities/
import {settPaint} from './architecture-public-setts.js'

export const waitakere={
  id:3674224,x:-10417,z:2278.45,c:-.9318434026352127,s:.36286067982798736,
  lane:35129612
}
export const westDoor={
  x:-10481.1,z:2296.75,c:-1/Math.sqrt(194.21),s:13.9/Math.sqrt(194.21),
  threshold:-5.237,lip:11.224,half:6.97
}
export const terrace={
  start:-.419,end:23.287,width:2.484,rise:.152,run:.344,steps:23,deck:11.246
}
export const treading=i=>terrace.start-terrace.run*i
export const treadLevel=i=>terrace.deck-terrace.rise*i
export const bridgeAxis=v=>44.485-.231*v
export const bridgeTop=v=>22.336-.064*v

const square=[
  [-10502.964,2271.905],[-10460.718,2272.071],[-10445.036,2269.881],
  [-10441.921,2286.973],[-10474.35,2291.61],[-10476.14,2305.128],
  [-10494.128,2303.322],[-10505.19,2294.274],[-10504.403,2283.176]
]
export function inWaitakereLane(x,z,pad=0){
  if(x< -10505.2-pad||x> -10441.9+pad||z<2269.87-pad||z>2305.13+pad)return false
  let inside=false
  for(let i=0,j=square.length-1;i<square.length;j=i++){
    const [a,b]=square[i],[c,d]=square[j]
    if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))inside=!inside
    if(pad>0){
      const u=c-a,v=d-b
      const s=Math.min(1,Math.max(0,(u*(x-a)+v*(z-b))/(u*u+v*v)))
      if((x-a-s*u)**2+(z-b-s*v)**2<pad*pad)return true
    }
  }
  return inside
}
export function waitakereAccess(x,z,r){
  const p=westDoor,dx=x-p.x,dz=z-p.z
  const u=dx*p.c+dz*p.s,v=dz*p.c-dx*p.s
  return v>p.threshold+r&&Math.abs(u)<p.half-r
}
function local(p,x,z){
  const dx=x-p.x,dz=z-p.z
  return [dx*p.c+dz*p.s,dz*p.c-dx*p.s]
}
export function westLanding(v){
  return westDoor.lip-.016*v
}
export function nearWaitakere(x,z){
  return x> -10508&&x< -10394&&z>2262&&z<2308
}
export function waitakereFloor(x,z,world){
  const p=westDoor
  if(x< -10473){
    const [s,t]=local(p,x,z)
    if(Math.abs(s)<p.half&&t>=p.threshold&&t<=.221)return westLanding(t)
  }
  if(x> -10442){
    const [u,v]=local(waitakere,x,z),a=terrace
    if(u>=treading(a.steps)&&u<=a.end&&v>=0&&v<=a.width){
      const y=treadLevel(Math.max(0,Math.ceil((a.start-u)/a.run)))
      return world?Math.max(y,world.terrain(x,z)+.132):y
    }
  }
  return world&&inWaitakereLane(x,z)?world.terrain(x,z)+.132:null
}
export function waitakereBlocked(x,z,r){
  const [u,v]=local(waitakere,x,z),a=terrace
  if(Math.abs(v-a.width)<r+.078&&u>treading(a.steps)-r&&u<a.end-.214+r)return true
  if(Math.abs(v-.131)<r+.048&&u>treading(a.steps)-r&&u<a.start+.275+r)return true
  return u> -4.721&&u<23.891&&v>a.width&&v<4.674+.148*u
}

const bearing=-.07415
const sand=settPaint(bearing,231),band=settPaint(bearing,224),rail=settPaint(bearing,216)
export function waitakerePaint(g,b){
  if(Math.abs(b.cx+10474)>b.size*.5+38||Math.abs(b.cz-2288)>b.size*.5+24)return
  g.save()
  g.beginPath()
  for(const [x,z] of square)g.lineTo(x,z)
  g.closePath()
  g.clip()
  g.translate(-10481.1,2296.75)
  g.rotate(bearing)
  g.fillStyle=sand
  g.fillRect(-31,-34,81,52)
  g.fillStyle=band
  for(let j=-7;j<14;j++)g.fillRect(3.72*j-.512,-34,.766,52)
  g.fillStyle=rail
  for(const z of [-22.781,-12.747,-6.68,6.344])g.fillRect(-31,z,81,.188)
  g.restore()
}
