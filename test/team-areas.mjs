// node test/team-areas.mjs
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {streetParking} from '../src/auckland/parking.js'
import {treesIn} from '../src/auckland/forest.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {Stream} from '../src/auckland/stream.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {teamBank} from '../src/auckland/streetscape-team-bank.js'
import {teamAreas,teamPaving,westPitch,eastPitch} from '../src/auckland/streetscape-team-areas.js'
import {within} from '../src/auckland/world.js'
import {deck} from '../src/auckland/airport-finish.js'
import {raster} from '../src/auckland/paving.js'
import {roadPage} from '../src/auckland/outlook-routes.js'

const {world,area,get}=district(),s=get('11_4')
area(13350,5800,235)
assert(teamAreas(s))
for(const change of [
  q=>q.b.find(r=>r[0]===4063082)[1][3]++,
  q=>q.b.find(r=>r[0]===4063809)[4]++,
  q=>q.a.find(r=>r[0]===4&&r[2][0]===582)[2][2]++,
  q=>q.r.find(r=>r[0]===1182155692)[7][13]++,
  q=>q.d.push([201,974,'New address'])
]){
  const q=structuredClone(Object.fromEntries(['b','r','i','j','d','a'].map(k=>[k,s[k]])))
  change(q)
  assert(!teamAreas(q),change.toString())
  const b=new District({at:()=>q},13304,5735,120,0,1)
  teamPaving(null,deck,b)
  teamBank(b)
  assert(!b.finish().parts.length)
}

const saved=globalThis.OffscreenCanvas,inks=[],paths=[]
class Probe{
  getContext(){return new Proxy(this,{get:(o,k)=>o[k]??(()=>{})})}
  getImageData(x,z,w,h){return {data:new Uint8ClampedArray(w*h*4)}}
  createImageData(w,h){return this.getImageData(0,0,w,h)}
  createLinearGradient(){return {addColorStop(){}}}
  createRadialGradient(){return this.createLinearGradient()}
  getTransform(){return {a:1,b:0,c:0,d:1,e:0,f:0}}
  measureText(t){return {width:t.length*21}}
  transform(a,b,c,d,x,z){
    this.chosen=[westPitch,eastPitch].find(p=>p[3]===a&&p[4]===b&&c===-b&&d===a)
    if(Array.isArray(this.chosen)){
      const offset=x<1200
      assert.equal(x,this.chosen[1]-(offset?s.x:0))
      assert.equal(z,this.chosen[2]-(offset?s.z:0))
    }
  }
  restore(){this.chosen=null}
  beginPath(){this.p=[]}
  moveTo(x,z){if(Array.isArray(this.chosen))this.p.push(x,z)}
  lineTo(x,z){if(Array.isArray(this.chosen))this.p.push(x,z)}
  fill(){if(Array.isArray(this.chosen)){inks.push(this.fillStyle);paths.push(this.p)}}
}
const file=new URL('../Auckland-data/sheets/11_4.js',import.meta.url)
const bytes=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
let footprints
try{
  globalThis.OffscreenCanvas=Probe
  for(const [size,level] of [[60,0],[48,1],[120,1],[120,2],[0,0],[0,1]]){
    paths.length=inks.length=0
    if(size)raster(new District(world,13350-size/2,5800-size/2,size,level,1),96)
    else roadPage(bytes,128,!!level)
    assert.deepEqual(inks,size?[deck.old,deck.old,deck.concrete,deck.old,deck.concrete,deck.concrete,'rgb(29,204,236)']:
      ['#00ba00','#00ba00','#00cf00','#00ba00','#00cf00','#00cf00'])
    footprints??=paths.slice()
    assert.deepEqual(paths,footprints.slice(0,size?7:6))
  }
}finally{globalThis.OffscreenCanvas=saved}
const [blue,concourse,ramp,rear,landing,green,training]=footprints
assert(within(ramp,26,46)&&within(ramp,51,46)&&!within(ramp,39,48))
assert(within(rear,-31,47)&&!within(rear,-40,46)&&!within(rear,-31,49.5))
assert(within(concourse,43,39)&&within(concourse,43,52)&&!within(concourse,43,45))
assert(within(concourse,0,32)&&within(concourse,0,60))
assert(!within(concourse,0,29)&&!within(concourse,0,62)&&!within(concourse,25,46))
for(let u=-16;u<=16;u+=.25){
  assert(within(blue,u,-30.314)&&within(blue,u,-34.55))
  assert(within(green,u,30.207)&&within(green,u,33.35))
  assert(within(training,u,35)&&within(training,u,56))
}
assert(within(landing,0,-35)&&!within(landing,0,-33.2))
assert(!within(training,0,34)&&!within(training,0,57))

const pos=([,x,z,c,d],u,v)=>[x+c*u-d*v,z+d*u+c*v]
const eye={x:0,z:0}
const walk=Object.assign(Object.create(Stream.prototype),{
  world,groups:new Map(),marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
  gardenSteps:new GardenSteps(),view:{camera:{position:eye}},ready:[],stats:{compile:0},reindex:true
})
const profile={},surface={}
for(const [size,level]of [[60,0],[120,1],[120,2]]){
  let hits=0,triangles=0
  const steps=[],xyz=[]
  for(let x=13200;x<13440;x+=size)for(let z=5640;z<6000;z+=size){
    const b=new District(world,x,z,size,level,1)
    teamBank(b)
    const {parts,solids,gardenSteps}=b.finish()
    if(!parts.length)continue
    hits+=solids.length
    for(const q of parts){
      assert(q.p.every(Number.isFinite))
      triangles+=q.i.length/3
      for(const i of q.i)xyz.push([x+q.p[3*i],q.p[3*i+1]-.132,z+q.p[3*i+2]])
    }
    for(const p of gardenSteps||[]){
      assert.equal(p.steps.length,14)
      for(let j=0;j<p.steps.length;j+=2){
        const y=p.steps[j+1]
        for(let v=-p.half;v<=p.half+.0001;v+=p.half/20)for(const t of [p.steps[j-2]??0,p.steps[j]]){
          const ground=groundAt(b,p.x+t*p.tx+v*p.tz,p.z+t*p.tz-v*p.tx)+.132
          assert(y>ground&&y-ground<.434,[level,j,y,ground].join())
        }
      }
      steps.push(p)
    }
    if(level)continue
    const tile=new District(world,x,z,size,level,1)
    for(const build of [homes,streetscape,streetParking])build(tile)
    treesIn(tile,true)
    walk.groups.set(x+'_'+z,{solids:tile.obstacles,gardenSteps:tile.gardenSteps})
  }
  assert.equal(steps.length,level===2?0:2)
  assert.equal(hits,9)
  assert(triangles<=(level===2?220:590))
  profile[level]=steps
  surface[level]=xyz
}
assert.deepEqual(profile[0],profile[1])
walk.apply(1)
let free=0,worst=0
const solid=(p,u,v)=>walk.blocked(...toVilla(...pos(p,u,v)).slice(0,2))
for(let u=-13.5;u<=13.5;u+=.1)assert(solid(eastPitch,u,-38.056))
for(const side of [-1,1]){
  assert(solid(eastPitch,side*14.52,-37.04))
  assert(solid(westPitch,side<0?-16.3:16.69,45.6))
}
for(const [row,v] of [[westPitch,33],[eastPitch,-35]]){
  for(let u=-17;u<=17;u+=.2){
    const lane=world.roadAt(...pos(row,u,v),3.5,r=>r.id===1182155692)
    assert(lane&&!walk.blocked(...toVilla(lane.x,lane.z).slice(0,2)),[u,v,lane?.d].join())
    free++
  }
}
for(const p of profile[0])for(const side of [-.44,0,.44])for(const dir of [-1,1]){
  let prior
  for(let j=-5;j<=92;j++){
    const t=dir>0?j*.04:3.48-j*.04
    const [x,z]=toVilla(p.x+t*p.tx+side*p.tz,p.z+t*p.tz-side*p.tx)
    assert(!walk.blocked(x,z,prior))
    const h=walk.floor(x,z,prior)
    const k=p.steps.findIndex((v,i)=>!(i&1)&&t<=v+.013)
    if(t>0&&k>=0)assert(Math.abs(h+home.alt-p.steps[k+1])<.003)
    if(prior!=null)worst=Math.max(worst,Math.abs(h-prior))
    prior=h
    eye.x=x
    eye.z=z
    free++
  }
}
assert(worst<.2,worst)
if(process.argv.includes('--surface'))
  console.log(JSON.stringify({footprints:[blue,concourse,landing,green,training],eastPitch,westPitch,xyz:surface[0],steps:profile[0]}))
else console.log(free,'open positions, maximum change',worst.toFixed(3),'m')
