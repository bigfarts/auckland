// Use the same street data, terrain and district boundaries as a local walk.
// Run with node test/campus-streets.mjs from any working directory.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {streetParking} from '../src/auckland/parking.js'
import {clockLocal,princesStalls,princeCentre} from '../src/auckland/streetscape-princes.js'
import {halfLength,intersects} from '../src/auckland/fleet.js'
import {campusStreet} from '../src/auckland/streetscape-campus.js'
import {princesDetail} from '../src/auckland/streetscape-princes-side.js'
import {barrackWall} from '../src/auckland/streetscape-barracks.js'
import {campusQuad} from '../src/auckland/streetscape-campus-quad.js'
import {campusRoutes} from './university-routes.mjs'

const {world,area}=district()
area(1743,-683,868)
const conflicts=[],n=[]
let checks=0
for(const level of [0,1,2]){
  let triangles=0,labels=0
  const items=[]
  for(let x=1500;x<1920;x+=60)for(let z=-900;z<=-360;z+=60){
    const b=new District(world,x,z,60,level,1)
    for(const draw of [barrackWall,campusQuad,campusStreet,princesDetail]){
      const first=b.obstacles.length
      draw(b)
      for(const [ox,oz,w,d,a] of b.obstacles.slice(first))
        items.push({ox,oz,w,d,s:Math.sin(a),c:Math.cos(a),name:draw.name})
    }
    labels+=b.labels.length
    for(const [id,q] of b.batches){
      triangles+=q.i.length/3
      for(let i=0;i<q.n.length;i+=3){
        const v=Math.hypot(q.n[i],q.n[i+1],q.n[i+2])
        assert(v>.5&&Number.isFinite(v),'invalid normal '+id+' '+[x,z,i])
      }
    }
  }
  n.push([level,triangles,labels,items.length])
  for(const [route,p] of Object.entries(campusRoutes)){
    for(let i=1;i<p.length;i++){
      const [ax,az]=p[i-1],[bx,bz]=p[i]
      const count=Math.ceil(Math.hypot(bx-ax,bz-az)/.071)
      const obstacles=items.filter(({ox,oz,w,d})=>Math.abs(ox-(ax+bx)*.5)<Math.abs(bx-ax)*.5+w+d+1&&Math.abs(oz-(az+bz)*.5)<Math.abs(bz-az)*.5+w+d+1)
      for(let j=0;j<=count;j++){
        const x=ax+(bx-ax)*j/count,z=az+(bz-az)*j/count
        checks++
        for(const {ox,oz,w,d,s,c,name} of obstacles){
          const dx=x-ox,dz=z-oz
          const u=Math.max(0,Math.abs(dx*c-dz*s)-w),v=Math.max(0,Math.abs(dx*s+dz*c)-d)
          if(u*u+v*v<.215**2){
            conflicts.push([route,level,name,ox,oz,x,z])
            j=count+1
            break
          }
        }
      }
    }
  }
}
assert(n[0][1]>36000&&n[0][2]>=20&&n[0][3]>=100)
assert.deepEqual(conflicts,[])
const b=new District(world,1200,-1200,1200,0,1)
streetParking(b)
const cars=[]
let min=Infinity,bank=0,lane=Infinity
for(const [id,k,x,y,z,yaw,,bk] of b.cars){
  const [u,v]=clockLocal(x,z)
  if(u< -38||u> -10||v< -103||v>125)continue
  const tx=Math.sin(yaw),tz=Math.cos(yaw),p={id,kind:k,at:{x,z},tx,tz,y}
  for(const a of cars)assert(!intersects(a,p),'overlapping parked vehicles '+[a.id,id])
  for(const h of [-halfLength(k),halfLength(k)])for(const d of [-.994,.994]){
    const [X,Z]=[x+tx*h+tz*d,z+tz*h-tx*d]
    min=Math.min(min,-sealDistance(world,X,Z,3))
    const [a,c]=clockLocal(X,Z)
    lane=Math.min(lane,Math.abs(a-princeCentre(c)))
  }
  bank=Math.max(bank,Math.abs(bk))
  cars.push(p)
}
const bays=[...princesStalls()].length
assert(cars.length>58&&cars.length<=bays&&min>.07&&bank<.12&&lane>4.059)
console.log('Campus street geometry [level,triangles,labels,obstacles]',n)
console.log({routes:Object.keys(campusRoutes).length,checks,bays,parked:cars.length,min,bank,lane})
