import assert from 'node:assert/strict'
import {flights,parapets,terrace,monumentPoint,obeliskSite} from '../src/auckland/maungakiekie-plan.js'
import {civic} from '../src/auckland/architecture-civic.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {toVilla} from '../src/auckland/archive.js'
import {Stream} from '../src/auckland/stream.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {landmark} from '../src/auckland/architecture-landmarks.js'
import {court,blockedCourt,signature} from '../src/auckland/architecture-signature.js'
const {area,world}=district()
area(2874,4873,380)
const path=Object.assign(Object.create(Stream.prototype),{world,marina:{},obstacles:new Map(),
  traffic:{used:false},trains:{},view:{camera:{position:{x:0,y:0,z:0}}},gardenSteps:{at:()=> -Infinity,rebuild(){}},
  stats:{compile:0},ready:[],reindex:true,groups:new Map()})
path.apply(1)
function routes(flights,monumentPoint){
  const result=[]
  function line(name,points){
    const marked=[]
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[a,b]=points[i]
      const n=Math.ceil(Math.hypot(a-x,b-z)*16)
      for(let k=0;k<n;k++)marked.push([x+(a-x)*k/n,z+(b-z)*k/n])
    }
    result.push([name,marked])
  }

  const local=(name,pts)=>line('Court '+name,pts.map(p=>monumentPoint(...p)))
  for(const d of [-.414,0,.414]){
    for(const side of [0,1]){
      const L=flights[side].map(([p,q])=>p.map((a,i)=>a+(q[i]-a)*(.5+d*.5)))
      const a=L[0],b=L[1]
      const start=a.map((x,i)=>x+6*(x-b[i]))
      const end=L.at(-1),s=side?1:-1
      local((side?'east ':'west ')+d,[start,...L,[end[0],-17.341+d],[s*5.74,-17.341+d],
        [s*(4.994+d),-13.64],[s*(4.994+d),-6.387]])
    }
  }
  local('north',[[-6.115,-16.028],[-4.35,-15.54],[0,-15.393],[4.35,-15.54],[6.19,-16.028]])
  local('rear',[[-4.612,-6.89],[-4.856,-4.28],[-4.617,0],[-4.82,4.22],[-4.773,5.41],
    [-3.212,7.423],[0,8.437],[3.212,7.423],[4.773,5.41],[4.82,4.22],[4.617,0],[4.856,-4.28],[4.612,-6.89]])
  return result
}
const eye=path.view.camera.position
let count=0,highest=0
for(const [name,points]of routes(flights,monumentPoint)){
  for(const series of [points,points.slice().reverse()]){
    let previous=null
    for(const [x,z]of series){
      const [u,v]=toVilla(x,z),y=path.floor(u,v,previous)
      const step=Math.abs(y-(previous??y))
      assert(!path.blocked(u,v,previous)&&step<.2,String([name,x,z,step]))
      highest=Math.max(highest,step)
      previous=y
      eye.x=u;eye.z=v;eye.y=y+1.67
      count++
    }
  }
}
assert(highest<.162)
const m=world.houses(2875,4871,61).find(m=>m.id===3969914)

assert(m)
assert.equal(court(2877,4861),obeliskSite.top)
assert.equal(court(2888,4894),null)
for(const p of [[0,0],[0,-10],[-2.9,-2.4],[5.77,.03],[0,10.02]]){
  assert(blockedCourt(...monumentPoint(...p)))
}
// Outside the surveyed north-west buttress but inside the old proxy.
assert(!blockedCourt(...monumentPoint(-3.5,-3.1)))
for(const {p,q}of parapets){
  assert(blockedCourt(...monumentPoint((p[0]+q[0])*.5,(p[1]+q[1])*.5)))
}

// Compare the far silhouette with the shaft in the civic worker.
// Both references use the same NZVD placement and face orientation.
let probes=0,clear=Infinity
const sizes=[]
for(const level of [0,1,2,3]){
  const b=new District(world,2820,4800,120,level,1)
  const far=new District(world,2820,4800,120,level,1)
  signature(far,landmark(m.x,m.z,m.id),179.9)
  assert(civic(b,m,[],[],179.9))
  const shaft=far.batches.get('paint').p
  assert(shaft.length>90)
  assert.deepEqual(b.batches.get('paint').p.slice(0,shaft.length),shaft)
  assert(Math.abs(Math.max(...shaft.filter((_,j)=>j%3===1))-obeliskSite.top-30.8)<.0001)
  let triangles=0
  for(const [id,g]of b.batches){
    triangles+=g.i.length/3
    assert([g.p,g.n,g.c,g.u,g.i].every(a=>a.every(Number.isFinite)),id)
  }
  sizes.push(triangles)
  assert(triangles<(level<2?25000:4500))
  const mesh=b.batches.get('aggregate')
  let min=Infinity,rays=0
  for(const q of terrace){
    const [a,d,e,c]=q.points
    const sample=(l,r)=>{
      const [u,v]=a.map((v,i)=>(v*(1-l)+d[i]*l)*(1-r)+(c[i]*(1-l)+e[i]*l)*r)
      const [x,z]=monumentPoint(u,v)
      assert(Math.abs(court(x,z)-q.y)<.001)
      min=Math.min(min,q.y-groundAt(b,x,z)-.132)
      probes++
    }
    for(let j=1;j<=5;j++)for(let k=1;k<=5;k++)sample(j/6,k/6)
  }
  for(let i=0;i<mesh.i.length;i+=3){
    const [a,d,e]=mesh.i.slice(i,i+3).map(j=>mesh.p.slice(j*3,j*3+3))
    const normal=(d[2]-a[2])*(e[0]-a[0])-(d[0]-a[0])*(e[2]-a[2])
    if(normal<.006||a[1]!==d[1]||d[1]!==e[1])continue
    if(a[1]>obeliskSite.top+.0001||a[1]<179.43)continue
    const x=(a[0]+d[0]+e[0])/3+b.ox,z=(a[2]+d[2]+e[2])/3+b.oz
    const y=court(x,z)
    if(y!=null&&!blockedCourt(x,z,.01)){
      assert(Math.abs(y-a[1])<.001,String([x,z,y,a[1]]))
      rays++
    }
  }
  assert(rays>=100)
  clear=Math.min(clear,min)
}
assert(clear>.1)
console.log('Maungakiekie',count,'walk samples,',probes,'court probes, triangles',sizes,
  'clearance',clear.toFixed(3),'m, peak step',highest.toFixed(3),'m')
