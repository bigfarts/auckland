// node test/residential-fronts.mjs [--all]
// Rebuild the same surveyed homes at all three streaming levels. Keep
// these tests independent of the exact street or house number assigned
// to an inferred door when new survey data arrives.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {withSeed} from '../src/mesh.js'
import {District} from '../src/auckland/batch.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {hash} from '../src/auckland/world.js'
import {frontage,dwelling} from '../src/auckland/architecture-front.js'
import {roofColour} from '../src/auckland/homes.js'
import {finishes,residence} from '../src/auckland/architecture-residence.js'
import {roomCoordinates} from '../src/auckland/architecture-rooms.js'
import {roomApertures} from '../src/auckland/night-lamps-rooms.js'
import {streetPaint} from '../src/auckland/architecture-home-colour.js'
import {blocks} from '../src/auckland/outlook-build.js'
import {stepPlan,stoopHeight} from '../src/auckland/architecture-steps.js'

function lamps({parts}){
  const children=[]
  for(const {id,p,u} of parts)if(id==='housePane')children.push({
    name:'Auckland housePane',geometry:{attributes:{position:{array:p},uv:{array:u}}},
    matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}
  })
  return roomApertures({children})
}

// An untagged triangle can occur at any point among the normal quads.
// Raised and closed sashes should both provide exactly one full source.
// A tilted fanlight and small opaque door lights must not add spill.
{
  const b=new District(null,0,0,60,0,1)
  const fan=()=>b.face('housePane',0xffffff,[0,1,0],[3,1,0],[1,2,0],null,[0,0,1,0,.5,1])
  function sheet(x,y,t,a,c,z=0,u=0){
    b.face('housePane',0x555555,[x+u,y,z],[x+1,y,z],[x+1,t,z],[x+u,t,z],[u,a,1,a,1,c,u,c])
  }
  fan()
  const room={id:204387,period:'villa'}
  for(const [x,rise] of [[1,0],[4,.281]]){
    const start=b.batch('housePane').u.length
    sheet(x,1+rise,2+rise,rise*.5,.5+rise*.5)
    sheet(x,2,3,.5,1,.046)
    roomCoordinates(b,start,room,{x,y:2})
    fan()
  }
  const g=b.batch('housePane')
  let start=g.u.length
  sheet(7,1,3,0,1)
  sheet(7,2.5,3,.75,1,.121,.5)
  roomCoordinates(b,start,room,{x:7,y:2})
  start=g.u.length
  sheet(10,1,2,0,1)
  roomCoordinates(b,start,room,{x:10,y:2,obscure:true})
  const spill=lamps(b.finish())
  assert.equal(spill.length,24)
  for(const [i,x] of [1,4,7].entries()){
    const a=i*8
    assert.equal(spill[a],x+.5)
    assert(Math.abs(spill[a+1]-2)<.003)
    assert.equal(spill[a+3],hash(x,2,room.id+364)&1023)
    assert.equal(spill[a+6],.5)
    assert(Math.abs(spill[a+7]-1)<.003)
  }
}

const full=process.argv.includes('--all')
const probes=[[-100,-300],[1350,2800],[-8650,-6650],[12650,18300],[14550,12650],
  [-6150,5750],[4200,-3100],[8650,10050],[-10200,2100],[16000,4850],
  [-450,-1050],[17250,23550],[5350,4950],[9150,14050],[-900,1750],
  [12750,38250],[-4600,-30500],[-3200,-14100],[4300,2100],[-5800,-7350],
  [7150,-750],[-1350,300],[-8900,-1900],[3150,7050],[-3050,2650],
  [2250,-7350],[-550,-4750]]
const {area,world}=district()
const totals=[0,1,2].map(()=>({buildings:0,triangles:0,bytes:0,lights:0}))
const samples=new Map(),surfaces=new Set(),fixtures=new Set()
let domesticSigns=0,walls=0,panoramas=0,rows=0,treads=0
function rowSteps(m,f){
  const primary=stepPlan(world,m,f)
  assert.equal(primary.x,f.door.t)
  assert(f.units.some(q=>q.door===f.door))
  const {cx,cz,nx,nz,w}=f.front
  let previous=-w*.5
  for(const unit of f.units){
    assert.equal(previous,unit.l)
    assert(unit.door.t>unit.l+.9&&unit.door.t<unit.r-.9)
    previous=unit.r
    const s=unit.steps
    assert(s.l>=unit.l&&s.r<=unit.r)
    for(let i=0;i<=s.count;i++){
      const u=s.turn&&i?s.originX+s.turn*(i-.5)*s.run:s.x
      const v=i?s.turn?s.originZ:s.depth+(i-.5)*s.run:s.depth*.61
      const y=stoopHeight(world,m,cx+nz*u+nx*v,cz-nx*u+nz*v)
      assert(Math.abs(y-(s.y+s.base-i*s.rise))<.006)
      treads++
    }
  }
  assert.equal(previous,w*.5)
  rows++
}
for(const [x,z] of probes.slice(0,full?probes.length:10)){
  area(x,z,364)
  const zone=new District(world,x-160,z-160,320,0,1)
  const candidates=[...world.houses(x,z,151)].filter(m=>dwelling(m.r)&&m.r[7]<=3)
  const distance=m=>(m.x-x)**2+(m.z-z)**2
  candidates.sort((a,c)=>distance(a)-distance(c))
  let checked=0
  for(const m of candidates){
    const f=frontage(zone,m)
    if(!f?.door||f.period==='shed')continue
    if(f.units)rowSteps(m,f)
    const {period}=f
    samples.set(period,(samples.get(period)||0)+1)
    const seed=hash(m.x,m.z,m.id)
    const outline=corners(m.r[1],m.s),lines=edges(outline)
    let near
    withSeed(seed,()=>{
      const p=finishes(m,period,roofColour(m.r[5]))
      assert(Number.isInteger(p.body)&&p.body>0&&p.body<=0xffffff)
      surfaces.add(p.body)
      near=p.body
    })
    withSeed(seed,()=>{
      // Exercise the packed colour, owner-cell and tenant fields used
      // by scripts/auckland/outlook.mjs, not just a second near lookup.
      const data=m.r.slice(0,15)
      data[5]=roofColour(m.r[5])
      const p=finishes(m,period,data[5],true)
      const form=period==='villa'?11:p.brick?15:p.bungalow?13:12
      data[9]=[p.body,p.salt,form]
      const city=blocks([[m.s.i,m.s.j,[data]]])
      if(!city)return
      streetPaint(city)
      const c=city.colour
      for(let i=0;i<c.length;i+=4)if(c[i+3]===128+form){
        assert.equal((c[i]<<16)+(c[i+1]<<8)+c[i+2],near)
        panoramas++
        break
      }
    })
    for(let level=0;level<=2;level++){
      const b=new District(world,m.x-30,m.z-30,60,level,1)
      withSeed(seed,()=>residence(b,m,outline,lines,m.r[2]*.1,null,roofColour(m.r[5])))
      const mesh=b.finish(),report=totals[level]
      report.buildings++
      for(const {p,u,i,n,c} of mesh.parts){
        assert.equal(i.length%3,0)
        assert.equal(p.length*2,u.length*3)
        assert(p.every(Number.isFinite)&&u.every(Number.isFinite))
        assert(i.every(j=>j<p.length/3))
        report.triangles+=i.length/3
        report.bytes+=p.byteLength+n.byteLength+u.byteLength+c.byteLength+i.byteLength
      }
      const emitters=lamps(mesh)
      assert(emitters.every(Number.isFinite))
      report.lights+=emitters.length/8
      if(level)continue
      for(const label of mesh.labels){
        if(label[9]!=='vinyl')continue
        const owner=(f.units||[f]).find(q=>String(q.number)===String(label[0]))
        assert(owner)
        const {door:d}=owner
        const dx=label[1]+b.ox-d.x,dz=label[3]+b.oz-d.z
        assert(Math.abs(dx*d.nz-dz*d.nx)<1.24)
        assert(Math.abs(dx*d.nx+dz*d.nz-.106)<.013)
        assert(label[5]>0&&label[6]>0)
        domesticSigns++
      }
      for(const light of mesh.canopyLights||[]){
        if(light[6]!==2)continue
        assert(light.every(Number.isFinite))
        assert(light[3]>1.52&&light[3]<2.438)
        const {door:d}=f
        const depth=(light[0]-d.x)*d.nx+(light[1]-d.z)*d.nz
        assert(depth>.12&&depth<.274)
        fixtures.add(light[5])
        walls++
      }
    }
    if(++checked>=(full?18:6))break
  }
}
assert(samples.size>=4&&surfaces.size>=32)
assert(panoramas>totals[0].buildings*.85)
assert(rows>=1&&treads>=2)
assert(domesticSigns>5&&walls>7&&fixtures.size>=2)
assert(totals[0].lights>totals[0].buildings)
assert(totals[1].lights>10)
assert.equal(totals[2].lights,0)
console.log('Residential fronts',Object.fromEntries(samples),'paints',surfaces.size,'number plates',domesticSigns,'wall lights',walls)
console.log('Skyline matches',panoramas,'rows',rows,'landing and tread samples',treads)
console.log('Average triangles / KiB / emitting windows',totals.map(t=>[
  Math.round(t.triangles/t.buildings),Math.round(t.bytes/t.buildings/1024),
  +(t.lights/t.buildings).toFixed(1)]))
