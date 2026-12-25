// Real school frontage / road conflicts in the December 2026 replay.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {homes} from '../src/auckland/homes.js'
import {pathBounds} from '../src/auckland/world.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {Stream} from '../src/auckland/stream.js'
import {sealDistance} from '../src/auckland/road-footprint.js'

const controls=[
  ['-15_-9',-149239172532],['-10_1',-154259479930],['-8_0',-156256281197],
  ['-6_4',3687971],['0_-8',3856768],['1_1',3954556],['2_9',4056522],
  ['6_8',4103629],['8_10',-1177986460],['8_16',-172289392081],
  ['9_13',4064044],['15_18',-179293353055]
]
const {world,get,area}=district(),stairs=new GardenSteps()
const app=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},gardenSteps:stairs,groups:new Map()
})
let posts=0,pads=0,samples=0,footfalls=0
for(const [tile,id] of controls){
  const s=get(tile),r=s.b.find(q=>q[0]===id),m=pathBounds(r[1],.1,s.x,s.z)
  area(m.x,m.z,135)
  const b=new District(world,m.x-.01,m.z-.01,.02,0,1)
  homes(b)
  const all=b.gardenSteps||[]
  assert(all.length>0,'Missing school entrance at '+id)
  for(const [x,z,w,d] of b.obstacles){
    if(w!==.07||d!==.07)continue
    assert(sealDistance(world,x,z,.18)>.097,'Post on lane at '+id)
    posts++
  }
  for(const q of all){
    if(q.via)continue
    const {x,z,tx,tz,half,steps:[run]}=q
    const n=Math.ceil(half/.092),d=Math.ceil(run/.093)
    for(let i=-n;i<=n;i++)for(let j=0;j<=d;j++){
      const u=half*i/n,v=run*j/d,X=x+tz*u+tx*v,Z=z-tx*u+tz*v
      assert(sealDistance(world,X,Z,.12)>=0,'Concrete on lane at '+id)
      samples++
    }
    pads++
  }
  if(id===3687971){
    // McNaughton Way touches the wall. Three old slab centres are
    // already inside the seal, leaving no space for a projection.
    for(const x of [-6221.2844,-6226.9415,-6235.4272])
      assert(!all.some(q=>!q.rear&&Math.abs(q.x-x)<.001))
  }
  if(id===-1177986460){
    // Great South Road leaves enough depth for three shallow slabs.
    const reduced=all.filter(q=>!q.rear&&q.steps[0]<.38)
    assert.equal(reduced.length,3)
    assert(reduced.every(q=>q.steps[0]>.17&&q.steps[0]<.222))
  }
  if(id!==-179293353055)continue
  // Fermi Lane previously forced the camera below the landing.
  const q=all.find(q=>!q.lip&&Math.abs(q.x-18892.2585)<.001&&Math.abs(q.z-22159.424)<.001)
  assert(q)
  stairs.rebuild([b])
  for(const side of [-.271,0,.271]){
    let prior=null
    for(let i=0;i<=30;i++){
      const d=2.188-.064*i,X=q.x+q.tz*side+q.tx*d,Z=q.z-q.tx*side+q.tz*d
      const [x,z]=toVilla(X,Z),h=app.floor(x,z,prior)
      assert(h+home.alt>=stairs.at(X,Z)-.001,'Camera below concrete')
      if(prior!=null)assert(Math.abs(h-prior)<.218,'Abrupt step')
      prior=h
      footfalls++
    }
  }
}
console.log({sites:controls.length,posts,pads,samples,footfalls})
