import {edges} from './roofs.js'
import {podium} from './architecture-campbell-mass.js'

const faces=edges(podium)
export function campbellDoors(world){
  return [7,9].map((i,k)=>{
    const e=faces[i],w=1.574,t=(k?.09:-.151)*e.w
    const {nx,nz}=e,x=e.cx+t*nz,z=e.cz-t*nx
    let grade=-Infinity
    for(const u of [-.61,0,.61]){
      const a=x+.27*nx+u*nz,c=z+.27*nz-u*nx
      const y=world.terrain(a,c)
      grade=Math.max(grade,world.motorways?.cut(a,c,y)??y)
    }
    return {e,t,w,width:w,x,z,nx,nz,grade}
  })
}
