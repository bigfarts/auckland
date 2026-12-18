// Exercise the physical runs and clear apertures, in both directions.
// A terrain-only test misses walls projecting down from a bridge or a
// handrail crossing the entrance to the next flight.
import assert from 'node:assert/strict'
import {Vector3,Ray} from '../vendor/three/three.module.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {campusPaths,campusPass,campusFloor} from '../src/auckland/university-levels.js'
import {universityFloor,universityBlocked} from '../src/auckland/university.js'
import {campusRoutes} from './university-routes.mjs'

const {area,world}=district()
area(1760,-540,397)
const bins=new Map(),key=(x,z)=>x*65536+z
const where=(x,z)=>key(Math.floor(x/3),Math.floor(z/3))
let lights=0
for(let x=1560;x<1920;x+=120)for(let z=-720;z< -240;z+=120){
  const b=new District(world,x,z,120,0,1)
  campusPaths(b)
  lights+=b.canopyLights?.length??0
  for(const [id,{i,p,n,u}] of b.batches){
    assert(p.every(Number.isFinite)&&n.every(Number.isFinite)&&u.every(Number.isFinite),id)
    const point=j=>new Vector3(x+p[3*j],p[3*j+1],z+p[3*j+2])
    for(let k=0;k<i.length;k+=3){
      const a=point(i[k]),c=point(i[k+1]),d=point(i[k+2])
      const box=new Vector3().copy(a).min(c).min(d).addScalar(-.164)
      const top=new Vector3().copy(a).max(c).max(d).addScalar(.164)
      const tri={id,a,c,d,box,top}
      for(let j=Math.floor(box.x/3);j<=top.x/3;j++)for(let v=Math.floor(box.z/3);v<=top.z/3;v++){
        const k=key(j,v)
        if(!bins.has(k))bins.set(k,[])
        bins.get(k).push(tri)
      }
    }
  }
}
assert(lights>=30,'missing ceiling lights')

const ray=new Ray(),hit=new Vector3()
function cast(x,y,z,X,Y,Z,floor=false){
  const l=ray.direction.set(X-x,Y-y,Z-z).length()
  ray.origin.set(x,y,z)
  ray.direction.normalize()
  for(const {id,a,c,d,box,top} of bins.get(where(x,z))??[]){
    if(x<box.x||x>top.x||z<box.z||z>top.z||y<box.y||Y>top.y)continue
    if(floor&&id!=='path'&&id!=='stationStone')continue
    if(ray.intersectTriangle(a,c,d,false,hit)&&hit.distanceTo(ray.origin)<=l)return id
  }
}
function supported(x,z,y){
  // A smooth camera path runs through the centre of each riser. Each
  // flight includes a small seam tolerance at its first and last tread.
  const probe=(x,z)=>cast(x,y+.117,z,x,y-.117,z,true)
  if(probe(x,z))return true
  return [-.03,0,.03].some(u=>[-.03,0,.03].some(v=>probe(x+u,z+v)))
}

let probes=0,checked=0,peak=0
function walk(name,path,prior){
  let last
  for(let j=1;j<path.length;j++){
    const [a,b]=path[j-1],[u,v]=path[j]
    const n=Math.ceil(Math.hypot(u-a,v-b)/.077)
    for(let i=j===1?0:1;i<=n;i++){
      const x=a+(u-a)*i/n,z=b+(v-b)*i/n
      const y=universityFloor(x,z,prior)??world.terrain(x,z)+.132
      const gap=Math.abs(y-prior),at=[name,x,z,y].join(' ')
      assert(!universityBlocked(x,z,.22,prior),'blocked '+at)
      // The three individually modelled villa steps expose each riser
      // directly. Other treads interpolate eye height for a smooth walk.
      assert(gap<(name.startsWith('governmentHouse')?.201:.138),'height change '+gap+' at '+at)
      if(campusPass(x,z,prior)){
        assert(supported(x,z,y),'missing support '+at)
        checked++
      }
      if(last)for(const h of [.25,.83,1.2,1.68,2.08]){
        const part=cast(last.x,last.y+h,last.z,x,y+h,z)
        assert(!part,part+' across path at '+at+' +'+h)
      }
      peak=Math.max(peak,gap)
      prior=y
      last={x,y,z}
      probes++
    }
  }
  return prior
}
for(const [name,path] of Object.entries(campusRoutes)){
  const y=walk(name,path,path[0][2])
  walk(name+' reverse',[...path].reverse(),y)
}
// A map jump or a footpath over either tunnel uses the upper pavement.
// The same location below the street receives the lower floor.
for(const [x,z,h] of [[1875.091,-535.626,33.48],[1757.273,-401.431,38.55]]){
  assert.equal(campusFloor(x,z,null),null)
  assert.equal(campusFloor(x,z,world.terrain(x,z)+.132),null)
  assert(Math.abs(campusFloor(x,z,h)-h)<.05)
}
assert(checked>7000,'incomplete route coverage')
console.log('City Campus',Object.keys(campusRoutes).length,'routes',probes,'positions',
  checked,'supported',lights,'lights',peak.toFixed(3),'m max step')
