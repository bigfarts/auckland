// The former terrace outline and OSM tower refer to the same building.
// Retain the terrace ID. Fit the diagonal wings on their own axes,
// independent of the rectangular tennis and pool decks.
import {apartmentSite} from './architecture-apartment-site.js'

export const centre=[-3.776,11.984],wall=14.067,brow=15.023
export const first=36.658,rise=2.89749,pent=80.548,top=89.282,deck=28.056
export const hall=23.264,courtEnd=36.123,north=-8.008,poolBack=-9.146,poolFront=1.503,west=-43.172
export const inner=3.523,outer=6.458,bevel=9.032

// t follows the façade left to right as viewed from outside.
export function facePoint(side,t,n){
  const u=(n-t)*Math.SQRT1_2,v=(-n-t)*Math.SQRT1_2
  const [x,z]=[[u,v],[v,-u],[-u,-v],[-v,u]][side]
  return [centre[0]+x,centre[1]+z]
}
function repeat(profile){
  return [0,1,2,3].flatMap(side=>profile.map(p=>facePoint(side,...p)))
}
const flank=[[inner,brow],[outer,brow],[outer,wall]]
const opposite=flank.map(([x,y])=>[-x,y]).reverse()
export const lower=repeat([[-wall,wall],...opposite,...flank])
export const upper=repeat([[-bevel,brow],[bevel,brow]])
export const roof=repeat([[-10.986,12.632],[-6.969,12.632],[-6.969,14.198],[6.969,14.198],
  [6.969,12.632],[10.986,12.632]])
export const plant=[[-8.709,9.239],[8.75,9.239],[8.75,-8.764],[3.841,-8.764],
  [3.841,-5.237],[-6.343,-5.237],[-6.343,-8.764],[-8.709,-8.764]].map(p=>facePoint(0,...p))

const street=(side,points)=>points.map(p=>facePoint(side,...p))
const rear=-17.809
const sin=Math.SQRT1_2
const last=(centre[1]+wall*sin-hall)/sin
export const block=[
  [west,poolBack],[west,poolFront],[-19.307,poolFront],
  ...street(1,flank),...street(2,[[-wall,wall],...opposite,...flank]),
  ...street(3,[[-wall,wall],...opposite,[last,wall]]),
  [courtEnd,hall],[courtEnd,north],[centre[0],north],[centre[0],poolBack]
]
export const basin=[[west,poolBack],[west,poolFront],[rear,poolFront],[rear,poolBack]]
export const link=[[rear,poolBack],[rear,poolFront],facePoint(1,inner,brow),centre,[centre[0],poolBack]]

export const spencer=apartmentSite({
  i:1,j:-7,axis:[2020.6,-7291.85,-31.92*Math.PI/180],stamp:1473950413,
  routes:[[625074868,1494438878],[840886741,1309294304],[1058445561,3314900336],
    [1058445564,932710861],[1058445577,4203088195]],
  surfaces:[[4,1769408692],[12,252510234]],
  retain:true,sky:[491614590,3820210,27482413],counts:[118895,155991],
  former:[[3820210,129787739,4217042231,null]],
  units:[{
    id:3820210,name:'Spencer on Byron',base:19,eave:deck,peak:91.598,tone:0xd6cdbf,levels:22,
    trace:block,tiers:[[40.741,lower],[pent,upper],[top,roof],[91.598,plant],[29.65,basin],[30.895,link]],
    walks:[
      [[-43.394,1.146],[-43.394,25.168],[-27.986,25.168],[-27.63,36.333],[-3.7,36.333],
        [-3.7,30.895],[-19.15,15.367],[-19.15,1.146]],
      [[-4,30.829],[-4,36.333],[27.72,36.333],[27.72,33.66],[42.792,33.66],
        [42.792,8.114],[43.564,8.114],[43.564,-7.746],[35.909,-8.129],[35.909,22.847],[3.885,22.847]]
    ]
  }]
})

// Project the aerial bay centres onto the two rows beside the raised
// western strip and the short run against the east wall. End the final
// run before the turning path and leave gaps of uncertain width open.
const {id,approach}=spencer.units[0],angle=spencer.axis[2]
for(const [u,lo,hi,n,sign] of [[-37.382,12.111,20.349,3,1],[-30.93,3.951,9.047,2,-1],
  [-30.93,12.787,20.204,3,-1],[40.836,-2.75,4.752,3,-1]]){
  const width=(hi-lo)/n
  for(let k=0;k<n;k++){
    const [x,z]=spencer.point(u,lo+(k+.5)*width)
    approach.stalls.push({x,z,tx:sign*Math.cos(angle),tz:sign*Math.sin(angle),width,depth:4.833,
      id,index:approach.stalls.length})
  }
}
