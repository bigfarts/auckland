// Run with node test/public-buildings.mjs. Verify the measured public
// shells, door sides and grade transitions in the application collision
// code, including all six treads at Remuera Library.
import assert from 'node:assert/strict'
import {Vector3,Ray} from '../vendor/three/three.module.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla,home} from '../src/auckland/archive.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {publicShell} from '../src/auckland/architecture-public-data.js'
import {publicPlan} from '../src/auckland/architecture-public-plan.js'
import {publicBuilding} from '../src/auckland/architecture-public.js'
import {lorne} from '../src/auckland/architecture-public-lorne.js'
import {waitakere,westDoor} from '../src/auckland/architecture-public-waitakere-lane.js'
import {remuera,eden,edenRamp,fireSteps,birkenhead,panmure,publicFloor,stepLevel,stepEdge} from '../src/auckland/architecture-public-walk.js'
import {dwelling} from '../src/auckland/architecture-front.js'
import {retailWalk,insideArcade} from '../src/auckland/architecture-walk.js'

const {world,area}=district()
const stream=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},gardenSteps:{at:()=>-Infinity},obstacles:new Map()})
const cases=[
  [3802826,4310.56,-2719.57,'library'],
  [3693794,-8686.43,-1792.68,'hall'],
  [3998352,4424.58,2805.16,'library'],
  [3871879,-1989.37,-4881.72,'library'],
  [3972547,1388.08,-520.59,'library'],
  [3926643,9246.056,4839.298,'library'],
  [3674224,-10427.361,2299.861,'library'],
  [3961682,-679.76,-730.04,'hall'],
  [3967528,-285.67,3247.28,'hall'],
  [3989897,-972.49,848.39,'station'],
  [4012643,988.44,2893.78,'chapel'],
  [3732912,-9268.59,-2177.53,'recreation'],
  [3801973,4144.13,-2939.28,'hall'],
  [4235707,12167.29,18559.46,'recreation'],
  [4006376,548.27,2121.59,'recreation'],
  [4213230,16812.92,23910,'hall'],
  [3721831,-8822.62,289.19,'station'],
  [3910090,-922.96,-5170.91,'chapel'],
]
const totals=[0,0,0]
function steps(b,id){
  const station=id===3989897,birk=id===birkenhead.id,central=id===lorne.id
  const triangles=new Map()
  const tile=x=>Math.floor(x/2)
  for(const [id,{p,i}] of b.batches){
    if(id==='archRecess')continue
    const point=j=>new Vector3(p[j*3]+b.ox,p[j*3+1],p[j*3+2]+b.oz)
    for(let k=0;k<i.length;k+=3){
      const tri=[point(i[k]),point(i[k+1]),point(i[k+2])]
      if(tri.every(v=>v.y>=(central?20.221:station?43.883:96.91)))continue
      const xx=tri.map(p=>tile(p.x)),zz=tri.map(p=>tile(p.z))
      for(let x=Math.min(...xx);x<=Math.max(...xx);x++)for(let z=Math.min(...zz);z<=Math.max(...zz);z++){
        const cell=x*100000+z
        if(!triangles.has(cell))triangles.set(cell,[])
        triangles.get(cell).push(tri)
      }
    }
  }
  const at=(a,u,v)=>[a.x+u*a.c-v*a.s,a.z+u*a.s+v*a.c]
  const ray=new Ray(),hit=new Vector3()
  const routes=id===waitakere.id?[
    [westDoor,[[0,11.736],[0,-4.814]]],
    [waitakere,[[-13.5,1.236],[25.64,1.236],[40.329,6.873],[59.419,13.778]]],
    [waitakere,[[-13.5,1.826],[25.64,1.826]]],
  ]:id===panmure.id?[
    [panmure,[[-.534,8.31],[-.534,-2.915]]],
    [panmure,[[1.614,8.314],[1.614,.337],[.214,-1.621],[.214,-2.919]]],
    [panmure,[[11.7,-.918],[2.178,-.918],[.056,-2.88]]]
  ]:central?[
    [lorne,[[20.529,12.233],[20.529,-1.53]]],
    [lorne,[[-14.871,12.481],[-14.871,-1.327]]],
    [lorne,[[-39,1.91],[46,1.91]]]
  ]:birk?[[birkenhead,[[birkenhead.door,6.74],[birkenhead.door,-1.387]]]]
    :station?[[fireSteps,[[fireSteps.u,3.71],[fireSteps.u,.32]]]]:[
    [eden,[[0,3],[0,.285]]],
    [edenRamp,[[0,4.1],[0,.649]]],
    [edenRamp,[[-12,.767],[-.382,.767],[0,.672]]]
  ]
  for(const [a,route] of routes){
    for(const reverse of [true,false]){
      let prior=null
      const path=reverse?[...route].reverse():route
      for(let i=1;i<path.length;i++){
        const [u,v]=path[i-1],[U,V]=path[i]
        const n=Math.ceil(Math.hypot(U-u,V-v)/.067)
        for(let j=0;j<=n;j++){
          const [x,z]=at(a,u+(U-u)*j/n,v+(V-v)*j/n)
          const [X,Z]=toVilla(x,z),floor=stream.floor(X,Z,prior)
          assert(!stream.blocked(X,Z,prior),'blocked '+x+','+z)
          if(prior!=null)assert(Math.abs(floor-prior)<.17,'step '+x+','+z)
          prior=floor
          const support=publicFloor(x,z)
          if(support==null)continue
          if(central){
            const bed=(x-lorne.x)*-lorne.s+(z-lorne.z)*lorne.c<.328?-Infinity:world.terrain(x,z)+.132
            assert(Math.abs(floor+home.alt-Math.max(bed,support))<1e-5,'shared paving at '+x+','+z)
            if(bed>support)continue
          }
          ray.origin.set(x,support+.18,z);ray.direction.set(0,-1,0)
          const cell=triangles.get(tile(x)*100000+tile(z))||[]
          assert(cell.some(t=>ray.intersectTriangle(...t,false,hit)&&Math.abs(hit.y-support)<.021),
            'ground support '+x+','+z)
          ray.direction.set(0,1,0)
          assert(!cell.some(t=>ray.intersectTriangle(...t,false,hit)&&hit.y-support<1.873),
            'headroom '+x+','+z)
        }
      }
    }
  }
}
function portico(b){
  const a=remuera
  const at=(u,v)=>[a.x+u*a.c-v*a.s,a.z+u*a.s+v*a.c]
  const tris=[]
  for(const [id,{p,i}] of b.batches){
    if(id==='archRecess')continue
    const point=j=>new Vector3(p[j*3]+b.ox,p[j*3+1],p[j*3+2]+b.oz)
    for(let k=0;k<i.length;k+=3){
      const pts=[point(i[k]),point(i[k+1]),point(i[k+2])]
      if(pts.some(p=>Math.hypot(p.x-a.x,p.z-a.z)<6.6))tris.push(pts)
    }
  }
  const ray=new Ray(),hit=new Vector3()
  for(const sign of [-1,1]){
    let prev=null
    for(let i=0;i<=120;i++){
      const v=sign<0?4.86-i*.05:i*.05-1.14
      const [x,z]=at(0,v),[u,w]=toVilla(x,z)
      const y=stream.floor(u,w,prev)
      if(prev!==null)assert(Math.abs(y-prev)<.16,'riser at '+v)
      assert(!stream.blocked(u,w,prev),'blocked at '+v)
      prev=y
      if(publicFloor(x,z)==null)continue
      assert(Math.abs(y+home.alt-publicFloor(x,z))<1e-4)
      ray.origin.set(x,y+home.alt+.12,z)
      ray.direction.set(0,-1,0)
      assert(tris.some(tri=>ray.intersectTriangle(...tri,false,hit)&&Math.abs(hit.y-y-home.alt)<.021),
        'floor has no tread at '+v)
      ray.direction.set(0,1,0)
      assert(!tris.some(tri=>ray.intersectTriangle(...tri,false,hit)&&hit.y-y-home.alt<1.915),
        'obstruction at '+v)
    }
  }
  for(let i=1;i<=a.stairs;i++){
    assert.equal(publicFloor(...at(.8,stepEdge(i)-a.going*.5)),stepLevel(i))
  }
  assert(stream.blocked(...toVilla(...at(a.columns,-.157)).slice(0,2)))
  assert(stream.blocked(...toVilla(...at(.15,a.back-.16)).slice(0,2)))
  assert.equal(publicFloor(...at(5,1)),null)
}
for(const [id,x,z,use] of cases){
  area(x,z,146)
  const m=Array.from(world.houses(x,z,82)).find(m=>m.id===id)
  assert(m,String(id))
  assert.equal(publicShell(m.r)[0],use)
  assert(!dwelling(m.r))
  const walk=retailWalk(m,world),low=m.r[2]*.1
  let first
  for(const level of [0,1,2]){
    const outline=corners(m.r[1],m.s),lines=edges(outline)
    const b=new District(world,120*Math.floor(x/120),120*Math.floor(z/120),120,level,1)
    const {door,name}=publicPlan(b,m,walk.lines||lines,walk)
    assert(door,name)
    const side=[door.i,door.t,door.x,door.z]
    if(!first)first=side
    assert.deepEqual(side,first)
    assert(!world.blocked(door.x,door.z,.22,n=>!insideArcade(n,door.x,door.z,.22,world)),name)
    assert(publicBuilding(b,m,outline,lines,low),name)
    if(!level)assert(b.labels.length>0,name)
    for(const [key,part] of b.batches){
      totals[level]+=part.i.length/3
      for(const k of ['p','u','c','n'])assert(part[k].every(Number.isFinite),id+' '+key+' '+k)
    }
    if(!level&&id===remuera.id)portico(b)
    if(!level&&[eden.id,3989897,birkenhead.id,lorne.id,panmure.id,waitakere.id].includes(id))steps(b,id)
  }
}
console.log(cases.length,'public building plans, entry and portico checks passed',totals)
