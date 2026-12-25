// Cast into the actual mesh at each photographed strip. Include its
// neighbouring pier, both canopy levels and distant packed geometry.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {pathBounds} from '../src/auckland/world.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {outlook} from '../src/auckland/outlook-build.js'

import {retailElevation} from '../src/auckland/architecture-retail-elevations.js'
import {identitySite,identityTop} from '../src/auckland/architecture-identity.js'

const read=f=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+f+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const {world,area,get}=district()
const key='-1_-16',s=get(key)
const r=s.b.find(q=>q[0]===-944458570),site=retailElevation(r)
const cover=s.b.find(q=>q[0]===site.companion),deck=identitySite(cover)
assert(site&&deck.step)
area(-455,-19043,230)
const lines=edges(corners(r[1],s))
for(const k of [1,2,3,4,6,7,8,12,13]){
  const changed=structuredClone(r)
  if(Array.isArray(changed[k]))changed[k][0]++
  else changed[k]=(changed[k]||0)+1
  assert.equal(retailElevation(changed),undefined)
}
const a=new Vector3(),b=new Vector3(),c=new Vector3(),p=new Vector3()
const ray=new Ray()
function mesh(row,level){
  if(level===3){
    const {city}=outlook(read('outlook/'+key))
    return {ox:s.x+600,oz:s.z+600,parts:[{p:Float32Array.from(city.position,v=>v/32),i:city.index}]}
  }
  const {x,z}=pathBounds(row[1],.1,s.x,s.z)
  const batch=new District(world,x-.01,z-.01,.02,level,1)
  homes(batch)
  const {parts}=batch.finish()
  return {ox:batch.ox,oz:batch.oz,parts}
}
function cast({ox,oz,parts},[x,y,z],dx,dy,dz){
  ray.origin.set(x-ox,y,z-oz)
  ray.direction.set(dx,dy,dz)
  let d=Infinity
  for(const part of parts){
    const {p:v,i}=part
    for(let j=0;j<i.length;j+=3){
      a.fromArray(v,3*i[j])
      b.fromArray(v,3*i[j+1])
      c.fromArray(v,3*i[j+2])
      if(ray.intersectTriangle(a,b,c,false,p))d=Math.min(d,ray.origin.distanceTo(p))
    }
  }
  return d
}

function point(e,u,y,d){
  return [e.x+e.nz*u+d*e.nx,y,e.z-e.nx*u+d*e.nz]
}
let panes=0,piers=0,slabs=0,minimum=Infinity
for(const level of [0,1,2,3]){
  const walls=mesh(r,level),roof=level===3?walls:mesh(cover,level)
  const near=(value,expected,tag)=>{
    const tolerance=level===3?.036:.007
    assert(Math.abs(value-expected)<tolerance,level+' '+tag+' found '+value+' expected '+expected)
  }
  for(const [i,e] of lines.entries()){
    const face=site.edges[i]
    if(face.estimate)continue
    for(const [sill,head] of site.rows)for(const [l,r,lights] of face.upper){
      const at=u=>cast(walls,point(e,u,sill+(head-sill)*.435,1),-e.nx,0,-e.nz)-1
      near(at(l+(r-l)*.5/lights),.154,'inset '+i+' '+l)
      ++panes
      near(at(l-.114),0,'wall '+i+' '+l)
      ++piers
    }
  }
  for(let j=0;j<38;j++){
    const [x,,z]=point(lines[0],j+.279,0,1.352)
    const high=identityTop(deck,x,z)
    near(high,j<15?19.55:20.66,'level '+j)
    near(21-cast(roof,[x,21,z],0,-1,0),high,'slab '+j)
    const y=world.terrain(x,z)
    const clearance=cast(roof,[x,y+.7,z],0,1,0)+.7
    assert(Number.isFinite(clearance)&&clearance>2.55&&clearance<=high-y,'headroom '+j+' '+clearance)
    minimum=Math.min(minimum,clearance)
    ++slabs
  }
}
assert.equal(panes,104)
assert.equal(piers,104)
assert.equal(slabs,152)
console.log({panes,piers,slabs,minimum})
