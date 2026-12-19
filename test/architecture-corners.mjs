// node test/architecture-corners.mjs
// Look for a clear line into the house at the sawn ends of street-facing
// weatherboards. Check both partial storeys on hills and attached houses.
import assert from 'node:assert/strict'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {corners,edges} from '../src/auckland/roofs.js'

const {area,world}=district()
const sites=[
  // Survey ID, corner in regional metres, probe height (NZVD).
  [3986861,-113.8,836.2,70.194],        // Brisbane Street
  [3835655,-38,-3501.4,21.8698],       // Princes Street
  [3978786,-127.9,-119.9,49.6111],     // Picton Street
  [3829467,-3243.3,-4727.1,42.294],    // Mappin Place
  [4209953,15971.1,22792.4,9.1066],    // Gills Avenue
  [4096762,14030.9,8741.2,18.9608],    // Terraces
  [-153243518499,-12214.5,-7523.5,22.3499],
  [3982543,8063.3,980.8,34.025]        // John Rymer Place
]

const A=new Vector3(),B=new Vector3(),C=new Vector3(),hit=new Vector3()
let probes=0
const gaps=[]
for(const [id,x,z,y] of sites){
  area(x,z,215)
  const m=[...world.houses(x,z,1,true)].find(m=>m.id===id)
  assert(m,'Missing building '+id)
  const walls=edges(corners(m.r[1],m.s))
  const idx=walls.findIndex(e=>Math.hypot(e.u-x,e.v-z)<.002)
  assert(idx>=0,'Missing corner '+id)
  const a=walls[idx],c=walls[(idx+1)%walls.length]
  const b=new District(world,m.x-.01,m.z-.01,.02,0,1)
  homes(b)
  const {parts}=b.finish()
  const turn=Math.atan2(c.nx*a.nz-c.nz*a.nx,a.nx*c.nx+a.nz*c.nz)
  const rays=[]
  for(const k of [.452,.753]){
    const angle=Math.atan2(a.nx,a.nz)+turn*k
    const nx=Math.sin(angle),nz=Math.cos(angle)
    for(const h of [y-.234,y,y+.372]){
      // Aim across a 52 mm strip straddling the join. Include neither
      // the opposite wall nor transparent contact shadows.
      for(let j=-20;j<=6;j++){
        const u=j*.002+.0005
        const origin=new Vector3(x-b.ox+nx*.431+nz*u,h,z-b.oz+nz*.431-nx*u)
        rays.push(new Ray(origin,new Vector3(-nx,0,-nz)))
      }
    }
  }
  probes+=rays.length
  for(const {id:surface,p,i} of parts){
    if(surface==='archRecess')continue
    for(let j=0;j<i.length&&rays.length;j+=3){
      A.fromArray(p,i[j]*3)
      B.fromArray(p,i[j+1]*3)
      C.fromArray(p,i[j+2]*3)
      if(Math.min(A.y,B.y,C.y)>y+.372||Math.max(A.y,B.y,C.y)<y-.234)continue
      for(let k=rays.length-1;k>=0;k--){
        const ray=rays[k]
        if(ray.intersectTriangle(A,B,C,true,hit)&&hit.distanceTo(ray.origin)<.747)rays.splice(k,1)
      }
    }
  }
  if(rays.length)gaps.push([id,rays.length])
}
assert.deepEqual(gaps,[],'Open seam at a corner')
console.log({buildings:sites.length,probes})
