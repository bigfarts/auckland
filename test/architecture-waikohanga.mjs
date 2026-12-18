import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {blocks} from '../src/auckland/outlook-build.js'
import {waikohanga,flatsBridge} from '../src/auckland/architecture-waikohanga.js'
import {
  waikohangaID,waikohangaLink,flatPoint,anchor,approachHeight,frontageArc,half
} from '../src/auckland/architecture-waikohanga-plan.js'

const {world,area}=district()
area(...anchor,202)
const m=[...world.houses(...anchor,82)].find(m=>m.id===waikohangaID)
assert(m.r[3]>220,'Historic flats must be included in the live skyline')
const skyline=blocks([[1,-1,[m.r]]])
assert(skyline.position.every(Number.isFinite))
assert(skyline.index.every(k=>k<skyline.position.length/3))
const key=(x,y,z)=>[x,y,z].map(t=>Math.round(t*32)).join(',')
const points=(p,ox=0,oz=0)=>{
  const set=new Set()
  for(let i=0;i<p.length;i+=3)set.add(key(p[i]+ox,p[i+1],p[i+2]+oz))
  return set
}
const control=points(skyline.position)
const link=world.bridges.at(...flatPoint(0,-2.014),49,52.33)
assert.equal(link.route.id,waikohangaLink)
const counts=[]
for(const level of [0,1,2]){
  const b=new District(world,1560,-180,60,level,1)
  assert(waikohanga(b,waikohangaID))
  assert(flatsBridge(b,link))
  const data=b.finish()
  const near=new Set()
  let faces=0
  for(const {p,i,u} of data.parts){
    assert(p.every(Number.isFinite)&&u.every(Number.isFinite))
    assert(i.every(t=>t<p.length/3))
    faces+=i.length/3
    for(const point of points(p,b.ox,b.oz))near.add(point)
  }
  counts.push(faces)
  if(!level)assert(data.labels.some(l=>l[0]==='Waikohanga House'))
  for(const x of [-17.428,-6.127,-1.607,4.739,11.26,16.963]){
    const [u,v]=flatPoint(x,frontageArc(x))
    const ridge=key(u,67.4,v)
    assert(near.has(ridge)&&control.has(ridge),'Bowed parapet drift at '+x)
  }
}
counts.push(skyline.index.length/3)
const app=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
  gardenSteps:{at(){return -Infinity}}
})
const b=new District(world,1560,-180,60,0,1)
let samples=0,rise=0,penetration=-Infinity
function test(steps,line){
  for(const reverse of [true,false]){
    let prior=null
    for(let i=0;i<=steps;i++){
      const [u,v]=line((reverse?steps-i:i)/steps)
      const [x,z]=flatPoint(u,v),[a,c]=toVilla(x,z)
      const h=app.floor(a,c,prior)
      assert(!app.blocked(a,c,prior),'Blocked walk at '+[u,v])
      if(prior!==null)rise=Math.max(rise,Math.abs(h-prior))
      if(v> -5.2){
        assert(Math.abs(h+home.alt-approachHeight(v)+.011*u)<.002)
        penetration=Math.max(penetration,groundAt(b,x,z)+.132-h-home.alt)
      }
      prior=h
      samples++
    }
  }
}
for(const u of [-1.151,-.713,0,.579,.939])test(257,t=>[u,-8.861+10.79*t])
for(const v of [-8.005,-7.242,-6.096,-5.684])test(636,t=>[-16.886+33.998*t,v])
for(const sign of [-1,1]){
  const p=toVilla(...flatPoint(sign*(half-.136),-2.723))
  assert(app.blocked(p[0],p[1],52.36-home.alt))
}
assert(rise<.049&&penetration<.012)
for(const u of [1.01,1.123,1.22]){
  const [x,z]=toVilla(...flatPoint(u,.671))
  assert(app.blocked(x,z,52.215-home.alt),'Entered the bank of letterboxes')
}
console.log('Waikohanga House',{counts,samples,rise,penetration})
