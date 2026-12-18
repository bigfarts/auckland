import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {gateDecks} from '../src/auckland/maungawhau-puhi.js'
import {toVilla,home} from '../src/auckland/archive.js'
import {Stream} from '../src/auckland/stream.js'
import {roadLayers} from '../src/auckland/paving.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {puhiRings,puhiLane,puhiRise} from '../src/auckland/maungawhau-court-plan.js'
import {puhiParking} from '../src/auckland/maungawhau-court-cars.js'
import {puhiKerb} from '../src/auckland/maungawhau-puhi-kerb.js'
import {intersects,lengthOf} from '../src/auckland/fleet.js'
import chassis from '../src/auckland/chassis.json' with {type:'json'}

const {area,world}=district()
area(1220,2040,330)
const tile=world.at(1220,2040)
const rings=puhiRings(tile)
assert.equal(puhiRings(tile),rings)
assert.equal(tile.c.length,rings.length)
assert.equal(tile.c.filter((p,i)=>rings[i]!==p).length,1)
const distant=world.at(1192,2040)
assert.equal(puhiRings(distant),distant.c)
for(const p of rings)for(const ring of p){
  assert.equal(ring[0],ring[ring.length-2])
  assert.equal(ring[1],ring[ring.length-1])
}
const survey=roadLayers(new District(world,1140,1920,240,0,1))
assert(survey.kerbs.some(q=>q.rings===rings.find((p,i)=>p!==tile.c[i])))
assert(survey.items.some(p=>puhiLane(p.id)))
assert(survey.items.every(p=>!puhiLane(p.id)||!(p.flags&768)))

let contact=0,clearance=Infinity,checks=0
const cars=[]
for(let ox=1140;ox<=1260;ox+=60)for(let oz=1920;oz<=2040;oz+=60){
  const b=new District(world,ox,oz,60,0,1)
  puhiParking(b)
  for(const [id,kind,x,y,z,yaw,pitch,bank] of b.cars){
    const tx=Math.sin(yaw),tz=Math.cos(yaw),east=x>1236
    const car={at:{x,z},tx,tz,kind,id,y}
    assert(!cars.some(q=>q.id===id||intersects(q,car)))
    cars.push(car)
    const model=chassis[kind]
    const length=lengthOf(id,kind),s=length/model.length
    const point=(u,v)=>[x+tx*u+tz*v,z+tz*u-tx*v]
    for(const u of model.axles)for(const sign of [-1,1]){
      const v=sign*model.track*s
      const h=groundAt(b,...point(u*s,v))+(east?0:.132)
      const top=y+.005+Math.tan(pitch)*u*s+bank*v
      contact=Math.max(contact,Math.abs(h-top))
      checks++
    }
    for(const t of [-.508,0,.508])for(const v of [-.984,.984]){
      const d=sealDistance(world,...point(t*length,v),1.2)
      clearance=Math.min(clearance,east?-d:d)
    }
  }
}
assert.equal(cars.length,20)
assert.equal(checks,80)
assert(contact<.039)
assert(clearance>.15)
for(const lod of [1,2,3]){
  const other=[]
  for(let ox=1140;ox<=1260;ox+=60)for(let oz=1920;oz<=2040;oz+=60){
    const b=new District(world,ox,oz,60,lod,1)
    puhiParking(b)
    other.push(...b.cars.map(c=>c[0]))
  }
  assert.deepEqual(other,cars.map(c=>c.id))
}

const path=Object.assign(Object.create(Stream.prototype),{world,marina:{},obstacles:new Map(),
  traffic:{used:false},trains:{},view:{camera:{position:{x:0,y:0,z:0}}},gardenSteps:{at:()=> -Infinity,rebuild(){}},
  stats:{compile:0},ready:[],reindex:true,groups:new Map()})
for(let ox=1080;ox<=1200;ox+=120)for(let oz=1920;oz<=2040;oz+=120){
  const b=new District(world,ox,oz,120,0,1)
  puhiKerb(b)
  path.groups.set(ox*8192+oz,{solids:b.obstacles})
}
path.apply(1)
let maxFit=0
for(const {a,b,c,d} of gateDecks)for(const [l,r] of [[a,d],[b,c]]){
  for(const u of [.111,.333,.5,.667,.889]){
    const [x,y,z]=l.map((h,i)=>h+(r[i]-h)*u)
    const measured=path.floor(...toVilla(x,z))+home.alt
    maxFit=Math.max(maxFit,Math.abs(y-measured))
  }
}
assert(maxFit<.001)
for(const a of [-.76,0,.76]){
  let prior=.132
  for(let j=0;j<=180;j++){
    const x=1228.07+10.831*j/180-.264*a,z=2046.73+2.851*j/180+.965*a
    const h=puhiRise(x,z,sealDistance(world,x,z,1.2))
    if(j>48&&j<132)assert.equal(h,0)
    assert(Math.abs(h-prior)<.009)
    prior=h
  }
  assert.equal(prior,.132)
}

function routes(){
  const result=[]
  function line(name,points){
    const marked=[]
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[a,b]=points[i]
      const n=Math.ceil(Math.hypot(a-x,b-z)*16)
      for(let k=0;k<n;k++)marked.push([x+(a-x)*k/n,z+(b-z)*k/n])
    }
    result.push([name,marked])
  }
  line('Court step free',[[1247.45,1974.61],[1244.11,1984.88],[1241.23,1998.31],[1239.88,2006.12],[1238.11,2015.10],[1236.33,2025.53],[1234.26,2034.04],[1232.14,2039.62],[1228.99,2045.63],[1225.63,2050.74],[1224.22,2053.11],[1222.87,2054.4],[1221.54,2054.69],[1223.9,2058.1],[1226.49,2062.01],[1226.15,2065.31],[1225.37,2068.93],[1225.08,2074.481],[1224.878,2078.45]])
  for(const a of [-.76,0,.76]){
    line('Court zebra '+a,[[1228.07-.264*a,2046.73+.965*a],[1238.901-.259*a,2049.581+.966*a]])
  }
  line('Court side return',[[1231.6,2064.771],[1230.29,2064.608],[1228.884,2065.478],[1228.67,2066.738],[1228.441,2069.97],[1227.923,2073.68]])
  line('Court wheel',[[1208.22,2065.02],[1209.37,2062.52],[1210.994,2059.296],[1214.23,2057.853],[1218.424,2058.660],[1221.537,2059.433],[1224.84,2060.354],[1226.748,2061.753],[1226.151,2065.31]])
  return result
}
let count=0,maxStep=0
const eye=path.view.camera.position
for(const [name,line] of routes()){
  for(const list of [line,line.slice().reverse()]){
    let prior=null
    for(const [x,z] of list){
      const [a,b]=toVilla(x,z)
      const y=path.floor(a,b,prior)
      assert(Number.isFinite(y)&&!path.blocked(a,b,prior),String([name,x,z,y]))
      maxStep=Math.max(maxStep,Math.abs(y-(prior??y)))
      prior=y
      eye.x=a;eye.y=y+1.67;eye.z=b
      count++
    }
  }
}
assert(maxStep<.201)

console.log('Maungawhau visitor court',count,'walk samples,',cars.length,'vehicles,',checks,
  'tyres, peak tyre residual',contact.toFixed(3),'m, peak step',maxStep.toFixed(3),'m')
