// Test the streamed collisions, member geometry, photo/laser controls
// and the actual indexed AKV2 skyline after the legacy solids are removed.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {applyIdentities,identitySite} from '../src/auckland/architecture-identity.js'
import {openFramePages} from '../src/auckland/architecture-open-frame-data.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {blocks,outlook} from '../src/auckland/outlook-build.js'
import {home,toVilla,unpackSheet} from '../src/auckland/archive.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {Stream} from '../src/auckland/stream.js'
import {homes} from '../src/auckland/homes.js'
import {treePacket,stride} from '../src/auckland/vegetation-packet.js'
import {forecourts} from '../src/auckland/streetscape-access.js'
import {laserRuns} from '../src/auckland/streetscape-laser-runs.js'
import {pathBounds,within} from '../src/auckland/world.js'

const {world,get,area}=district(),eye={}
const app=Object.assign(Object.create(Stream.prototype),{
  world,view:{camera:{position:eye}},marina:{},traffic:{used:false},trains:{},
  gardenSteps:new GardenSteps(),groups:new Map(),obstacles:new Map(),ready:[],stats:{compile:0}
})
const read=path=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+path+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const stats={walk:0,minimum:Infinity,openings:0,solids:0,growth:0,close:0,far:0}
// A normal ridge crossing needs both actual metal and actual gaps. A solid
// polygon would pass a height-only test even after all bars are lost.
function cast(meshes,x,z){
  const ray=new Ray(new Vector3(x,26,z),new Vector3(0,-1,0))
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),p=new Vector3()
  let top=-Infinity
  for(const {p:q,i} of meshes)for(let j=0;j<i.length;j+=3){
    a.fromArray(q,i[j]*3)
    b.fromArray(q,i[j+1]*3)
    c.fromArray(q,i[j+2]*3)
    if(ray.intersectTriangle(a,b,c,false,p))top=Math.max(top,p.y)
  }
  return top
}
for(const [key,page] of Object.entries(openFramePages)){
  const [i,j]=key.split('_').map(Number),s=get(key),coarse=unpackSheet(read('sheets/'+key))
  const buf=read('outlook/'+key),at=16+14*buf.readUInt32LE(8)
  const n=buf.readUInt32LE(at),size=buf.readUInt32LE(at+4),p=buf.subarray(at+8)
  const {city}=outlook(buf),used=new Set(city.index)
  const members=registeredBuildings(i,j,p,n,size)
  const cuts=laserRuns(s)
  assert.equal(cuts.size,3)
  for(const [offset,pieces] of cuts){
    assert.equal(s.parcels[offset+8],3)
    assert.equal(s.parcels[offset+9],121)
    assert.deepEqual(pieces,[])
    const parcels=Uint8Array.from(s.parcels)
    parcels[offset+9]++
    assert(!laserRuns({...s,parcels}).has(offset),'Revised fence removed')
  }
  assert(!laserRuns({...s,b:page.sites.map(site=>site.source)}).size,'Old host accepted')
  for(const q of page.sites){
    const id=q.source[0],r=s.b.find(r=>r[0]===id)
    assert.equal(r[6],11)
    assert.equal(identitySite(r)?.source,q.source)
    assert.deepEqual(coarse.b.find(r=>r[0]===id),r)
    for(const edit of [a=>a[1][0]++,a=>a[2]++,a=>a[4]++,a=>a[5]++,a=>a[6]++,
      a=>a[9]='New',a=>a[10]=[[64,a[1]]],a=>a[12]=[1],a=>a[14]=[3]]){
      const changed=structuredClone(q.source)
      edit(changed)
      const sample=[structuredClone(changed)]
      applyIdentities(i,j,sample)
      assert.deepEqual(sample,[changed],'Changed survey overridden '+id)
    }
    const [first,count]=q.span
    const old=members.find(m=>m.first===first)
    assert.deepEqual(old.r,r)
    assert.equal(old.end,first+count)
    for(let k=first;k<old.end;k++)assert(!used.has(k),'Stale solid '+id)
    p[first]^=1
    assert(!registeredBuildings(i,j,p,n,size)?.some(m=>m.first===first),'Changed shape claimed')
    p[first]^=1
    assert(!registeredBuildings(i,j,p,n,size+1)?.some(m=>m.first===first),'Changed page claimed')
    const m=pathBounds(r[1],.1,s.x,s.z)
    area(m.x,m.z,180)
    const {axis,y,pitch,half,slope,grade,growth,bars}=q.frame
    const [x,z,a]=axis,L=q.frame.count*pitch
    const loc=(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)]
    for(const pad of forecourts(world,m.x,m.z,5)){
      if(pad.points)assert(!within(pad.points.flat(),m.x,m.z,1),'False hardstand '+id)
    }
    const far=blocks([[i,j,[r]]])
    stats.far+=far.position.length/3
    // Compare each skyline vertex at the packing precision, including
    // cells with two owners very close to one another.
    const point=(x,y,z)=>[Math.round(32*x),Math.round(32*y),Math.round(32*z)].join()
    const present=new Set()
    for(const k of city.index){
      if(k<n||city.owner[2*k]!==Math.floor(m.x/60)||city.owner[2*k+1]!==Math.floor(m.z/60))continue
      present.add([city.position[3*k],city.position[3*k+1],city.position[3*k+2]].join())
    }
    for(const k of far.index)assert(present.has(point(far.position[3*k]-s.x-600,
      far.position[3*k+1],far.position[3*k+2]-s.z-600)),'Sky frame missing '+id)
    function geometry(parts,ox=0,oz=0){
      const top=Math.max(...parts.map(t=>Math.max(...t.p.filter((_,k)=>k%3===1))))
      assert(Math.abs(top-q.crest*.1)<.10,'False summit '+id)
      for(const sign of [-1,1])for(let k=1;k<q.frame.count;k+=7){
        const v=sign*half*.47/bars
        const hit=u=>{
          const [X,Z]=loc(u,v)
          return cast(parts,X-ox,Z-oz)
        }
        const u=k*pitch
        assert(Math.abs(hit(u)-y-u*grade+slope*Math.abs(v))<.14,'Missing rafter '+id)
        assert.equal(hit(u+.5*pitch),-Infinity,'Covered aperture '+id)
        stats.openings++
      }
    }
    geometry([{p:far.position,i:far.index}])
    for(const level of [0,1,2]){
      const batch=new District(world,m.x-.01,m.z-.01,.02,level,1)
      homes(batch)
      const packet=batch.finish()
      geometry(packet.parts,batch.ox,batch.oz)
      assert.equal(packet.trees.length,growth.length)
      const plants=treePacket(packet.trees,1)
      assert.equal(plants.length,1)
      assert(plants[0].bank&&plants[0].form==='scrub'&&plants[0].data.every(Number.isFinite))
      assert.equal(plants[0].data.length,stride*growth.length)
      if(level)continue
      stats.growth+=growth.length
      for(const part of packet.parts)stats.close+=part.p.length/3
      app.groups.set(id,packet)
      app.reindex=true
      app.apply()
      for(const [X,Z] of packet.solids){
        const [u,v]=toVilla(X,Z)
        eye.x=u+1
        eye.z=v+1
        assert(app.blocked(u,v,world.terrain(X,Z)-home.alt),'Missing frame obstruction')
        stats.solids++
      }
      // These are collision checks under the roof, not public rights of way.
      for(const w of [-.64,0,.64])for(let t=0;t<=L;t+=.18){
        const [X,Z]=loc(t,w),[u,v]=toVilla(X,Z)
        eye.x=u
        eye.z=v+.12
        const foot=app.floor(u,v,world.terrain(X,Z)-home.alt)
        assert(!app.blocked(u,v,foot),'Blocked centre '+id)
        stats.minimum=Math.min(stats.minimum,y+grade*t-slope*Math.abs(w)-.21-foot-home.alt)
        stats.walk++
      }
    }
  }
}
assert(stats.minimum>2.9&&stats.close<18000&&stats.far<4600)
console.log('Open frames',stats)
