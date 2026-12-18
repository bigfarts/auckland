// Street-level visual checks along Dominion Road, February 2019.
// KartaView photos 363639457/459/461/463/465/473 and 359426849/853/857.
// Heights and radii are surveyed. Low clipped trees and garden
// outlines beneath the main crowns are estimates.
import {hash} from './world.js'
const trees=[
  [-165.5,2992.5,'broad'],
  [-169.5,3009.5,'cedar',0],
  [-203.5,3019.5,'broad'],
  [-205.5,3031.5,'coast',2.213,{h:15.46,rx:10.47,rz:10.16}],
  [-181.5,3054.5,'lime'],
  [-205.5,3141.5,'norfolk',.353]
]
export function edenTree(t){
  if(t.x< -206||t.x> -164||t.z<2992||t.z>3142)return
  for(const [x,z,form,yaw,size] of trees){
    if(t.x===x&&t.z===z)return {...t,...size,form,yaw,tagged:true,reference:true}
  }
}

// Distance along the street, then distance east of its centre line.
const originX=-179.746,originZ=3000.585,tx=-.271214,tz=.962519
const point=(s,d)=>[originX+s*tx+d*tz,originZ+s*tz-d*tx]
const low=[
  [-34.741,13.001,'ti',3.847,1.467],
  [-18.39,11.536,'ti',4.093,1.526],
  [-15.726,12.547,'topiary',2.651,1.217],
  [-6.89,11.433,'shrub',3.492,1.606],
  [1.304,11.463,'shrub',2.716,1.472],
  [9.614,12.14,'topiary',3.168,1.416],
  [14.106,12.241,'topiary',3.622,1.596],
  [16.917,12.437,'topiary',3.417,1.474],
  [19.716,12.2,'topiary',3.766,1.661],
  [27.048,12.929,'topiary',3.483,1.493],
  [31.249,12.645,'verge',5.286,3.034],
  [34.616,14.468,'ti',4.109,1.217],
  [38.317,13.912,'shrub',3.297,2.131],
  [42.712,13.002,'broad',6.471,3.453],
  [46.365,12.691,'shrub',3.131,1.771]
].map(([s,d,form,h,r])=>{
  const [x,z]=point(s,d)
  return {x,z,h,rx:r,rz:r,form,kind:0,tagged:true,reference:true,inferred:true,
    key:hash(x,z,16814),light:8,grove:false,dx:0,dz:0}
})
// In CL2_BA31_2024_1000_4150 the paired pōhutukawa at St Alban's
// have a continuous roof of foliage. Only the northern peak survives
// downsampling. Fit both spreads to the upper returns in metre cells.
// The southern base is estimated from the median of the 41 lower
// vegetation returns beneath the crown. Its offset is towards the peak.
const front=[...low,{
  x:-203.73,z:3041.81,measuredTop:68.41,h:13.98,rx:9.93,rz:9.32,
  dx:-.43,dz:-2.19,yaw:4.176,kind:2,form:'rock',tagged:true,reference:true,
  light:9,grove:false,key:hash(-203.73,3041.81,16814)
}]
export function* edenGarden(b,r){
  if(Math.abs(b.cx-originX)>r+52||Math.abs(b.cz-originZ)>r+55)return
  for(const t of front)if(t.x>=b.cx-r&&t.z>=b.cz-r&&t.x<b.cx+r&&t.z<b.cz+r)yield t
}
