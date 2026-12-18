import * as T from '../../vendor/three/three.module.js'
import {railLift,BRIDGE,TUNNEL} from './streetscape-track-grade.js'
import {wiredProfile} from './streetscape-track-wire.js'

const forward=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3()
function frame(a,b,sign,matrix){
  forward.set(sign*(b.x-a.x),sign*(b.y-a.y),sign*(b.z-a.z)).normalize()
  side.set(forward.z,0,-forward.x).normalize()
  up.crossVectors(forward,side)
  matrix.makeBasis(side,up,forward)
  return matrix.setPosition((a.x+b.x)*.5,(a.y+b.y)*.5,(a.z+b.z)*.5)
}
const trackpointA={},trackpointB={},pivA={},pivB={}
export function railPoint(world,route,s,out={}){
  route.point(s,out)
  out.y+=out.mask&(BRIDGE|TUNNEL)?.328:railLift(world,out.x,out.z,out.y)
  return out
}

// Each bogie follows the chord through its outer axles. The car is a
// separate rigid body spanning the bogie pivots. This keeps all axles on
// a grade transition without bending the vehicle or jumping at a join.
function pivot(world,route,s,sign,axle,out,matrix){
  const a=railPoint(world,route,s-axle,trackpointA)
  const b=railPoint(world,route,s+axle,trackpointB)
  if(matrix)frame(a,b,sign,matrix)
  out.x=(a.x+b.x)*.5;out.z=(a.z+b.z)*.5;out.y=(a.y+b.y)*.5
  out.mask=a.mask
}
export function carPose(world,service,car,matrix,start,end){
  const shunt=car.type==='diesel'?service.shunt:null
  const chain=shunt?.s??service.s+car.offset
  const route=shunt?.route||service.route
  const {sign,bogies,axle}=car
  pivot(world,route,chain-bogies,sign,axle,pivA,start)
  pivot(world,route,chain+bogies,sign,axle,pivB,end)
  frame(pivA,pivB,sign,matrix)
  return (Number(!!(pivA.mask&TUNNEL))+Number(!!(pivB.mask&TUNNEL)))*.5
}
const shoePoint={u:0,nx:1,nz:0}
const wire={a:shoePoint,b:shoePoint,mask:0}
// The wire's height references the surveyed formation, not railhead
// level. Its relief through New Lynn and the extra lift on approaches
// to a road therefore both affect the pantograph height.
export function contactHeight(service,car,matrix){
  const d=-9.007
  service.route.point(service.s+car.offset+car.sign*d,shoePoint)
  wire.mask=shoePoint.mask
  const target=wiredProfile(wire,0).low,m=matrix.elements
  return Math.max(-.829,Math.min(.883,(target-m[13]-m[9]*d)/m[5]-5.188))
}
