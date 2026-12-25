// Project the actual near tree meshes onto a walking strip. Test the
// occupied height above the raised path, retaining higher overhangs.
import {treePacket} from '../../src/auckland/vegetation-packet.js'
import {crown} from '../../src/auckland/vegetation-growth.js'
import {profiles} from '../../src/auckland/vegetation-profiles.js'
import {fittedTree} from '../../src/auckland/forest.js'

const models=new Map(),parts=new Map()
export function clearWalk(site,t,cx,cz,nx,nz){
  const tree=fittedTree(site,t)
  const [{form,data:m}]=treePacket([tree],1)
  if(!parts.has(form))parts.set(form,crown(form,0,models,profiles[form]))
  // Sample the path grade each quarter metre. The base pavement sits
  // about .13 m above the terrain in this coordinate system.
  const ceiling=[]
  for(let i=-6;i<=6;i++)ceiling.push(site.elevation(cx-nz*i*.25,cz+nx*i*.25)+2.12)
  const ax=nx*m[0]+nz*m[2],ay=nx*m[4]+nz*m[6],az=nx*m[8]+nz*m[10]
  const bx=nx*m[2]-nz*m[0],by=nx*m[6]-nz*m[4],bz=nx*m[10]-nz*m[8]
  const u=nx*(t.x-cx)+nz*(t.z-cz),v=nx*(t.z-cz)-nz*(t.x-cx)
  for(const [mesh] of parts.get(form)){
    const p=mesh.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      if(Math.abs(u+ax*x+ay*y+az*z)>.36)continue
      const along=v+bx*x+by*y+bz*z
      if(Math.abs(along)<1.5&&m[13]+m[5]*y<ceiling[6+Math.round(4*along)])return false
    }
  }
  return true
}
