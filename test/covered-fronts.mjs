// node test/covered-fronts.mjs
// Walk and skyline share the same roof plan and adjoining shopfronts.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {district} from './district.mjs'
import {identityPages} from '../src/auckland/architecture-identity-data.js'
import {coveredAddition,applyIdentities} from '../src/auckland/architecture-identity.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {within,pathBounds} from '../src/auckland/world.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'

const read=f=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+f+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const {world,area,get}=district(),stats={canopies:0,walk:0,roof:0,tenants:0}
const a=new Vector3(),b=new Vector3(),c=new Vector3(),hit=new Vector3()
function cast(x,y,z,dir,parts,ox=0,oz=0){
  const ray=new Ray(new Vector3(x-ox,y,z-oz),new Vector3(0,dir,0))
  let first=Infinity
  for(const {p,i} of parts)for(let j=0;j<i.length;j+=3){
    a.fromArray(p,i[j]*3)
    b.fromArray(p,i[j+1]*3)
    c.fromArray(p,i[j+2]*3)
    if(ray.intersectTriangle(a,b,c,false,hit))first=Math.min(first,Math.abs(hit.y-y))
  }
  return y+dir*first
}

function host(key,s,site){
  const r=s.b.find(q=>q[0]===site.addition[0])
  assert(coveredAddition(r))
  assert.deepEqual(unpackSheet(read('sheets/'+key)).b.find(q=>q[0]===r[0]),r)
  assert.equal(s.b.filter(q=>q[0]===r[0]).length,1)
  const prior=[structuredClone(site.source),structuredClone(r)]
  const again=structuredClone(prior)
  applyIdentities(s.i,s.j,again)
  assert.deepEqual(again,prior)
  const m={id:r[0],r,s,...pathBounds(r[1],.1,s.x,s.z)}
  const addresses=s.d.filter(([x,z])=>within(r[1],x,z,.1))
  assert.equal(addresses.length,8)
  assert(addresses.every(q=>q[2]==='89'&&q[3]==='Te Oneroa Way'))
  const inside=(x,z)=>within(r[1],x-s.x,z-s.z,.1)
  for(const road of world.segments(m.x,m.z,68))for(let t=.03;t<road.len;t+=.10)
    assert(!inside(road.ax+road.tx*t,road.az+road.tz*t),'Mapped way through host '+road.id)
  assert(![...world.trees(m.x,m.z,32)].some(t=>inside(t.x,t.z)))
  const buf=read('outlook/'+key),k=16+14*buf.readUInt32LE(8)
  const n=buf.readUInt32LE(k),size=buf.readUInt32LE(k+4),p=buf.subarray(k+8)
  const packed=bytes=>registeredBuildings(s.i,s.j,bytes,n,size).find(row=>row.first===site.span[0])
  assert.deepEqual(packed(p).parts,[r])
  const changed=Uint8Array.from(p)
  changed[0]^=1
  assert(!packed(changed)?.parts)
  const {city}=outlook(buf)
  const far=[{p:Float32Array.from(city.position,(v,i)=>v/32+(i%3===1?0:(i%3===0?s.x:s.z)+600)),i:city.index}]
  const batch=new District(world,m.x-.01,m.z-.01,.02,0,1)
  homes(batch)
  const packet=batch.finish()
  assert(!packet.labels.length)
  const height=openingHeight(m,edges(corners(r[1],s)))
  for(let j=-3;j<=3;j++)for(let k=-1;k<=1;k++){
    const x=m.x+.39*j+3*k,z=m.z+5*j-.23*k
    assert(world.blocked(x,z,.02,m=>m.id===r[0]))
    const actual=r[2]*.1+height(x,z)
    assert(Math.abs(cast(x,40,z,-1,packet.parts,batch.ox,batch.oz)-actual)<.11)
    assert(Math.abs(cast(x,40,z,-1,far)-actual)<.12)
    stats.roof++
  }
}

const names=new Set()
for(const [key,{sites}] of Object.entries(identityPages))for(const site of sites){
  if(!site.adjacent&&site.source[0]!==-434946798)continue
  const id=site.source[0],s=get(key),r=s.b.find(q=>q[0]===id)
  assert.equal(r[6],11)
  const q=pathBounds(r[1],.1,s.x,s.z)
  area(q.x,q.z,200)
  if(site.addition)host(key,s,site)
  const probes=[]
  for(const road of world.segments(q.x,q.z,156)){
    if(road.k!==12||road.flags&6)continue
    for(let t=.09;t<road.len;t+=.57){
      const x=road.ax+t*road.tx,z=road.az+t*road.tz
      if(!within(r[1],x-s.x,z-s.z,.1))continue
      const d=road.id===434946941||road.id===1247940244?-.35:0
      probes.push([x+road.tz*d,z-road.tx*d])
    }
  }
  assert(probes.length>20)
  for(const m of world.houses(q.x,q.z,51,true)){
    if(m.id===id||m.a>q.c+5||m.b>q.d+5||m.c<q.a-5||m.d<q.b-5)continue
    const batch=new District(world,m.x-.01,m.z-.01,.02,0,1)
    homes(batch)
    const packet=batch.finish()
    if(m.id===site.adjacent?.[0]){
      assert.equal(structureStamp(m.r),site.adjacent[1])
      for(const label of packet.labels)names.add(label[0])
    }
    for(const [x,z] of probes){
      if(x<m.a-5||z<m.b-5||x>m.c+5||z>m.d+5)continue
      const y=site.level*.1
      assert(cast(x,y-2,z,1,packet.parts,batch.ox,batch.oz)>y+1.1,'Second canopy at '+m.id)
    }
  }
  stats.walk+=probes.length
  stats.canopies++
}
for(const name of ['Ken Yakitori','Simply Fresh','Mad Butcher','Long Bay Fisheries','Sony Bakery','Bukhara Indian Eatery and Bar','Maru Sushi And Don']){
  assert(names.has(name),'Lost storefront '+name)
  stats.tenants++
}
assert(stats.roof===21&&stats.canopies===5&&stats.walk>=460)
console.log(stats)
