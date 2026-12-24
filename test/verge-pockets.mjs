// Check a real terrace street from the channel to the public walking strip.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {District} from '../src/auckland/batch.js'
import {roadLayers,gridSampler} from '../src/auckland/paving.js'
import {markings} from '../src/auckland/streetscape-markings.js'
import {pocketRows,pocketMargins,pocketSurface,pocketPlanting} from '../src/auckland/streetscape-pockets.js'
import {createKerbs} from '../src/auckland/streetscape-curbs.js'
import {retain} from '../src/auckland/streetscape-cut.js'
import {apronVertex} from '../src/auckland/quay-profile.js'
import {meshVertex,groundStep} from '../src/auckland/streetscape-height.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {surveyCrowns} from '../src/auckland/vegetation-classified.js'
import {Stream} from '../src/auckland/stream.js'
import {rampTiles,rampFloor} from '../src/auckland/streetscape-stair-index.js'
import {home,toVilla} from '../src/auckland/archive.js'

const {world,area}=district()
area(-7624,-7278,177)
const b=new District(world,-7680,-7320,120,0,1)
const [row]=pocketRows(b)
const {at,slots,islands}=row
assert.equal(slots.length,10)
assert.equal(slots.filter(q=>q.drive).length,8)
assert.equal(islands.filter(q=>q.planted).length,7)
// Vegetation is generated in smaller tiles than the ground mesh.
for(const q of slots){
  const x=Math.floor(q.ax/60)*60,z=Math.floor(q.az/60)*60
  assert.equal(pocketRows(new District(world,x,z,60,0,1))?.[0],row)
}
const tile=world.at(row.x,row.z)
const old={...tile,r:tile.r.map(r=>r[0]===1509418321?[...r.slice(0,7),r[7].slice(2)]:r)}
for(const s of [old,{...tile,c:[]},{...tile,r:tile.r.filter(r=>r[0]!==1509418321)}]){
  assert.equal(pocketRows({...b,region:{at:()=>s}}),undefined)
}

const {items,kerbs}=roadLayers(b,2),cuts=markings(b).cuts
const step=groundStep(b),n=120/step+1
const y=new Float32Array(n*n),slope=new Int16Array(n*n*2)
for(let l=0;l<n;l++)for(let m=0;m<n;m++){
  const x=b.ox+l*step,z=b.oz+m*step
  y[l+m*n]=apronVertex(x,z,meshVertex(b,x,z,step),step)
}
const height=gridSampler(b,y,n,step,retain(b,y,slope,n,step))
let beds=0,aprons=0,reserved=0
const g={beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){beds++}}
pocketSurface(g,b,2,true,height,(_,p)=>{
  const entrance=world.roadAt(p.ax,p.az,1.27,r=>r.id===1509418321,true)
  assert(entrance&&entrance.d<.83)
  aprons++
})
pocketMargins(b,2,(...coords)=>{
  assert.equal(coords.length,8)
  assert(coords.every(Number.isFinite))
  reserved++
})
assert.equal(beds,7)
assert.equal(aprons,slots.length)
assert.equal(aprons,reserved)
pocketPlanting(b)
for(const c of b.crowns){
  const x=c.x+b.ox,z=c.z+b.oz
  const path=world.roadAt(x,z,4.0,r=>r.id===1509418321,true)
  assert(path&&path.d>.84+Math.max(c.rx,c.rz))
  for(const [u,v] of surveyCrowns)assert(Math.hypot(x-u,z-v)>.36,[x,z].join(' '))
}
let planted=0
for(const {l,r} of islands.filter(q=>q.planted)){
  const [x,z]=at((l+r)*.5,1.48)
  const stem=surveyCrowns.find(([u,v])=>Math.hypot(u-x,v-z)<1.22)
  assert(stem)
  planted++
}
// Every rounded corner shares both ends with the next top face.
const {p,n:normal}=b.batch('kerb'),ends=new Map()
let tops=0
for(let i=0;i<normal.length;i+=12){
  if(normal[i+1]<.96)continue
  tops++
  for(const [a,c] of [[i,i+9],[i+3,i+6]]){
    const joint=[...p.slice(a,a+3),...p.slice(c,c+3)].join(',')
    ends.set(joint,(ends.get(joint)||0)+1)
  }
}
assert(tops>islands.length*10)
assert.equal([...ends.values()].filter(q=>q===1).length,2*islands.length)
createKerbs(b,kerbs,new Uint8Array(768*768*4),768,items,accessPaths(b,3.76),cuts,height)
const read=districtHeights([b]),ramps=rampTiles(b.finish())
const groups=new Map([['ground-64_-61',{ramps}]])
const stream=Object.assign(Object.create(Stream.prototype),{
  world,groups,traffic:{used:false},trains:{},marina:{},mat:{},
  gardenSteps:{at:()=>-Infinity},obstacles:new Map()
})
let probes=0,maxRise=0,maxError=0
for(const q of slots)for(const k of [-.72,0,.72]){
  const pos=(q.left+q.right)*.5+k*q.half
  for(const side of [-1,1]){
    let prior=null
    for(let i=-7;i<=37;i++){
      const d=(side===1?i:30-i)*.038
      const [x,z]=at(pos,d)
      const [u,v]=toVilla(x,z),h=stream.floor(u,v,prior)
      if(prior!=null)maxRise=Math.max(maxRise,Math.abs(h-prior))
      prior=h
      probes++
      if(d<.04||d>1.06)continue
      const ramp=rampFloor(groups,x,z,height(x,z))
      assert(Number.isFinite(ramp),['missing ramp',q.left,k,d].join(' '))
      if(i%4||side===1)continue
      let top=-Infinity
      read(x,z,(material,y)=>{if(material==='kerb')top=Math.max(top,y)})
      maxError=Math.max(maxError,Math.abs(top-h-home.alt))
    }
  }
}
assert(maxRise<.048,maxRise)
assert(maxError<.0001,maxError)
console.log('Verge pockets',{aprons,planted,probes,maxRise,maxError})
