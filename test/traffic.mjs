import {readFootways} from './district-footways.mjs'
// Exercise actual survey lanes, moving traffic and kerb parking. The
// optional long run spans five light cycles at every sampled locality.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Transport} from '../src/auckland/transport.js'
import {Freeways} from '../src/auckland/freeways.js'
import {Bridges} from '../src/auckland/bridges.js'
import {Region} from '../src/auckland/world.js'
import {District} from '../src/auckland/batch.js'
import {toRegion,unpackSheet} from '../src/auckland/archive.js'
import {StreetTraffic} from '../src/auckland/street-traffic.js'
import {streetsNear,aspect,roadLevel} from '../src/auckland/junctions.js'
import {streetParking} from '../src/auckland/parking.js'
import {intersects} from '../src/auckland/fleet.js'

const url=name=>new URL('../Auckland-data/'+name+'.js',import.meta.url)
const read=name=>gunzipSync(Buffer.from(readFileSync(url(name),'utf8').split('"')[3],'base64'))
const world=new Region()
world.transport=new Transport(read('transport'))
world.motorways=new Freeways(read('freeways'))
world.bridges=new Bridges(JSON.parse(read('bridges').toString()),world.motorways)
function area(x,z){
  world.tiles.clear()
  for(let i=Math.floor((x-570)/1200);i<=Math.floor((x+570)/1200);i++)
    for(let j=Math.floor((z-570)/1200);j<=Math.floor((z+570)/1200);j++){
      const key=i+'_'+j
      if(existsSync(url('sheets/'+key)))world.tiles.set(key,unpackSheet(read('sheets/'+key),false,existsSync(url('roofs/'+key))?read('roofs/'+key):null,
      existsSync(url('earth/'+key))?read('earth/'+key):
      existsSync(url('grades/'+key))?read('grades/'+key):null,readFootways(key)))
    }
}
function parking(x,z){
  const all=[]
  for(let a=Math.floor((x-238)/60)*60;a<x+238;a+=60)for(let b=Math.floor((z-238)/60)*60;b<z+238;b+=60){
    const d=new District(world,a,b,60,1,1)
    streetParking(d)
    for(const [id,kind,x,y,z,yaw] of d.cars){
      const p={id,kind,at:{x,y,z},y,tx:Math.sin(yaw),tz:Math.cos(yaw)}
      assert(!all.some(c=>intersects(c,p)),'Overlapping parked cars at '+x+','+z)
      all.push(p)
    }
  }
  return all
}
for(let i=0;i<48;i++){
  assert.equal(aspect(i,0),aspect(i+24,1))
  assert(!(aspect(i,0)&&aspect(i,1)))
}
// Mid-block signals use two surveyed approaches and one crossing.
area(-216,3130)
const crossing=streetsNear(world,-216,3130,128)
const active=[...crossing.nodes.values()].filter(j=>j.gate&&Math.hypot(j.x+216,j.z-3130)<39)
assert.equal(active.length,1)
assert.equal(active[0].in.length,2)
assert(Math.hypot(active[0].x+216.1,active[0].z-3130.25)<.1)
// At a multi-level crossing a vehicle follows its own surveyed deck.
area(561,177)
const karangahape=streetsNear(world,561,177,96)
const link=[...karangahape.links.values()].find(e=>e.id===8371382)
assert(link)
assert(Math.abs(roadLevel(world,561,177,link)-64.8)<.45)

const full=process.argv.includes('--long')
const [x0,z0]=toRegion(-28.952,-.341)
const views=[[x0,z0],[-186,2993],[1130,-911],[4247,-3190],[-5997,5650],[15843,4637],
  [2337,-7079],[7239,-795],[3024,7411],[651,360],[2951,15177]]
const scenes=full?views:views.slice(0,3)
const duration=full?270:62
for(const [x,z] of scenes){
  area(x,z)
  const parked=parking(x,z)
  for(const p of parked){
    // A named service lane can be a mapped entrance to a parking court.
    // These have separate records from the unsigned driveway network.
    const {x,z}=p.at
    const lane=world.roadAt(x,z,.1,e=>e.k===9&&e.name&&!(e.flags&6))
    assert.ok(!lane,'Vehicle parked inside '+lane?.road.name+' at '+x+','+z)
  }
  const traffic=new StreetTraffic(world)
  traffic.plan(x,z,0)
  const history=new Map(),passes=new Set()
  const h=world.terrain(x,z)
  let frames=0,speed=0
  for(let step=0;step<duration*12;step++){
    const t=step/12
    traffic.frame(x,h,z,t,step===0?0:1/12,()=>{})
    const cars=traffic.cars
    for(let i=0;i<cars.length;i++){
      const c=cars[i],was=history.get(c)
      assert(Number.isFinite(c.y+c.pitch+c.roll+c.yaw+c.speed))
      if(was)assert(Math.hypot(was.x-c.at.x,was.z-c.at.z)<2.51,'Vehicle position jumped')
      history.set(c,c.at)
      if(c.speed>.5&&Math.hypot(c.at.x-x,c.at.z-z)<25)passes.add(c.id)
      speed+=c.speed
      frames++
      if(step%2)continue
      for(let j=i+1;j<cars.length;j++)if(intersects(c,cars[j]))
        assert.fail('Moving pair at '+[c.at.x,c.at.z,c.id,cars[j].id,t])
      for(const p of parked)if(intersects(c,p))assert.fail('Parked collision at '+[c.at.x,c.at.z,p.id,t])
    }
  }
  const mean=speed/frames
  assert(mean>1.75,'Persistent queue near '+[x,z])
  if(x===x0)assert(passes.size>=5,'Traffic disappeared on Picton')
  console.log(Math.round(x),Math.round(z),parked.length,'parked,',history.size,'drivers,',passes.size,'near passes,',mean.toFixed(2),'m/s')
}
