// Verify the split building outlines on every detail level. A positive
// material test is insufficient in a covered passage. Cast across all
// opaque and glazed triangles between shoe height and the walking eye.
import assert from 'node:assert/strict'
import {Vector3,Ray} from '../vendor/three/three.module.js'
import {District} from '../src/auckland/batch.js'
import {district} from './district.mjs'
import {blocks} from '../src/auckland/outlook-build.js'
import {pathBounds} from '../src/auckland/world.js'
import {universityFloor,universityArcade,universityBuilding,universityBlocked} from '../src/auckland/university.js'
import {generalId,commonsId,symondsPillars,libraryAxes,commonsAxes} from '../src/auckland/university-library-plan.js'
import {sailHeight} from '../src/auckland/university-library-sail.js'

const {world,get,area}=district()
area(1739,-500,241)
const sheet=get('1_-1')
const houses=sheet.b.filter(r=>[generalId,commonsId].includes(r[0]))
assert.equal(houses.length,2)
const skyline=blocks([[1,-1,houses]])
assert(skyline.position.every(Number.isFinite))
assert(skyline.index.length>3000)
const key=(x,z)=>Math.floor(x/2)*65536+Math.floor(z/2)
const bins=new Map()
const where=(x,z)=>bins.get(key(x,z))??[]
const coord=(axes,u,v)=>{
  const [x,z,t]=axes,c=Math.cos(t),s=Math.sin(t)
  return [x+c*u-s*v,z+s*u+c*v]
}
const library=(x,z)=>coord(libraryAxes,x,z)
const commons=(x,z)=>coord(commonsAxes,x,z)
const total=[]
let labels=0,lights=0
for(let level=0;level<3;level++){
  const b=new District(world,1680,-600,120,level,1)
  for(const r of houses){
    const m={...pathBounds(r[1],.1,sheet.x,sheet.z),id:r[0],r,s:sheet}
    assert(universityBuilding(b,m))
  }
  let triangles=0
  for(const part of b.finish().parts){
    const {p,i,n,u,c,id}=part
    for(const a of [p,n,u,c])assert(a.every(Number.isFinite),id)
    assert(i.every(j=>j<p.length/3),id)
    triangles+=i.length/3
    if(level)continue
    const point=j=>new Vector3(p[j*3]+b.ox,p[j*3+1],p[j*3+2]+b.oz)
    for(let j=0;j<i.length;j+=3){
      const a=point(i[j]),d=point(i[j+1]),e=point(i[j+2])
      const low=a.clone().min(d).min(e)
      if(low.y>48.7)continue
      const high=a.clone().max(d).max(e)
      const tri={a,d,e,id,low,high}
      for(let k=Math.floor((low.x-.124)/2);k<=(high.x+.124)/2;k++)
        for(let v=Math.floor((low.z-.124)/2);v<=(high.z+.124)/2;v++){
          const bucket=k*65536+v
          if(!bins.has(bucket))bins.set(bucket,[])
          bins.get(bucket).push(tri)
        }
    }
  }
  total.push(triangles)
  if(level===0){
    const names=b.labels.map(([s])=>s)
    for(const expected of ['Campus Store','Munchy Mart','SHADOWS','AUSA','CAMPUS BOOKS','Student Hub'])
      assert(names.includes(expected),expected)
    labels=names.length
    lights=b.canopyLights.length
    assert(lights>=12)
  }
}
assert(total[0]>total[1]&&total[1]>total[2])
const ray=new Ray(),hit=new Vector3()
function cast(x,y,z,X,Y,Z){
  ray.origin.set(x,y,z)
  const distance=ray.direction.set(X-x,Y-y,Z-z).length()
  ray.direction.normalize()
  for(const {a,d,e,id,low,high} of where(x,z)){
    if(Math.max(x,X)<low.x||Math.min(x,X)>high.x||Math.max(z,Z)<low.z||Math.min(z,Z)>high.z||
        Math.max(y,Y)<low.y||Math.min(y,Y)>high.y)continue
    if(ray.intersectTriangle(a,d,e,false,hit)&&hit.distanceTo(ray.origin)<=distance)return id
  }
}
const routes=[
  // Clockwise and anti-clockwise turns around the interior handrail.
  ['General Library',library,41.516,[[60.552,-15],[57.23,-15],[56.91,-9.686],[49.42,-9.686]]],
  ['Collect desk',library,41.516,[[60.551,-15],[57.05,-15],[55.233,-20.472]]],
  ['Alfred steps',commons,45.60,[[13.101,-18.881],[14.07,.023],[14.123,2.233]]],
  ['Quad sail',commons,45.60,[[14.1,2.238],[14.61,26.11],[14.55,27.73]]],
  ['Food Court',commons,45.60,[[14.55,27.73],[14.38,51.413],[14.41,55.831]]],
  ['Upper gallery',commons,45.60,[[14.084,2.237],[18.65,2.221],[26.271,2.016],[38.481,1.795]]],
  ['Lower gallery',commons,42.648,[[31.401,-4.6],[34.516,5.012],[34.6,14.391]]],
  ['Rear gallery',commons,45.60,[[-1.05,27.612],[14.581,27.71],[26.58,27.752],[37.674,27.777]]],
  ['Information Commons canopy',commons,38.03,[[64.8,-32.117],[65,-29.4],[66.262,-24.116]]],
  ['Symonds Street frontage',commons,38.03,[[88.242,-31.787],[88.24,29.972]]]
]
let checked=0
function walk(name,frame,prior,points){
  let last
  const id=frame===library?generalId:commonsId
  for(let i=1;i<points.length;i++){
    const [l,a]=points[i-1],[r,d]=points[i]
    const n=Math.ceil(Math.hypot(r-l,d-a)/.081)
    for(let j=i===1?0:1;j<=n;j++){
      const u=l+(r-l)*j/n,v=a+(d-a)*j/n,[x,z]=frame(u,v)
      const h=universityFloor(x,z,prior)??world.terrain(x,z)+.132
      const at=name+' '+u.toFixed(2)+' '+v.toFixed(2)+' y'+h.toFixed(3)
      assert(!universityBlocked(x,z,.22,prior),'blocked '+at)
      assert(universityArcade(id,x,z,.22),'clipped '+at)
      assert(Math.abs(prior-h)<.242,'step '+prior+' at '+at)
      const head=cast(x,h+.233,z,x,h+1.834,z)
      assert(!head,'headroom '+head+' at '+at)
      if(last){
        const side=cast(last[0],last[1]+1.347,last[2],x,h+1.347,z)
        assert(!side,'wall '+side+' at '+at)
      }
      if(frame===library&&u<60.088||name==='Upper gallery'&&u>18.65||name==='Alfred steps'&&v<0||
        name==='Food Court'&&v>29.58&&v<51.35){
        assert(cast(x,h+.022,z,x,h-.028,z),'floor '+at)
      }
      last=[x,h,z]
      prior=h
      checked++
    }
  }
  return prior
}
for(const [name,frame,initial,points] of routes){
  const h=walk(name,frame,initial,points)
  walk(name,frame,h,[...points].reverse())
}
for(const z of symondsPillars)assert(universityBlocked(...commons(86.73,z),.22,38.03))
assert.equal(universityFloor(...commons(33.433,1.86),45.6),45.6)
assert.notEqual(universityFloor(...commons(33.433,1.86),42.64),45.6)
assert(universityBlocked(...commons(33.1,.112),.22,45.6))
assert(!universityBlocked(...commons(33.1,.112),.22,42.64))
// NZ24 first returns near each edge and the low point of the fabric.
for(const [u,v,y] of [[10.081,14.088,50.97],[13.885,7.882,51.625],[4.041,23.838,48.856],
  [1.995,13.93,50.515],[15.938,18.097,52.808]])
  assert(Math.abs(sailHeight(u,v)-y)<.071,'surveyed canopy '+u+' '+v)
console.log('Campus public passages',routes.length,'routes,',checked,'walk samples,',labels,
  'labels,',lights,'lights. Detail triangles',total,'skyline',skyline.index.length/3)
