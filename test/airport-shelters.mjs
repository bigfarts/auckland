// The shallow service-side walkway roofs are low enough for the actual
// mesh, knees and grade to matter. Trace vertically at camera positions,
// including the near edge and both approaches to each covered path.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {identitySite} from '../src/auckland/architecture-identity.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {Stream} from '../src/auckland/stream.js'
import {homes} from '../src/auckland/homes.js'
import {within,pathBounds} from '../src/auckland/world.js'
import {packRoofs} from '../scripts/auckland/packed-roofs.mjs'

const {world,get,area}=district(),eye={}
const app=Object.assign(Object.create(Stream.prototype),{
  world,view:{camera:{position:eye}},marina:{},traffic:{used:false},trains:{},
  gardenSteps:new GardenSteps(),groups:new Map(),obstacles:new Map(),ready:[],stats:{compile:0}
})
const key='2_13',s=get(key)
const path=new URL('../Auckland-data/outlook/'+key+'.js',import.meta.url)
const raw=gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
const k=16+14*raw.readUInt32LE(8),n=raw.readUInt32LE(k),p=raw.subarray(k+8)
const stats={centre:Infinity,edge:Infinity,walk:0,eyes:0,posts:0}
const tri=(part,j)=>new Vector3().fromArray(part.p,3*part.i[j])
const ray=new Ray(new Vector3(),new Vector3(0,1,0)),hit=new Vector3()
for(const [id,road] of [[-868208470,846618648],[-868208473,846618650]]){
  const r=s.b.find(q=>q[0]===id),site=identitySite(r)
  const inside=(x,z)=>within(r[1],x-s.x,z-s.z,.1)
  const m=pathBounds(r[1],.1,s.x,s.z)
  area(m.x,m.z,160)
  assert(!s.d.some(([x,z])=>within(r[1],x,z,.1)))
  const batch=new District(world,m.x-.01,m.z-.01,.02,0,1)
  homes(batch)
  const packet=batch.finish(),triangles=[]
  for(const part of packet.parts)for(let j=0;j<part.i.length;j+=3){
    const a=tri(part,j),b=tri(part,j+1),c=tri(part,j+2)
    triangles.push([a,b,c,Math.min(a.x,b.x,c.x),Math.max(a.x,b.x,c.x),
      Math.min(a.z,b.z,c.z),Math.max(a.z,b.z,c.z)])
  }
  app.groups.set(id,packet)
  app.reindex=true
  app.apply()
  for(const [x,z] of packet.solids){
    const near=world.roadAt(x,z,6,t=>!(t.flags&6))
    if(near)assert(Math.hypot(x-near.x,z-near.z)>near.road.half+.08)
    stats.posts++
  }
  function check(x,z,centre){
    const [u,v]=toVilla(x,z)
    const y=app.floor(u,v,world.terrain(x,z)-home.alt)
    eye.x=u+1
    eye.z=v-1
    if(app.blocked(u,v,y)){
      assert(!centre,'Blocked footway '+id)
      return
    }
    const X=x-batch.ox,Z=z-batch.oz
    ray.origin.set(X,y+home.alt,Z)
    let clear=Infinity
    for(const [a,b,c,l,r,t,d] of triangles){
      if(X<l||X>r||Z<t||Z>d)continue
      if(ray.intersectTriangle(a,b,c,false,hit))clear=Math.min(clear,hit.y-ray.origin.y)
    }
    assert(Number.isFinite(clear),'Missing roof '+id)
    if(centre){
      stats.walk++
      stats.centre=Math.min(stats.centre,clear)
    }else{
      stats.eyes++
      stats.edge=Math.min(stats.edge,clear)
    }
  }
  for(const way of world.segments(m.x,m.z,95)){
    if(way.id!==road)continue
    assert.equal(way.k,12)
    for(let t=.049;t<way.len;t+=.095){
      const x=way.ax+way.tx*t,z=way.az+way.tz*t
      if(inside(x,z))check(x,z,true)
    }
  }
  for(let x=m.a+.03;x<m.c;x+=.106)for(let z=m.b+.03;z<m.d;z+=.106){
    if(inside(x,z))check(x,z,false)
  }
  const q=site.source.slice()
  q[9]=[q[5],0,12]
  const packed=packRoofs(s.i,s.j,[q]),count=packed.readUInt32LE(0)
  const [first,len]=site.span
  for(let j=0;j<6;j++)assert.deepEqual(p.subarray(j*n+first,j*n+first+len),
    packed.subarray(8+j*count,8+j*count+len))
}
console.log(stats)
assert(stats.walk>705&&stats.eyes>12000&&stats.posts===14)
assert(stats.centre>1.93&&stats.edge>1.78)
