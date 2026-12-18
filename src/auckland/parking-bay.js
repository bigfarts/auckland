// Placement follows the survey polygon and one vehicle byte. A sparse
// signed adjustment can set a bumper back from a planted island.
// Both the offline clearance pass and the district worker use this code.
import chassis from './chassis.json' with {type:'json'}
import {hash,noise} from './world.js'
import {lengthOf} from './fleet.js'
import {groundAt} from './streetscape-height.js'

export function bayFrame(s,p){
  // Opposite edges share the sign of the first, even on skewed stalls.
  const a=p[2]-p[0]+p[4]-p[6],c=p[3]-p[1]+p[5]-p[7]
  const d=p[4]-p[2]+p[6]-p[0],e=p[5]-p[3]+p[7]-p[1]
  const l=Math.hypot(a,c),w=Math.hypot(d,e)
  const x=s.x+(p[0]+p[2]+p[4]+p[6])*.025
  const z=s.z+(p[1]+p[3]+p[5]+p[7])*.025
  const tx=l>w?a/l:d/w,tz=l>w?c/l:e/w
  return {x,z,tx,tz,length:Math.max(l,w)*.05,width:Math.min(l,w)*.05}
}

// These are broad families of the renderer's existing paint swatches.
// Unclear or shadowed roofs retain the normal mix.
const paint=[1,1,1,1,1,1,1,1,2,2,2,2,3,3,3,3,3,3,4,4,4,5,5,3,3,1,2]
export function bayPose(s,p,code){
  const frame=bayFrame(s,p)
  const {length,width}=frame
  const kind=(code&7)-1,sign=code&8?-1:1,colour=code>>4&7
  const seed=hash(frame.x,frame.z,3766195)
  let id=seed
  if(colour||code&128)for(let i=0;i<192;i++){
    const match=!colour||paint[hash(id,kind,64985)%paint.length]===colour
    if(match&&(!(code&128)||noise(id,16)<.278))break
    id=hash(seed,i,4919)
  }
  const scale=lengthOf(id,kind)/chassis[kind].length
  // Keep individual adjustments smaller than the spare room. The
  // preflight checks all tyres, the painted dividers and bumper overhang.
  const side=Math.max(0,Math.min(.125,(width-2.177)*.24))
  const end=Math.max(0,Math.min(.241,(length-lengthOf(id,kind)-.219)*.26))
  const a=(noise(id,7)-.5)*2*end+(code>>8)*.014,c=(noise(id,3)-.5)*2*side
  const x=frame.x+a*frame.tx+c*frame.tz,z=frame.z+a*frame.tz-c*frame.tx
  const yaw=Math.atan2(sign*frame.tx,sign*frame.tz)+(noise(id,19)-.5)*side*.456
  return {x,z,yaw,tx:Math.sin(yaw),tz:Math.cos(yaw),kind,id,scale}
}

export function bayCar(b,pose){
  // Four real tyre contact positions. The two axle lines give pitch and
  // their mean lateral fall gives bank. The car origin is not necessarily
  // halfway between axles. Paved lots sit on the raised terrain band.
  const {kind,id,scale,x,z,tx,tz,yaw}=pose
  const model=chassis[kind]
  const u=model.track*scale,a=model.axles[0]*scale,c=model.axles[1]*scale
  const h=(t,v)=>groundAt(b,x+tx*t+tz*v,z+tz*t-tx*v)
  const l=h(a,-u),r=h(a,u),p=h(c,-u),q=h(c,u)
  const slope=(p+q-l-r)*.5/(c-a),bank=(q-p+r-l)*.25/u
  if(Math.abs(slope)>.151||Math.abs(bank)>.123||Math.abs(q-p-r+l)>.158)return
  const y=(l+r)*.5-a*slope+.132-.005
  return [id,kind,x,y,z,yaw,Math.atan(slope),bank]
}
