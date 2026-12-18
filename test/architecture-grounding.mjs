// Exercise the actual wall meshes where terrain turns between columns.
// Wall samples are in NZTM metres relative to the city's map origin.
import assert from 'node:assert/strict'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {District} from '../src/auckland/batch.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {homes} from '../src/auckland/homes.js'
import {district} from './district.mjs'

const {world,area}=district()
const walls=[
  [3987996,7249.9,604.726923,-.369336,.929296],       // Kepa Road
  [3987701,-851.123404,1225.829787,-.948683,.316228], // Kingsland
  [3919046,848.912162,-629.122973,-.336074,.941836],
  [3919475,1313.605556,642.161111,-.802043,-.597266], // Grafton
  [4014415,-4124.015152,2756.212121,.987382,.158354],
  [-489564821,1808.20625,-1114.945833,-.931525,-.363678],
  [3735352,-8468.948649,8817.048649,.067075,.997748],
  [3972958,1859.734783,-644.963043,.714562,-.699572] // surveyed gable
]
// Each pair brackets the low and high ends of a row of display panes.
const shops=[
  [3919922,1189.85456,37.18031,-.65189,.75832,1195.21953,41.79231],
  [3973040,1469.79862,-626.24416,-.95129,-.30829,1468.71099,-622.88806],
  [4010818,818.97072,959.7503,.25096,-.968,824.08459,961.07612],
  [4015163,2791.06145,17.10547,-.88379,.46789,2795.24782,25.01307],
  [-351602436,-2057.6515,-4858.22871,.96122,.27579,-2057.78637,-4857.75864],
  [3972438,1492.09798,-766.37257,.36751,-.93002,1498.9015,-763.68408]
]
const stats={sites:0,meshes:0,contacts:0,triangles:0}
const A=new Vector3(),B=new Vector3(),C=new Vector3(),point=new Vector3()
const gaps=[]
function check([id,x,z,nx,nz,u,v]){
  area(x,z,300)
  const m=[...world.houses(x,z,118,true)].find(s=>s.id===id)
  assert(m,'Missing wall '+id)
  const shop=u!=null
  stats.sites++
  for(let level=0;level<=(shop?1:2);level++){
    // Build just this outline, with its real neighbourhood still loaded.
    const b=new District(world,m.x-.005,m.z-.005,.01,level,1)
    homes(b)
    const {parts}=b.finish()
    stats.meshes++
    const probes=[]
    for(const [px,pz]of shop?[[x,z],[u,v]]:[[x,z]]){
      const bed=groundAt(b,px,pz)+.132
      for(const lift of shop?[.015]:[.016,.089]){
        const origin=new Vector3(px-b.ox+nx*.092,bed+lift,pz-b.oz+nz*.092)
        probes.push(new Ray(origin,new Vector3(-nx,0,-nz)))
        stats.contacts++
      }
    }
    for(const {p,i,id:name} of parts){
      stats.triangles+=i.length/3
      assert(p.every(Number.isFinite)&&i.every(j=>j<p.length/3))
      if(!probes.length||name==='archRecess'||shop&&name!=='paint')continue
      for(let j=0;j<i.length&&probes.length;j+=3){
        A.fromArray(p,i[j]*3)
        B.fromArray(p,i[j+1]*3)
        C.fromArray(p,i[j+2]*3)
        for(let k=probes.length-1;k>=0;k--){
          const ray=probes[k]
          if(!ray.intersectTriangle(A,B,C,false,point))continue
          // A recessed shell or another building behind the opening
          // must not count as a base on the actual plane of the wall.
          if(Math.abs(point.distanceTo(ray.origin)-.092)<(shop?.004:.019))probes.splice(k,1)
        }
      }
    }
    for(const ray of probes)gaps.push([id,level,...ray.origin.toArray().map(x=>+x.toFixed(3))])
  }
}
for(const sample of [...walls,...shops])check(sample)
assert.deepEqual(gaps,[],'Air under a wall or exposed glass at grade')
console.log(stats)
