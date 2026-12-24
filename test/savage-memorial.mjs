import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {treesIn} from '../src/auckland/forest.js'
import {ponds} from '../src/auckland/vegetation-ponds.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {publicBlocked,publicFloor} from '../src/auckland/architecture-public-walk.js'
import {savageID,inWorld,savageLine,slabs,water,wing} from '../src/auckland/savage-plan.js'
import {oldSavage} from '../src/auckland/savage-memorial.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'

const {world,area}=district()
area(6812,-1095,225)
const sheet=world.at(6812,-1095)
const record=sheet.b.find(r=>r[0]===savageID)
assert.ok(record)
assert.equal(sheet.l.filter(r=>savageLine(sheet,r[3])).length,9)
let solids
for(const level of [0,1,2]){
  const b=new District(world,6780,-1140,60,level,1)
  homes(b)
  const {parts,solids:obstacles}=b.finish()
  if(!level)solids=obstacles
  let max=-Infinity
  for(const {p,n,i,u} of parts){
    assert.ok(p.every(Number.isFinite)&&n.every(Number.isFinite)&&u.every(Number.isFinite))
    assert.ok(i.every(k=>k*3<p.length))
    for(let k=1;k<p.length;k+=3)max=Math.max(max,p[k])
  }
  assert.ok(Math.abs(max-51.848)<.01)
  assert.equal(parts.find(q=>q.id==='cityPool')?.i.length,6)
  assert.equal([...ponds(b)].length,0)
  // Sample both terrain resolutions including the seam through the
  // pool, behind the lower terrace and at the inside corners of stairs.
  const check=(u,v,y)=>{
    const [x,z]=inWorld(u,v)
    assert.ok(groundAt(b,x,z)+.132<y,'Terrain intrusion at '+[u,v])
  }
  for(const sign of [-1,1]){
    for(const {l,r,a,d,y} of slabs)for(const i of [.01,.5,.99])for(const j of [.01,.5,.99]){
      check(sign*(l+i*(r-l)),a+j*(d-a),y)
    }
    for(let x=10;x<28;x+=.33)check(sign*x,wing(x)+1.52,30.93)
    for(let x=0;x<3.82;x+=.2)for(let v=14.75;v<=38.51;v+=.25)check(sign*x,v,water.y)
  }
}

function clearance(x,z){
  return !solids.some(([a,c,w,d,yaw])=>{
    const dx=x-a,dz=z-c
    return Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw))<w+.201&&
      Math.abs(dx*Math.sin(yaw)+dz*Math.cos(yaw))<d+.201
  })
}
for(const [u,v] of [[0,0],[0,15],[3.71,38],[8.1,22],[8.55,49],[5.8,.61]]){
  const [x,z]=inWorld(u,v)
  assert.ok(publicBlocked(x,z,.22)&&world.blocked(x,z,.22))
}
for(const [x,z] of [[6804.948,-1054.613],[6811.178,-1058.599],[6813.612,-1103.613]]){
  assert.ok(clearance(x,z)&&!world.blocked(x,z,.22)&&publicFloor(x,z,world)!=null)
}

// Exercises both passages through the old residential mask, without
// stepping onto a coping, through a cypress, or over a parapet.
const route=[[0,54.1],[0,52.31],[5.5,52.31],[5.5,40.83],[0,40.83],[5.5,40.83],
  [5.5,12.1],[0,12.1],[0,6.26],[5.16,6.26],[5.16,3.44],[8.6,3.44],
  [8.6,-2.19],[5.16,-2.19],[5.16,-7.44],[0,-7.44],[5.16,-7.44],
  [5.16,-12.16],[0,-12.16],[0,-22.32]]
for(const sign of [-1,1]){
  let prior=null
  for(let k=1;k<route.length;k++){
    const [u,v]=route[k],[a,c]=route[k-1]
    const steps=Math.ceil(Math.hypot(u-a,v-c)*10)
    for(let i=1;i<=steps;i++){
      const [x,z]=inWorld(sign*(a+i*(u-a)/steps),c+i*(v-c)/steps)
      const y=publicFloor(x,z,world)
      assert.ok(y!=null&&clearance(x,z)&&!world.blocked(x,z,.22)&&!publicBlocked(x,z,.22))
      if(prior!=null)assert.ok(Math.abs(prior-y)<.171)
      prior=y
    }
  }
}

const garden=new District(world,6780,-1140,60,0,1)
treesIn(garden)
assert.equal(garden.crowns.filter(t=>t.form==='cypress').length,2)
const direct=blocks([[5,-1,[record]]])
const bytes=readFileSync(new URL('../Auckland-data/outlook/5_-1.js',import.meta.url),'utf8')
const raw=gunzipSync(Buffer.from(bytes.split('"')[3],'base64'))
const {city}=outlook(raw,false)
assert.ok(!city.index.some(k=>k>=96407&&k<96617))
const spot=city.index.filter(k=>city.owner[2*k]===113&&city.owner[2*k+1]===-19)
assert.equal(spot.length,direct.index.length)
for(let i=0;i<spot.length;i++){
  const k=spot[i]*3,t=direct.index[i]*3
  assert.ok(Math.abs(city.position[k]/32+6600-direct.position[t])<.016)
  assert.ok(Math.abs(city.position[k+1]/32-direct.position[t+1])<.016)
  assert.ok(Math.abs(city.position[k+2]/32-600-direct.position[t+2])<.016)
}
const start=16+14*raw.readUInt32LE(8),n=raw.readUInt32LE(start),size=raw.readUInt32LE(start+4)
const p=raw.subarray(start+8)
p[96407]^=1
assert.equal(oldSavage(5,-1,p,n,size,null),null)
console.log('Savage Memorial, pool, garden, terrain, walking routes and panorama passed')
