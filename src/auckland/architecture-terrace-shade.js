// A shade sits over an open patio. Treat the frame as a light structure,
// separate from the house, with room to walk below the canopy.
import {structureStamp} from './architecture-plan-stamp.js'

const shades=new Map([
  // Structure, wall, along from/to, depth, top above datum, blade count,
  // optional second row of uprights measured out from the wall.
  // Continuous canopies have no blades.
  [-1106772411,[1039920808,0,1.78,7.77,4.16,2.78,0,.21]],
  [-1106772409,[1715976007,0,2.06,6.18,3.30,2.46,23,.19]],
  [-886342452,[159503219,6,9.94,15.77,3.08,2.59,29]]
])

export function terraceShade(b,m,lines,low){
  const plan=shades.get(m.id)
  if(!plan||plan[0]!==structureStamp(m.r))return
  const [,index,a,c,d,h,n,inset]=plan,e=lines[index]
  if(!e||e.w<c)return
  const w=c-a,x=e.x+e.nz*(a+c)*.5,z=e.z-e.nx*(a+c)*.5
  const top=low+h,white=0xe6e6de,silver=0xbcbfba
  b.at(x,top,z,e.yaw,()=>{
    for(const side of [-1,1]){
      const u=side*(w*.5-.095)
      b.box(side*(w*.5-.043),-.081,d*.5,.086,.162,d,white,'paint')
      for(const v of inset?[inset,d-.094]:[d-.094]){
        const y=b.ground(x+e.nz*u+e.nx*v,z-e.nx*u+e.nz*v)-top
        b.box(u,(y-.237)*.5,v,.105,-y+.022,.105,white,'paint')
        b.hit(u,v,.109,.109)
      }
    }
    for(const v of [.052,d-.053])b.box(0,-.083,v,w-.172,.166,.104,white,'paint')
    if(b.level||!n){
      b.box(0,-.068,d*.5,w-.171,.05,d-.204,n?silver:white,'paint')
      return
    }
    const step=(w-.172)/n
    for(let j=0;j<n;j++){
      const t=(j+.5-n*.5)*step
      b.at(t,-.054,d*.5,0,()=>{
        b.box(0,0,0,step*.887,.027,d-.202,silver,'metal')
        b.box(-step*.399,.012,0,.016,.032,d-.202,white,'paint')
      },0,-.294)
    }
  })
}
