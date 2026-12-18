// Walk-level geometry, old packed sheets and fresh generated skyline
// records must describe the same six retail complexes.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {withSeed} from '../src/mesh.js'
import {District} from '../src/auckland/batch.js'
import {hash} from '../src/auckland/world.js'
import {profile} from '../src/auckland/architecture-elevation.js'
import {apartmentProfile} from '../src/auckland/architecture-apartment-plan.js'
import {hallSites} from '../src/auckland/architecture-hall-data.js'
import {hallLayout} from '../src/auckland/architecture-hall-plan.js'
import {hallPages} from '../src/auckland/architecture-hall-pages.js'
import {oldHalls} from '../src/auckland/architecture-hall-far.js'
import {retailLevels} from '../src/auckland/architecture-hall-mass.js'
import {localHall} from '../src/auckland/architecture-hall-front.js'
import {commercial} from '../src/auckland/architecture-commercial.js'
import {lobbyEntries,retailEntrances} from '../src/auckland/architecture-lobby-entry.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {roofColour} from '../src/auckland/homes.js'
import {formerWalls} from '../src/auckland/architecture-retail-walls.js'
import {outdoorWalls} from '../src/auckland/architecture-retail-partitions.js'
import {retailWalk,insideArcade} from '../src/auckland/architecture-walk.js'
import {edges,corners} from '../src/auckland/roofs.js'
import {upperFloors} from '../src/auckland/architecture-towerlines.js'

const read=(kind,key)=>gunzipSync(Buffer.from(readFileSync('Auckland-data/'+kind+'/'+key+'.js','utf8').split('"')[3],'base64'))
let partitions=0,retained=0,skyline=0
for(const [key,hashes]of Object.entries(formerWalls)){
  const raw=read('sheets',key)
  const lines=JSON.parse(raw.subarray(-raw.readUInt32LE(16))).l
  const [i,j]=key.split('_').map(Number)
  const outdoor=outdoorWalls(i,j,lines)
  const removed=lines.filter(row=>!outdoor.includes(row))
  for(const [kind,height,name,p]of removed){
    assert.equal(kind,5)
    assert.equal(height,0)
    assert.deepEqual(p.slice(0,2),p.slice(-2))
    // A future survey supplies a wall height, moves a vertex, records a
    // retaining face instead, or changes the name. Each must survive.
    const revised=[[kind,9,name,p],[kind,0,name,[p[0]+1,...p.slice(1)]],
      [kind,0,name+' b',p],[6,0,name,p],[kind,0,name,p.slice(2)]]
    assert.deepEqual(outdoorWalls(i,j,revised),revised)
  }
  assert.equal(removed.length,hashes.length)
  partitions+=removed.length
  retained+=outdoor.filter(r=>r[0]===5||r[0]===6).length
}

for(const [key,rows]of Object.entries(hallPages)){
  const raw=read('outlook',key)
  const [i,j]=key.split('_').map(Number)
  const offset=16+14*raw.readUInt32LE(8)
  const data=raw.subarray(offset+8)
  const [n,len]=rows
  const stale=oldHalls(i,j,data,n,len,null)
  assert.equal(stale.length,rows.length-2)
  const copy=data.slice().map(x=>x)
  for(const row of stale)copy[row.first]^=4
  assert.equal(oldHalls(i,j,copy,n,len,null),null)
  const {city}=outlook(raw)
  assert(city.index.every(q=>q<city.position.length/3))
  skyline+=stale.length
}

const {area,world}=district()
const targets=[[3824531,-3674,-13976],[3860165,-3615,-14967],[4679330,-3186,-14052],
  [4097344,13969,8461],[4678993,10587,14856],[3674354,-10591,2532]]
const triangles=[0,0,0],labels=[0,0,0]
let doors=0,bays=0,samples=0
for(const [id,x,z]of targets){
  area(x,z,422)
  const m=[...world.houses(x,z,180)].find(q=>q.id===id)
  assert(m)
  const p=profile(m)
  assert.equal(p.hall,hallSites[id])
  assert(!p.residential&&!apartmentProfile(m,p).suite)
  assert.deepEqual(lobbyEntries(world,m),[])
  const entries=retailEntrances(world,m)
  const walk=retailWalk(m,world)
  if(p.hall.inset)assert(walk.lines?.length)
  const r=retailLevels(m.r)
  const low=r[2]*.1
  const levels=upperFloors(m.s,p,r[3]*.1,r[10]||[])
  if(id===3824531){
    assert(levels.some(q=>q.h===16.6&&q.walls.some(e=>e.x>-3461)))
  }
  if(id===4679330)assert.equal(levels.length,3)
  for(const door of entries){
    assert(door.width>.88&&door.cross<=.248&&door.approach<=.354)
    for(let k=0;k<11;k++){
      const d=.574+k*.092
      const a=door.x+door.nx*d,c=door.z+door.nz*d
      const wall=world.blocked(a,c,.188,q=>!insideArcade(q,a,c,.188,world))
      assert(!wall,'Blocked entrance '+[id,door.x,door.z,d])
      samples++
    }
  }
  doors+=entries.length
  for(let level=0;level<3;level++){
    const b=new District(world,x-286,z-286,572,level,1)
    const ring=corners(m.r[1],m.s),walls=edges(ring)
    const front=hallLayout(b,m,p)
    assert.deepEqual(front.units.filter(q=>q.main.door).map(q=>q.main.door),entries)
    if(!level)bays+=front.units.length
    withSeed(hash(m.x,m.z,id),()=>{
      commercial(b,m,ring,walls,low,null,roofColour(m.r[5]))
      localHall(b,m,p,front)
    })
    const result=b.finish()
    for(const part of result.parts){
      assert(part.p.every(Number.isFinite)&&part.u.every(Number.isFinite),part.id)
      assert(part.i.every(q=>q<part.p.length/3))
      assert(part.c.every(q=>(q&0x7c00)!==0x7c00))
      triangles[level]+=part.i.length/3
    }
    for(const [text,,,,,,,,bg,mode]of result.labels){
      assert(text&&((mode==='shopfront')||Number.isFinite(bg)),id+' '+text)
      labels[level]++
    }
  }
}
assert.equal(doors,69)
assert.equal(bays,72)
assert.equal(skyline,targets.length)
assert(partitions>410&&retained>20)
assert(labels[0]>=63&&labels[0]===labels[1])
assert(triangles[2]<triangles[1]&&triangles[1]<triangles[0])
console.log({skyline,bays,doors,samples,partitions,retained,labels,triangles})
