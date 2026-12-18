// A car-width buffer from each centreline overlaps through this grass
// bank. Check the actual seal on both sides of the measured rail and
// the supporting triangles, including their shared 120 m boundary.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {home,toVilla,surfaceAt} from '../src/auckland/archive.js'
import {Stream} from '../src/auckland/stream.js'
import {nearSegment} from '../src/auckland/world.js'
import {groundAt,groundStep,meshVertex} from '../src/auckland/streetscape-height.js'
import {roadLayers,gridSampler} from '../src/auckland/paving.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {retain} from '../src/auckland/streetscape-cut.js'
import {createKerbs} from '../src/auckland/streetscape-curbs.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {markings} from '../src/auckland/streetscape-markings.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {boundaries} from '../src/auckland/streetscape-fronts.js'
import {streetParking} from '../src/auckland/parking.js'
import {along,routePart,streetsNear} from '../src/auckland/junctions.js'

const {world,area}=district()
const stream=Object.assign(Object.create(Stream.prototype),{
  world,groups:new Map(),traffic:{used:false},trains:{},marina:{},mat:{},
  gardenSteps:{at:()=>-Infinity},obstacles:new Map()
})
const X=3520.171275,Z=-4272.325424,tx=-.94083062,tz=.33887718
const pos=(t,d)=>[X+tx*t+tz*d,Z+tz*t-tx*d]
const loc=(x,z)=>[(x-X)*tx+(z-Z)*tz,(x-X)*tz-(z-Z)*tx]
area(X,Z,335)
const stats={mesh:0,boundaries:0,faces:0,posts:0,metres:0,turns:0,steps:0,step:0,error:0,
  camber:0,clearance:Infinity,rail:Infinity,seat:-Infinity,maxGradeError:0}
const grids=new Map()
function profile(x,z,level=0){
  const a=120*Math.floor(x/120),c=120*Math.floor(z/120)
  const id=[a,c,level].join('/')
  if(grids.has(id))return grids.get(id)
  const b=new District(world,a,c,120,level,1)
  const step=groundStep(b),n=120/step+1
  const y=new Float32Array(n*n),slope=new Int16Array(n*n*2)
  for(let u=0;u<n;u++)for(let v=0;v<n;v++)
    y[u+v*n]=meshVertex(b,a+u*step,c+v*step,step)
  const cuts=retain(b,y,slope,n,step)
  const h=gridSampler(b,y,n,step,cuts)
  stats.faces+=cuts?.cuts.length||0
  const {items,kerbs}=roadLayers(b)
  createKerbs(b,kerbs,new Uint8Array(768*768*4),768,items,
    accessPaths(b,3.76),markings(b).cuts,h)
  for(const g of b.batches.values()){
    assert(g.p.every(Number.isFinite)&&g.n.every(Number.isFinite))
    stats.mesh+=g.i.length/3
  }
  grids.set(id,h)
  return h
}
function sample(x,z,level=0){
  return profile(x,z,level)(x,z)
}
const owners=new Set()
for(let u=-44;u<81;u+=.25)for(const d of [-3.9,-3,-2]){
  const [x,z]=pos(u,d)
  owners.add(Math.floor(x/60)*65536+Math.floor(z/60))
}
const spans=[]
for(const level of [0,1]){
  const beams=[],posts=[]
  for(const k of owners){
    const i=Math.round(k/65536),j=k-i*65536
    const b=new District(world,i*60,j*60,60,level,1)
    const beam=b.beam.bind(b),box=b.box.bind(b)
    b.beam=(...args)=>{
      if(args[5]===.253&&args[6]===.069){
        const p=k=>b.worldPoint(args[k],args[k+1],args[4])
        const a=p(0),c=p(2)
        if(Math.abs(loc(a.x,a.z)[1]+3)<1.45)beams.push([a,c])
      }
      return beam(...args)
    }
    b.box=(...args)=>{
      if(args[3]===.105&&args[5]===.089){
        const p=b.worldPoint(...args.slice(0,3))
        if(Math.abs(loc(p.x,p.z)[1]+3)<1.45)posts.push([p,args[4],b])
      }
      return box(...args)
    }
    boundaries(b,survey(b,31))
    streetParking(b)
    for(const [,,x,,z] of b.cars){
      const [u,v]=loc(x,z)
      assert(u< -46||u>81||Math.abs(v+3)>1.7)
    }
    for(const g of b.batches.values())stats.boundaries+=g.i.length/3
  }
  let metres=0
  beams.sort(([a],[b])=>loc(a.x,a.z)[0]-loc(b.x,b.z)[0])
  for(let i=0;i<beams.length;i++){
    const [a,b]=beams[i]
    if(i)assert(a.distanceTo(beams[i-1][1])<.002)
    const n=Math.ceil(a.distanceTo(b)/.25)
    for(let j=0;j<=n;j++){
      const x=a.x+(b.x-a.x)*j/n,z=a.z+(b.z-a.z)*j/n
      assert(sealDistance(world,x,z)>.215)
    }
    metres+=Math.hypot(a.x-b.x,a.z-b.z)
  }
  if(!level){stats.metres=metres;spans.push(...beams)}
  assert(metres>119&&metres<120&&posts.length>65)
  for(const [p,h,owner] of posts){
    const floor=sample(p.x,p.z,level)+.132
    const gap=p.y-h*.5-floor
    stats.seat=Math.max(stats.seat,gap)
    assert(gap<=0&&gap>-.29)
    assert(Math.abs(groundAt(owner,p.x,p.z)+.132-floor)<.002)
    stats.posts++
  }
}
const {links}=streetsNear(world,X,Z,226)
for(const e of links.values())if(e.id===7634191){
  const tip=e.tips.find(t=>t.next.id===7634191)
  const arc=routePart(world,e,tip?.next)
  for(let j=0;j<arc.length;j+=.123){
    const {x,z}=along(arc,j)
    const [u]=loc(x,z)
    if(u< -44||u>79)continue
    assert.equal(world.terrain(x,z),surfaceAt(world.at(x,z),x,z))
    stats.clearance=Math.min(stats.clearance,-sealDistance(world,x,z))
    for(const [a,b] of spans)
      stats.rail=Math.min(stats.rail,Math.sqrt(nearSegment(x,z,a.x,a.z,b.x,b.z)))
    stats.turns++
  }
}
// Reference road levels from the independent ground returns between
// the fitted stations, including under the canopy near the low point.
const checks=[[-36,20.23],[-28,18.79],[-16,16.52],[-4,14.76],[4,14.30],
  [12,14.41],[24,15.07],[32,15.51],[40,15.94],[48,16.31],[56,16.69],
  [64,17.14],[72,17.66]]
const lane=u=>world.roadAt(...pos(u,1),5,r=>r.id===115609872,true)
for(const [u,y] of checks){
  const {x,z}=lane(u)
  stats.maxGradeError=Math.max(stats.maxGradeError,Math.abs(sample(x,z)-y))
}
const walk=[]
for(let j=-185;j<=362;j++){
  const hit=lane(j*.2)
  const {x,z,road:r}=hit
  assert(sealDistance(world,x,z)<-.959)
  const l=sample(x-.66*r.tz,z+.66*r.tx)
  const h=sample(x+.66*r.tz,z-.66*r.tx)
  stats.camber=Math.max(stats.camber,Math.abs(l-h)/1.32)
  walk.push([x,z])
}
for(let k=0;k<2;k++){
  let h=null
  for(const [x,z] of walk.reverse()){
    const [u,v]=toVilla(x,z)
    assert(!stream.blocked(u,v,h))
    const y=stream.floor(u,v,h)
    if(h!=null)stats.step=Math.max(stats.step,Math.abs(y-h))
    stats.error=Math.max(stats.error,Math.abs(y+home.alt-sample(x,z)))
    h=y
    stats.steps++
  }
}
assert(stats.step<.08&&stats.error<.055&&stats.camber<.08)
assert(stats.maxGradeError<.095&&stats.steps>1000)
assert(stats.turns>1800&&stats.clearance>1.125&&stats.rail>1.35)
assert(stats.faces>200&&stats.mesh<48000)
console.log('Ngātaringa service lane',stats)
