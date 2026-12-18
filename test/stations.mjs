// node test/stations.mjs [--mesh]
// Verify the walking paths in both directions with the last *actual*
// level as input. A point sampled at its final height can hide an
// unwalkable first tread whenever a staircase overlaps its landing.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {platforms,stations,trainStations,platformAt,groundPoint,sides,sideV,
  surface,section,number} from '../src/auckland/station-index.js'
import {connections,connectionAt,tread} from '../src/auckland/station-routes.js'
import {stationBlocked,stationFloor,stationLabel} from '../src/auckland/station-walk.js'
import {lynnFloor} from '../src/auckland/streetscape-lynn-levels.js'
import {layout} from '../src/auckland/station-layout.js'
import {dryStations} from '../src/auckland/station-terrain.js'
import {stationLights} from '../src/auckland/station-lights.js'

const centres=JSON.parse(readFileSync(new URL('../scripts/auckland/station-centres.json',import.meta.url)))
assert.equal(Object.keys(centres).length,98)
assert.equal(stations.size+1,45)
assert.equal(trainStations.length,stations.size)
let longest=0
for(const [code,c] of Object.entries(centres)){
  const want=c.y+.75
  const p=platformAt(c.px,c.pz,want)
  const id=code+' '+c.name+' '+c.platform
  if(c.name!=='New Lynn'){
    assert.ok(p&&p.name===c.name,id)
    assert.ok([p.strip.low,p.strip.high].includes(c.platform),id)
  }
  const floor=p?.y??lynnFloor(c.px,c.pz,want)
  longest=Math.max(longest,Math.abs(floor-want))
  // A point 1.5 metres behind the lip can be slightly higher or lower
  // than the lip itself due to crossfall between the tracks.
  assert.ok(floor!=null&&Math.abs(floor-want)<.074,id+' elevation')
}
for(const p of trainStations){
  const level=stationFloor(p.x,p.z)
  assert.ok(Number.isFinite(level),p.name+' arrival')
  assert.equal(stationBlocked(p.x,p.z,level),false,p.name+' arrival blocked')
  assert.ok(stationLabel(p.x,p.z,level).startsWith(p.name),p.name+' arrival label')
}

let checked=0
for(const [i,q] of connections.entries()){
  const n=Math.ceil(q.span/.118)
  const pad=q.guards?.244:0
  assert.ok(q.span>pad*2&&q.width>.79,q.s.name+' walkway '+i)
  const offsets=q.centreRail||q.escalator===2?[.688,-.688]:[0]
  for(const side of offsets)for(const reverse of [false,true]){
    let prior=reverse?q.y+q.rise:q.y
    for(let j=0;j<=n;j++){
      const d=pad+(reverse?n-j:j)*(q.span-2*pad)/n
      const x=q.x+q.tx*d-q.tz*side,z=q.z+q.tz*d+q.tx*side
      const y=tread(q,d),height=stationFloor(x,z,prior)
      if(stationBlocked(x,z,prior)||height==null||Math.abs(y-height)>.25||Math.abs(height-prior)>.36){
        const picked=connections.indexOf(connectionAt(x,z,prior)?.route)
        assert.fail(q.s.name+' path '+i+' at '+d.toFixed(2)+' m, floor '+height+
          ', expected '+y+', previous '+prior+', selected '+picked)
      }
      prior=height
      checked++
    }
  }
}
let aisles=0
for(const s of platforms){
  const {boards}=layout(s)
  for(const board of boards){
    assert.ok([board.x,board.y,board.z,board.height].every(Number.isFinite))
  }
  for(const side of sides(s)){
    const label=s.name+' platform '+number(s,side)
    assert.ok(boards.some(b=>b.platform===number(s,side)),label+' displays')
    for(let u=s.left+.483;u<s.right-.481;u+=.352){
      const p=section(s,u)
      const open=[.96,1.228,1.484,1.637].some(d=>{
        const v=sideV(p,side,d),[x,z]=groundPoint(s,u,v),y=surface(p,v)
        return !stationBlocked(x,z,y)&&Math.abs(stationFloor(x,z,y)-y)<.23
      })
      assert.ok(open,label+' aisle blocked at '+u.toFixed(2))
      aisles++
    }
  }
}
assert.ok(stationLights.length>450&&stationLights.every(p=>p.every(Number.isFinite)))
const mask=new Uint8Array(512*512)
assert.ok(dryStations(mask,1210,-1670))
assert.ok(mask.some(Boolean)&&mask.some(v=>!v))
assert.equal(dryStations(mask,8000,1700),false)

if(process.argv.includes('--mesh')){
  const {District}=await import('../src/auckland/batch.js')
  const {stationMeshes}=await import('../src/auckland/station-build.js')
  let faces=0
  for(const [name,strips] of stations){
    const s=strips[0]
    const ground=section(s,0).ay-.992
    for(const level of [0,1,2]){
      // Use the actual block dimensions and local coordinates so
      // ownership, edge clipping and partial mezzanines are exercised.
      const points=[...strips.map(p=>[p.x,p.z]),...connections.filter(q=>q.s.name===name)
        .map(q=>[q.x+q.tx*q.span*.5,q.z+q.tz*q.span*.5])]
      const visited=new Set()
      for(const [x,z] of points){
        const i=Math.floor(x/60),j=Math.floor(z/60),id=i*65536+j
        if(visited.has(id))continue
        visited.add(id)
        const b=new District({terrain:()=>ground},i*60,j*60,60,level,1)
        stationMeshes(b)
        const data=b.finish()
        for(const part of data.parts){
          const label=name+' '+level+' '+part.id
          assert.ok(part.p.every(Number.isFinite)&&part.u.every(Number.isFinite),label+' vertices')
          assert.equal(part.p.length,part.c.length,label+' colours')
          assert.equal(part.p.length,part.n.length,label+' normals')
          assert.equal(part.p.length*2,part.u.length*3,label+' texture coordinates')
          assert.ok(part.i.every(k=>k*3<part.p.length),label+' indices')
          faces+=part.i.length/3
        }
      }
    }
  }
  console.log('Station worker mesh triangles checked',faces)
}
console.log('45 stations, 98 boarding locations, maximum centre residual',Math.round(longest*1000),'mm')
console.log(connections.length,'paths,',checked,'walk samples,',aisles,'clear aisle sections')
