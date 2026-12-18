// The evergreen screen is too narrow for the 1 m crown extraction.
// Stations and spacing are taken from the 75 mm LINZ orthophoto.
// NZVD heights are from the nearest discrete first-return maxima.
// Exact cultivar, colour and crown spread are approximations.
import {hash,jitterSeed} from './world.js'
import {kiwi,kiwiPoint,kiwiGrade} from './architecture-kiwi-plan.js'
const cypress=[
  [1.22,66.42],[2.87,67.41],[5.09,67.57],[7.28,67.08],
  [9.29,67.16],[12.15,66.92],[14.46,65.99],[17.22,65.91],
  [20.33,66.04],[22.17,64.71],[24.41,65.97],[26.32,65.31],
  [28.54,63.44],[30.56,65.33],[33.27,62.37],[35.56,59.21]
].map(([u,top])=>{
  const v=-17.612+.0021*u
  const [x,z]=kiwiPoint(u,v)
  const key=hash(x,z,52160),rnd=jitterSeed(key),y=kiwiGrade(u,v)+.041
  const h=top-y,rx=rnd(.636,.832)*Math.min(1,.21*h),rz=rx*rnd(.811,.947)
  return {x,z,y,top,h,rx,rz,key,form:'cypress',kind:3,reference:true,deck:true,grate:true,
    yaw:kiwi.yaw+Math.PI*(key%2)+rnd(-.406,.411),light:rnd(7.742,9.871),hue:[.853,.919,.878],
    dx:rnd(-.158,.173),dz:rnd(-.108,.106)}
})
export function* kiwiCanopy(site,r){
  const {cx,cz}=site.block
  if(Math.abs(cx-1005)>r+19||Math.abs(cz-27)>r+9)return
  for(const row of cypress){
    const {x,z}=row
    if(x<cx-r||x>=cx+r||z<cz-r||z>=cz+r)continue
    const plant={...row}
    site.reserve(plant)
    yield plant
  }
}
