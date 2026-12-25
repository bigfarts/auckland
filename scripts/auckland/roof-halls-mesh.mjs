// Cast the same vertical rays into the actual geometry. Keep witnesses
// to the active opening geometry independent of the inferred roof.
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {rooftop} from '../../src/auckland/architecture-rooftop.js'
import {profile} from '../../src/auckland/architecture-elevation.js'
import {withSeed} from '../../src/mesh.js'
import {District} from '../../src/auckland/batch.js'
import {pathBounds,hash} from '../../src/auckland/world.js'
import {corners,edges,openingHeight} from '../../src/auckland/roofs.js'
import {commercial} from '../../src/auckland/architecture-commercial.js'
import {roofColour} from '../../src/auckland/homes.js'
import {surveyTone} from '../../src/auckland/architecture-colour.js'
import {blocks} from '../../src/auckland/outlook-build.js'
import {rays} from './roof-compound-surface.mjs'

export function archived(key){
  const raw=gunzipSync(Buffer.from(readFileSync('Auckland-data/outlook/'+key+'.js','utf8').split('"')[3],'base64'))
  assert.equal(raw.readUInt32BE(0),0x414b5632)
  const start=16+14*raw.readUInt32LE(8)
  return {n:raw.readUInt32LE(start),size:raw.readUInt32LE(start+4),p:raw.subarray(start+8),raw}
}

export function owner(s,r){
  return {s,r,id:r[0],...pathBounds(r[1],.1,s.x,s.z)}
}

class Witness extends District{
  portals=[]
  box(x,y,z,w,h,d,...args){
    // Observe the two return sizes on a loading bay, the personnel
    // door slab and the campus handle and door head, including every
    // nested transform. These are the box calls in architecture-works
    // and architecture-campus.
    const key=h===.117&&d===.301?'sill':h===.331&&d===.338?'shutter':
      h===2.117&&d===.071?'door':h===.206&&d===.106?'handle':
      h===.099&&d===.133?'head':null
    if(key){
      const t=this.worldPoint(x,y,z)
      this.portals.push([key,t.x,t.y,t.z,w,this.m.elements[0],this.m.elements[8]])
    }
    super.box(x,y,z,w,h,d,...args)
  }
}

export function street(world,m,level=0){
  const {r,s,id,x,z}=m
  const d=new Witness(world,x-.01,z-.01,.02,level,1)
  const ring=corners(r[1],s)
  withSeed(hash(x,z,id),()=>{
    const fallback=roofColour(r[5])
    const tone=surveyTone(r,s)??fallback
    commercial(d,m,ring,edges(ring),r[2]*.1,null,tone)
  })
  const {parts,solids,labels}=d.finish()
  const access={portals:d.portals,solids}
  if(r[6]===4){
    // On these plans only the cap is replaceable. Compare every lower
    // vertex on the submitted shop meshes, plus full label records.
    const hash=createHash('sha256')
    const ceiling=.1*(r[2]+r[3])-.48
    for(const q of parts.slice().sort((a,b)=>a.id.localeCompare(b.id))){
      const buffer=[]
      for(let k=0;k<q.p.length;k+=3)if(q.p[k+1]<ceiling){
        const uv=k/3*2
        buffer.push(q.p[k],q.p[k+1],q.p[k+2],q.n[k],q.n[k+1],q.n[k+2],
          q.c[k],q.c[k+1],q.c[k+2],q.u[uv],q.u[uv+1])
      }
      if(buffer.length)hash.update(q.id).update(JSON.stringify(buffer))
    }
    access.facade=hash.digest('hex')
    access.labels=labels
  }
  let count=0
  for(const q of parts){
    count+=q.p.length/3
    assert(q.p.every(Number.isFinite)&&q.u.every(Number.isFinite))
  }
  return {count,access,error(points){
    const ray=rays(points,true)
    for(const q of parts)ray.mesh(q.p,q.i,d.ox-s.x,d.oz-s.z)
    return ray.error()
  }}
}

// Compute indices belonging to a building on a decoded AKV2 page. Check
// neither very old strips nor an adjacent building share the new seam.
export function indices(city,first,end){
  const out=[]
  for(let i=0;i<city.index.length;i+=3){
    const a=city.index[i]
    if(a<first||a>=end)continue
    const b=city.index[i+1],c=city.index[i+2]
    assert(b>=first&&b<end&&c>=first&&c<end)
    out.push(a,b,c)
  }
  return out
}

export function packed(city,first,end){
  const triangles=indices(city,first,end)
  assert(triangles.length)
  return points=>{
    const ray=rays(points,true)
    ray.mesh(city.position,triangles,600,600,1/32)
    return ray.error()
  }
}

export function distant(s,far){
  const city=blocks([[s.i,s.j,[far]]])
  const position=city.position.map((v,k)=>Math.round((v-(k%3===0?s.x+600:k%3===2?s.z+600:0))*32))
  return {position,count:position.length/3,error(points){
    const ray=rays(points,true)
    ray.mesh(position,city.index,600,600,1/32)
    return ray.error()
  }}
}

// Exercise each actual observed roof fitting on its own support. Later
// classified housings and solar are already reserved by the export.
export function fittings(world,m){
  const {x,z,r,s}=m,units=r[13]
  if(!units?.length)return []
  const ring=corners(r[1],s),lines=edges(ring)
  const f=openingHeight(m,lines),base=r[2]*.1
  const height=(x,z)=>base+f(x,z)
  const present=[]
  for(let k=1;k<units.length;k+=5){
    const row=r.slice()
    row[13]=[units[0],...units.slice(k,k+5)]
    const b=new District(world,x-.01,z-.01,.02,0,1)
    rooftop(b,{...m,r:row},lines,ring,[],height,[],base,profile(m),true)
    present.push(!!b.finish().parts.length)
  }
  return present
}
