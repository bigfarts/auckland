import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {blocks} from '../src/auckland/outlook-build.js'
import {packRoofs} from '../scripts/auckland/packed-roofs.mjs'
import {pembridgeHouse,entranceDeck} from '../src/auckland/architecture-pembridge.js'
import {pembridge,rearCanopy,pemPoint,datum,entrance,entranceLink} from '../src/auckland/architecture-pembridge-plan.js'

const {world,area}=district()
const [x,z]=pemPoint(entrance,0)
area(x,z,251)
const rows=world.at(x,z).b.filter(m=>m[0]===pembridge||m[0]===rearCanopy)
assert.equal(rows.length,2)
const skyline=blocks([[1,-1,rows]])
const packed=packRoofs(1,-1,rows)
const count=packed.readUInt32LE(0)
assert.equal(skyline.position.length,3*count)
assert(skyline.position.every(Number.isFinite))
assert(skyline.index.every(k=>k<count))
assert(packed.length<48000)
const key=(x,y,z)=>[Math.round((x-1800)*32),Math.round(y*32),Math.round((z+600)*32)].join(',')
const coarse=new Set()
for(let k=0;k<count;k++){
  const p=[]
  for(let j=0;j<3;j++)
    p.push((packed[8+count*2*j+k]|packed[8+count*(2*j+1)+k]<<8)<<16>>16)
  coarse.add(p.join(','))
}
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
const gardenSteps=new GardenSteps()
const triangles=[]
const crossing=world.bridges.at(...pemPoint(entrance,-2),48,datum)
assert.equal(crossing.route.id,entranceLink)
for(let level=0;level<3;level++){
  const b=new District(world,1560,-180,60,level,1)
  for(const id of [pembridge,rearCanopy,-433207789,-433207850])assert(pembridgeHouse(b,id))
  assert(entranceDeck(b,crossing))
  const data=b.finish()
  const vertices=new Set()
  let faces=0
  for(const {p,i,u} of data.parts){
    assert(p.every(Number.isFinite)&&u.every(Number.isFinite))
    assert(i.every(t=>t<p.length/3))
    faces+=i.length/3
    for(let t=0;t<p.length;t+=3)vertices.add(key(p[t]+b.ox,p[t+1],p[t+2]+b.oz))
  }
  triangles.push(faces)
  if(level===0){
    for(const s of ['38','PEMBRIDGE'])assert(data.labels.some(l=>l[0]===s))
    assert(data.solids.length>=30)
    gardenSteps.rebuild([data])
    assert.equal(data.gardenSteps[0].steps.length,10)
  }
  // Quantised ridge corners, eaves, top light and sloping carport roofs
  // must survive every change of level including the packed skyline.
  for(const [u,v,h] of [[-.143,-.158,57.428],[4.172,4.542,60.077],[12.49,17.031,60.077],
    [2.538,6.383,59.104],[5.156,10.7865,59.184],[.039-.044,21.7-.0185,47.675],
    [18.091+.044,22.57-.0185,47.465]]){
    const [a,c]=pemPoint(u,v),point=key(a,h,c)
    assert(vertices.has(point),'Missing walking roof point '+[u,v,h])
    assert(coarse.has(point),'Missing skyline roof point '+[u,v,h])
  }
}
triangles.push(skyline.index.length/3)
const app=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
  gardenSteps
})
let samples=0,rise=0
function walk(steps,at,limit){
  for(const reversed of [false,true]){
    let prior=null
    for(let j=0;j<=steps;j++){
      const t=(reversed?steps-j:j)/steps
      const [u,v]=at(t),[a,c]=toVilla(...pemPoint(u,v))
      const h=app.floor(a,c,prior)
      assert(!app.blocked(a,c,prior),'Obstructed pass at '+[u,v])
      if(prior!=null){
        const delta=Math.abs(h-prior)
        assert(delta<=limit,'Discontinuity '+delta+' at '+[u,v])
        rise=Math.max(rise,delta)
      }
      if(v>=-3&&v<=1)assert(Math.abs(h+home.alt-datum)<.013)
      prior=h
      samples++
    }
  }
}
for(const u of [-.486,0,.486])walk(168,t=>[entrance+u,-6.231+7.187*t],.061)
for(const v of [-5.3,-4.921,-4.433])walk(480,t=>[-8.752+25.816*t,v],.083)
for(const u of [7.33,8.176,9.782])walk(362,t=>[u,23.657+18.123*t],.162)
for(const u of [7.991,8.332,8.717])walk(70,t=>[u,21.958+2.315*t],.172)
for(const off of [-.777,.777]){
  const [a,c]=toVilla(...pemPoint(entrance+off,-1.747))
  assert(app.blocked(a,c,datum-home.alt),'Side rail not enforced')
}
console.log('Pembridge Apartments',{triangles,bytes:packed.length,samples,rise})
