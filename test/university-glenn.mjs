// Verify measured OGGB stair treads, door apertures and the Grafton
// gallery against geometry emitted by the actual district builder.
import assert from 'node:assert/strict'
import {Vector3,Ray} from '../vendor/three/three.module.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {glennBuilding,glennArcade,glennBlocked,glennFloor} from '../src/auckland/university-glenn.js'
import {worldPoint,localPoint} from '../src/auckland/university-glenn-plan.js'
import {campusRoutes} from './university-routes.mjs'

const {world,area}=district()
area(1923,-395,224)
const school={id:3972839}
const bins=new Map(),key=(x,z)=>Math.floor(x/3)*65536+Math.floor(z/3)
for(let level=0;level<=2;level++){
  const b=new District(world,1920,-420,60,level,1)
  assert(!glennBuilding(b,{id:0}))
  assert(glennBuilding(b,school))
  const {parts}=b.finish()
  for(const {id,i,p,n,u,c} of parts){
    assert(p.every(Number.isFinite)&&n.every(Number.isFinite)&&u.every(Number.isFinite)&&c.every(Number.isFinite),id)
    if(level)continue
    const point=k=>new Vector3(b.ox+p[3*k],p[3*k+1],b.oz+p[3*k+2])
    for(let j=0;j<i.length;j+=3){
      const a=point(i[j]),b=point(i[j+1]),d=point(i[j+2])
      const lo=a.clone().min(b).min(d).addScalar(-.21)
      const hi=a.clone().max(b).max(d).addScalar(.21)
      if(hi.y<24||lo.y>37.4)continue
      for(let x=Math.floor(lo.x/3);x<=hi.x/3;x++)for(let z=Math.floor(lo.z/3);z<=hi.z/3;z++){
        const k=key(3*x,3*z)
        if(!bins.has(k))bins.set(k,[])
        bins.get(k).push({a,b,d,lo,hi,id})
      }
    }
  }
}

const ray=new Ray(),hit=new Vector3()
function first(x,y,z,u,v,w,ground=false){
  ray.origin.set(x,y,z)
  const span=ray.direction.set(u-x,v-y,w-z).length()
  ray.direction.normalize()
  for(const {a,b,d,lo,hi,id} of bins.get(key(x,z))??[]){
    if(x<lo.x||x>hi.x||z<lo.z||z>hi.z||y<lo.y||v>hi.y)continue
    if(ground&&id!=='glennPavers'&&id!=='aggregate'&&id!=='lawn')continue
    if(ray.intersectTriangle(a,b,d,false,hit)&&hit.distanceTo(ray.origin)<=span)return id
  }
}
let probes=0,treads=0,maxStep=0
function walk(name,path){
  let last=null
  for(let j=1;j<path.length;j++){
    const [a,b]=path[j-1],[c,d]=path[j]
    const n=Math.ceil(Math.hypot(c-a,d-b)/.074)
    for(let i=0;i<=n;i++){
      const x=a+i*(c-a)/n,z=b+i*(d-b)/n
      const floor=glennFloor(x,z,last?.y)
      const y=floor??world.terrain(x,z)+.132
      const at=[name,x,z,y,...localPoint(x,z)].join(' ')
      probes++
      assert(!glennBlocked(x,z,.22,last?.y),'blocked '+at)
      if(floor!=null){
        assert(glennArcade(school.id,x,z,.22),'footprint '+at)
        // The camera travels a smooth slope above treads with risers
        // up to 18 cm. Any vertical step beyond that is discontinuous.
        assert(first(x,y+.198,z,x,y-.166,z,true),'missing floor '+at)
        treads++
      }
      if(last){
        for(const h of [.24,.78,1.19,1.68,2.02]){
          const part=first(last.x,last.y+h,last.z,x,y+h,z)
          assert(!part,part+' intersects '+at+' at '+h)
        }
        const step=Math.abs(y-last.y)
        maxStep=Math.max(maxStep,step)
        assert(step<.136,'step '+step+' at '+at)
      }
      last={x,y,z}
    }
  }
}

for(const [u,v] of [[4.97,20.31],[4.8,17.16],[-33.33,-20.34],[-22.42,-39.6],[8,31.22],[-4.63,22.21],[9.54,8.6],[16.01,19.97]]){
  const [x,z]=worldPoint(u,v)
  assert(glennBlocked(x,z,.22))
  assert(!glennArcade(school.id,x,z,.22))
}
assert.equal(glennFloor(1924.5498,-416.821),29.68)
assert(!glennBlocked(1924.5498,-416.821,.22))
assert(!glennArcade(0,1924.5498,-416.821,.22))
const routes=Object.entries(campusRoutes).filter(([id])=>/^glenn/i.test(id))
assert(routes.length>=6)
for(const [name,path] of routes){
  walk(name,path)
  walk(name+' reverse',path.slice().reverse())
}
assert(treads>8000)
console.log('OGGB',routes.length,'two-way routes',probes,'positions',treads,'on modelled floors and treads, largest step',maxStep.toFixed(3),'m')
