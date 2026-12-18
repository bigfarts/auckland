import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {blocks} from '../src/auckland/outlook-build.js'
import {atkinCorner} from '../src/auckland/architecture-atkin.js'
import {
  atkinFootprint,atkinPoint,atkinFront,atkinRear,atkinCanopy,atkinFloor,
  atkinBlocked,atkinOpen,terrace,join,rampLip,outer,apron,shopline
} from '../src/auckland/architecture-atkin-plan.js'

const {world,area}=district()
area(7093,-843,320)
const houses=[...world.houses(7093,-843,64)].filter(m=>[atkinFront,atkinCanopy,atkinRear].includes(m.id))
assert.equal(houses.length,3)
for(const m of houses)assert.deepEqual(atkinFootprint(m.r),m.r.slice(0,9))
const corner=houses.find(q=>q.id===atkinRear)
assert.equal(corner.r[8],0)
assert.equal(houses.find(q=>q.id===atkinCanopy).r[6],11)
const shell=blocks([[5,-1,houses.map(m=>m.r)]])
const lookup=(p,ox=0,oz=0)=>{
  const set=new Set()
  for(let i=0;i<p.length;i+=3)set.add(key(p[i]+ox,p[i+1],p[i+2]+oz))
  return set
}
const key=(x,y,z)=>[x,y,z].map(t=>Math.round(t*32)).join(',')
assert(shell.position.every(Number.isFinite)&&shell.index.every(t=>t<shell.position.length/3))
const far=lookup(shell.position)
const counts=[]
for(const level of [0,1,2]){
  const b=new District(world,7080,-840,60,level,1)
  for(const {id} of houses)assert(atkinCorner(b,id))
  const data=b.finish()
  let faces=0
  const near=new Set()
  for(const {p,i,u} of data.parts){
    assert(p.every(Number.isFinite)&&u.every(Number.isFinite))
    assert(i.every(t=>t<p.length/3))
    faces+=i.length/3
    for(const point of lookup(p,b.ox,b.oz))near.add(point)
  }
  counts.push(faces)
  if(!level){
    for(const l of data.labels)if(l[9]==='vinyl')assert(Number.isInteger(l[8]))
    for(const text of ['E-SARN WOK','Toninos','GIMMY’S','New Zealand Natural','Kilala']){
      assert(data.labels.some(l=>l[0]===text),'Missing label '+text)
    }
    assert.equal(data.cars.length,1)
  }
  for(const [u,v,h] of [[7.438,3.947,10.053],[7.438,join+.121,10.053],[18.174,-2.946,5.809],
    [apron,outer,rampLip(apron)],[14.02,join,terrace(14.02,join)]]){
    const [x,z]=atkinPoint(u,v)
    assert(near.has(key(x,h,z))&&far.has(key(x,h,z)),'Footprint drift at '+[u,v])
  }
}
counts.push(shell.index.length/3)
const walker=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
  gardenSteps:{at(){return -Infinity}}
})
let samples=0,rise=0
function walk(points){
  for(const reverse of [false,true]){
    const path=reverse?points.slice().reverse():points
    let last=null
    for(let i=1;i<path.length;i++){
      const [a,b]=path[i-1],[x,z]=path[i]
      const steps=Math.ceil(Math.hypot(x-a,z-b)*19)
      for(let j=0;j<=steps;j++){
        const u=a+(x-a)*j/steps,v=b+(z-b)*j/steps
        const [e,n]=toVilla(...atkinPoint(u,v))
        const here=walker.floor(e,n,last)
        assert(!walker.blocked(e,n,last),'Blocked at '+[u,v,here+home.alt])
        if(last!=null)rise=Math.max(rise,Math.abs(here-last))
        last=here
        samples++
      }
    }
  }
}
for(const d of [-.813,-.28,.379,.871]){
  walk([[20.672,42.494+d],[8,42.494+d],[6-d*.31,41.985+d],[4.516-d*.84,40.783+.73*d],
    [3.421-d,38.694],[3.421-d,21],[10.926-d,16.796],[10.926-d,14.894]])
}
walk([[2,-.649],[17.378,-.508],[21.22,2.225],[21.291,11.303],[20.52,17.801],[20.402,34.673],[20.651,45.1]])
for(const u of [17.703,18.27,18.534])walk([[u,14.622],[u,33.504]])
for(const [u,v,y] of [[15.34,17.01,6],[19.18,27,6],[6.714,36,5.576],[14.19,40.32,3.4],[7.5,22,2.4]]){
  assert(atkinBlocked(...atkinPoint(u,v),y),'Unsafe deck edge at '+[u,v])
}
for(const h of [null,2.609]){
  const p=atkinPoint(shopline+1.4,24)
  assert.equal(atkinFloor(...p,h),null)
  assert(atkinOpen(atkinRear,...p,.22))
  assert(Math.abs(atkinFloor(...p,5.969)-5.907)<.06)
}
assert(rise<.092,'Entrance change '+rise)
console.log('Tāmaki–Atkin',{counts,samples,rise})
