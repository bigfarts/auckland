// Probe the same world coordinates in the three walking light grids.
// Each location is on a public pavement below an overhang. The earlier
// full-height footprint made all four measurements opaque.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {lightGrid} from '../src/auckland/light-grid.js'
import {parameters} from '../src/auckland/sky-samples.js'
import {shopLight} from '../src/auckland/architecture-shop-light.js'
import {retailWalk,insideArcade} from '../src/auckland/architecture-walk.js'
import {owner} from '../scripts/auckland/roof-halls-mesh.mjs'

// Building, edge, sheet, east, south, distance to shopfront, measured canopy.
const sites=[
  [3978712,0,'-1_0',-207.19983,6.61613,2.754,1],
  [3977988,1,'-1_0',-598.67463,515.43225,2.511,0],
  [3938678,5,'3_2',4172.18854,2731.87071,2.282,0],
  [4007729,17,'0_1',65.42821,2088.52521,2.282,1],
  [4012417,8,'0_2',923.03325,3287.60734,2.282,0],
  [3954238,1,'1_1',2373.45811,1882.8898,2.282,0],
  [3922247,3,'0_0',672.76677,125.67346,2.214,1],
  [4156214,2,'7_10',9587.20883,12602.21901,2.484,1],
  [2626679,1,'-15_-8',-17099.44496,-9139.97298,2.484,1],
  [3957170,0,'2_6',3091.73083,7635.16418,2.484,1],
  [4037068,0,'3_3',3929.98438,3868.17354,2.282,0],
  [3952662,1,'-1_1',-620.00773,1732.50585,2.484,1],
  [3922225,3,'0_0',909.46641,81.94937,2.282,0],
  [4104160,13,'6_7',8033.33139,9586.97604,2.282,0],
  [4015260,2,'2_-1',2649.46781,-199.3573,2.282,0],
  [3720275,0,'-7_-7',-7803.05727,-7495.56739,2.484,1],
  [3973274,1,'1_-1',1316.65404,-997.43066,2.282,0],
  [3926746,3,'0_0',948.84021,747.76127,2.484,1],
  [3926419,15,'0_1',1096.97198,1253.9535,2.282,0],
  [3956798,7,'-3_3',-2764.85931,4784.66317,2.282,0]
]
const {area,get,world}=district()
let checks=0
for(const [id,edge,key,x,z,d,measured] of sites){
  area(x,z,195)
  const s=get(key),m=owner(s,s.b.find(r=>r[0]===id))
  const shop=shopLight(m,world),walk=retailWalk(m,world)
  const e=walk.lines[edge]
  const grade=new District(world,x-30,z-30,60,0,2).ground(x,z)
  assert(insideArcade(m,x,z,.18,world))
  assert.equal(+!!shop.canopies,measured)
  const ceiling=measured?shop.canopies.find(q=>q.path[0]===e.x&&q.path[1]===e.z).base:shop.underside
  assert(ceiling-grade>2.24)
  for(const quality of [0,1,2]){
    const options={...parameters[quality],quality}
    const {n,h,spacing:step}=options
    // Centre a voxel on the exact point at each spacing.
    const data=new Uint32Array(n*n*h)
    const centre={x:x-step*.5,z:z-step*.5,y:grade}
    const {x0,z0,y0}=lightGrid(world,data,options,false,centre)
    const opacity=(x,z,y)=>{
      const i=Math.floor((x-x0)/step),j=Math.floor((z-z0)/step),k=Math.floor((y-y0)/step)
      return data[i+n*(j+n*k)]>>>24
    }
    const reach=d+step*.91
    assert.equal(opacity(x,z,grade+1.5),0,'Blocked pavement '+id)
    assert.equal(opacity(x-e.nx*reach,z-e.nz*reach,grade+1.5),253,'Missing shop wall '+id)
    assert.equal(opacity(x,z,ceiling+.002),253,'Missing soffit '+id)
    assert.equal(opacity(x,z,grade-step*.9),255,'Missing pavement '+id)
    checks+=4
  }
}
console.log({frontages:sites.length,checks})
