import {span,wall,guard,replaceDeck,fixture} from './ferry-walk.js'

// Length and orientation from the two ends of the surveyed ridge.
export const mainRidge=[[21742.4,-8028.4],[21792.1,-8039.95]]
export const axis=span(...mainRidge,13.63,0)
export const datum=2.847
export function bay(t,d){
  const [x,,z]=axis.point(t,d)
  return [x,z]
}
const panel=(a,b,c,d,side)=>Object.assign(wall(bay(a,b),bay(c,d)),{side})
// Five public doorways in the waiting room. The boarding promenade
// continues outside, beneath the long white membrane to the south.
export const matiWalls=[
  panel(.539,6.188,8.89,6.188,1),
  panel(13.628,6.188,25.512,6.188,1),
  panel(31.433,6.188,39.314,6.188,1),
  panel(46.613,6.188,50.411,6.188,1),
  panel(50.411,5.826,50.411,6.188,-1),
  panel(50.411,-6.237,50.411,1.375,-1),
  panel(.539,-6.237,22.699,-6.237,-1),
  panel(38.61,-6.237,50.411,-6.237,-1),
  panel(.539,-6.237,.539,.617,1),
  panel(.539,4.428,.539,6.188,1),
  panel(22.699,-19.782,22.699,-6.237,1),
  panel(22.699,-19.782,38.61,-19.782,-1),
  panel(38.61,-19.782,38.61,-14.612,-1),
  panel(38.61,-10.343,38.61,-6.237,-1)
]
const side=(a,b,c,d)=>guard(axis.point(a,b,datum),axis.point(c,d,datum))
export const matiWaterfront=[
  side(7.297,12.459,59.88,12.459),
  side(-5.184,-8.25,22.765,-7.787),
  side(-5.184,-8.25,-5.275,1.74)
]
const right=Math.PI*.5
const put=(type,t,d,yaw=0,n=1)=>fixture(type,...bay(t,d),
  datum+(d>6.244?.003:.036),yaw-Math.atan2(axis.s,axis.c),n)
export const matiFittings=[
  put('validator',-3.671,7.22,-right),put('validator',-3.671,11.562,-right),
  put('bin',1.956,7.349),put('tree',8.053,5.509),
  put('desk',17.862,-4.618),put('board',21.579,-5.383),
  put('kiosk',14.081,-5.427),put('kiosk',12.937,-5.427),
  ...[2.871,6.918,10.866].map(t=>put('seat',t,-5.435,0,5)),
  ...[5.059,10.033,14.62].flatMap(t=>[put('seat',t,-.67,0,5),put('seat',t,-1.443,Math.PI,5)]),
  ...[24.672,28.731,32.766,36.861].map(t=>put('seat',t,-18.686,0,5)),
  ...[24.742,29.691,34.635].flatMap(t=>[put('seat',t,-7.738,0,5),put('seat',t,-8.549,Math.PI,5)]),
  put('tree',23.819,-4.999),put('tree',37.421,-4.894),
  put('cafe',33.543,4.371,Math.PI),
  ...[21.615,24.035,26.505].map(t=>put('table',t,4.283)),
  put('tree',38.562,5.116),put('tree',47.916,5.147),
  put('kiosk',49.728,-1.262,-right),put('kiosk',49.728,-2.254,-right),
  put('board',49.672,-4.276,-right),put('bin',47.972,-5.296),
  put('board',3.842,6.844),put('bin',37.644,6.817)
]

// OSM combines the floating stage, sloping connector and fixed apron
// in a single polygon. Split that ring at the measured ramp ends.
// The opening between the two parts is covered by the actual ramps.
export function splitMatiDeck(m,additions){
  if(m.id!==24619527){replaceDeck(m,1.82);return}
  const a=m.ring
  if(a.length<46)return
  const apron={...m,id:-m.id}
  replaceDeck(apron,2.823,[...a.slice(0,6),...a.slice(22)])
  replaceDeck(m,1.82,a.slice(6,22))
  additions.push(apron)
}
