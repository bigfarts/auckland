// Open the airport walkway with the neighbouring road crossings and
// actually streamed column collisions active. Preserve all other owners.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {identitySite,identityTop} from '../src/auckland/architecture-identity.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {Stream} from '../src/auckland/stream.js'
import {homes} from '../src/auckland/homes.js'
import {within,pathBounds} from '../src/auckland/world.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {packRoofs} from '../scripts/auckland/packed-roofs.mjs'

const {world,get,area}=district(),eye={}
const app=Object.assign(Object.create(Stream.prototype),{
  world,view:{camera:{position:eye}},marina:{},traffic:{used:false},trains:{},
  gardenSteps:new GardenSteps(),groups:new Map(),obstacles:new Map(),ready:[],stats:{compile:0}
})
const stats={paths:0,crossings:0,posts:0,clear:Infinity,step:0}
const ids=[[-1379647532,'-4_4'],[-1095282051,'9_13'],[-1069510309,'2_13']]
for(const [id,key] of ids){
  const s=get(key),r=s.b.find(q=>q[0]===id),site=identitySite(r)
  assert.equal(site.source[6],1)
  assert.equal(r[6],11)
  const inside=(x,z)=>within(r[1],x-s.x,z-s.z,.1)
  const m=pathBounds(r[1],.1,s.x,s.z)
  area(m.x,m.z,220)
  assert(!s.d.some(([x,z])=>within(r[1],x,z,.1)))
  assert(![...world.trees(m.x,m.z,84)].some(t=>inside(t.x,t.z)))
  const batch=new District(world,m.x-.01,m.z-.01,.02,0,1)
  homes(batch)
  const packet=batch.finish()
  app.groups.set(id,packet)
  app.reindex=true
  app.apply()
  for(const [x,z] of packet.solids){
    const near=world.roadAt(x,z,9,t=>!(t.flags&6))
    if(near)assert(Math.hypot(x-near.x,z-near.z)>near.road.half+.21,'Post on way '+near.road.id)
    const [u,v]=toVilla(x,z)
    eye.x=u+1
    eye.z=v
    assert(app.blocked(u,v,world.terrain(x,z)-home.alt),'Missing column collision')
    stats.posts++
  }
  if(!site.vault)continue
  let sum=0
  for(const [a,b,c] of site.vault.triangles){
    const [x,,z]=site.vault.top[a],[u,,v]=site.vault.top[b],[s,,t]=site.vault.top[c]
    const cross=(u-x)*(t-z)-(s-x)*(v-z)
    assert(cross>0&&inside((x+u+s)/3,(z+v+t)/3))
    sum+=cross*.5
  }
  assert(Math.abs(sum-771.61)<.01)
  for(const way of world.segments(m.x,m.z,156)){
    if(![12,17].includes(way.k)||way.flags&6)continue
    let prior
    for(let t=.09;t<way.len;t+=.19){
      const x=way.ax+way.tx*t,z=way.az+way.tz*t
      if(!inside(x,z))continue
      const [u,v]=toVilla(x,z)
      eye.x=u-.19*way.tx
      eye.z=v-.19*way.tz
      const foot=app.floor(u,v,prior??world.terrain(x,z)-home.alt)
      if(prior!=null)stats.step=Math.max(stats.step,Math.abs(foot-prior))
      assert(!app.blocked(u,v,foot),'No through access '+way.id)
      prior=foot
      assert.equal(identityTop(site,x,z),site.vault.height(x,z))
      stats.clear=Math.min(stats.clear,identityTop(site,x,z)-.242-foot-home.alt)
      if(way.k===12)stats.paths++
      else stats.crossings++
    }
  }
  // Replay the historical residential palette with the original uncut
  // edge elevations. packRoofs appends the rest of the airport scenery
  // after this building, so compare only the isolated owner here.
  const old=site.source.slice()
  old[6]=7
  old[9]=[old[5],0,12]
  const packed=packRoofs(s.i,s.j,[old]),count=packed.readUInt32LE(0)
  const path=new URL('../Auckland-data/outlook/'+key+'.js',import.meta.url)
  const raw=gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
  const k=16+14*raw.readUInt32LE(8),n=raw.readUInt32LE(k),size=raw.readUInt32LE(k+4)
  const p=raw.subarray(k+8),[first,len]=site.span
  const owner=(bytes,n,i)=>bytes[n*6+i]===4&&bytes[n*7+i]===10
  for(let i=0;i<n;i++)assert.equal(owner(p,n,i),i>=first&&i<first+len)
  assert(!owner(packed.subarray(8),count,len))
  for(let j=0;j<6;j++)assert.deepEqual(p.subarray(j*n+first,j*n+first+len),
    packed.subarray(8+j*count,8+j*count+len))
  const changed=Uint8Array.from(p)
  changed[first]^=1
  assert(!registeredBuildings(s.i,s.j,changed,n,size)?.some(q=>q.r?.[0]===id))
}
assert(stats.paths===586&&stats.crossings>36&&stats.posts===50&&stats.clear>2.66&&stats.step<.2)
console.log(stats)
