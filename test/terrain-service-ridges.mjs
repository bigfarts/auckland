// Measured height controls on the upper walk and lower service road.
// Replay the same seams and road-facing kerb widths used in the viewer.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {surfaceAt,home,toVilla} from '../src/auckland/archive.js'
import {Stream} from '../src/auckland/stream.js'
import {nearSegment} from '../src/auckland/world.js'
import {vergeLanes} from '../src/auckland/streetscape-verge.js'
import {nearCut} from '../src/auckland/streetscape-retaining.js'
import {retain} from '../src/auckland/streetscape-cut.js'
import {groundAt,groundStep,meshVertex} from '../src/auckland/streetscape-height.js'
import {gridSampler} from '../src/auckland/paving.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {boundaries} from '../src/auckland/streetscape-fronts.js'

const {world,area}=district()
const stream=Object.assign(Object.create(Stream.prototype),{
  world,groups:new Map(),traffic:{used:false},trains:{},marina:{},mat:{},
  gardenSteps:{at:()=>-Infinity},obstacles:new Map()
})
const metrics={seals:0,steps:0,beams:0,posts:0,cuts:0,triangles:0,
  worstCrossfall:0,worstStep:0,footError:0,postGap:0,seatingError:0,geometryError:0}
const blocks=new Map()
function terrain(x,z,level=0){
  const i=Math.floor(x/120),j=Math.floor(z/120),key=[i,j,level].join('/')
  if(blocks.has(key))return blocks.get(key)
  const b=new District(world,i*120,j*120,120,level,1)
  const step=groundStep(b),n=120/step+1,heights=new Float32Array(n*n)
  for(let v=0;v<n;v++)for(let u=0;u<n;u++)
    heights[v*n+u]=meshVertex(b,b.ox+u*step,b.oz+v*step,step)
  const cuts=retain(b,heights,new Int16Array(n*n*2),n,step)
  if(cuts)metrics.cuts+=cuts.cuts.length
  for(const g of b.batches.values())metrics.triangles+=g.i.length/3
  const sample=gridSampler(b,heights,n,step,cuts)
  const tile={b,sample}
  blocks.set(key,tile)
  return tile
}
const rows=[
  [-2351.0218,-7364.985,.697631642,.716456623,616980510,323014070,3.763,81.864,79.998],
  [-2533.4882,-10098.775,.295098301,.955466898,7991471,323014078,2.630,97.794,95.353]
]
for(const [x,z,tx,tz,id,lane,d,top,toe] of rows){
  area(x,z,290)
  const north=id===7991471
  const pos=(u,v)=>[x+tx*u+tz*v,z+tz*u-tx*v]
  const local=p=>[(p.x-x)*tx+(p.z-z)*tz,p.y,(p.x-x)*tz-(p.z-z)*tx]
  const floor=(u,v,level=0)=>{
    const [a,c]=pos(u,v)
    const {b,sample}=terrain(a,c,level)
    const h=sample(a,c)
    metrics.geometryError=Math.max(metrics.geometryError,Math.abs(groundAt(b,a,c)-h))
    return h+.132
  }
  for(const level of [0,1]){
    assert(Math.abs(floor(0,d-.15,level)-top)<.044)
    assert(Math.abs(floor(0,d+.15,level)-toe)<.044)
  }
  const lines=[],beams=[],posts=[],owners=new Map()
  for(const r of world.segments(x,z,81))if(r.id===id||north&&(r.id===816580703||r.id===616684521))
    lines.push(...vergeLanes(r))
  const guard=t=>north?1.074-.0105*t:2.48+.0055*t
  const left=north?-34:-36,right=north?22:30
  for(let t=left;t<=right;t++){
    const [a,c]=pos(t,guard(t)),i=Math.floor(a/60),j=Math.floor(c/60)
    owners.set(i*65536+j,[i*60,j*60])
  }
  for(const [a,c] of owners.values()){
    const b=new District(world,a,c,60,0,1)
    const beam=b.beam.bind(b),box=b.box.bind(b)
    b.beam=(...args)=>{
      if(args[5]===.253&&args[6]===.069){
        const at=n=>local(b.worldPoint(args[n],args[n+1],args[4]))
        const p=at(0),q=at(2)
        if(Math.abs(p[2]-guard(p[0]))<.12)beams.push([p,q])
      }
      return beam(...args)
    }
    b.box=(...args)=>{
      if(args[3]===.105&&args[5]===.089){
        const p=local(b.worldPoint(...args.slice(0,3)))
        if(Math.abs(p[2]-guard(p[0]))<.12)posts.push([...p,args[4]])
      }
      return box(...args)
    }
    boundaries(b,survey(b,31))
  }
  const rail=t=>{
    const pair=beams.find(([p,q])=>t>=Math.min(p[0],q[0])-.001&&t<=Math.max(p[0],q[0])+.001)
    if(!pair)return
    const [p,q]=pair
    return p[1]+(q[1]-p[1])*(t-p[0])/(q[0]-p[0])
  }
  metrics.beams+=beams.length
  metrics.posts+=posts.length
  for(const [u,y,v,h] of posts)if(u>=left&&u<=right){
    metrics.seatingError=Math.max(metrics.seatingError,y-h*.5-floor(u,v))
    metrics.postGap=Math.max(metrics.postGap,rail(u)-.1265-y-h*.5)
  }
  // An inferred connector must stop at the near side of the service
  // lane, even where that lane is split into multiple short OSM legs.
  const expected=new Set(north?[3891780]:[3846237,3846238])
  for(const m of world.houses(x,z,92,true))if(expected.delete(m.id)){
    const district=terrain(m.x,m.z).b
    const e=frontagePlan(district,m)
    assert(e.foot&&e.road.id===lane)
    const {ax,az,bx,bz}=e.foot
    for(let i=0;i<=24;i++){
      const q=nearCut(world,ax+(bx-ax)*i/24,az+(bz-az)*i/24,2)
      assert(!q?.e.upperWalk)
    }
  }
  assert.equal(expected.size,0)
  const paths=[[],[]]
  for(let i=0;i<=(right-left)*5;i++){
    const u=left+i*.2,v=north?1.88-.0107*u:1.27
    const [a,c]=pos(u,v),half=north?.522:.68
    const low=world.roadAt(...pos(u,5.6),5,r=>r.id===lane,true)
    assert(low)
    const lip=nearCut(world,a,c,3.2)
    assert(lip?.upper&&lip.e.upperWalk&&lip.d>=half)
    assert(lines.some(e=>nearSegment(a,c,e.ax,e.az,e.bx,e.bz)<.134**2))
    assert(rail(u)>floor(u,guard(u))+.37)
    const grade=Math.abs(floor(u,v+half)-floor(u,v-half))/(2*half)
    metrics.worstCrossfall=Math.max(metrics.worstCrossfall,grade)
    paths[0].push([a,c])
    paths[1].push([low.x,low.z])
    for(let n=-5;n<=1;n+=.25){
      const [xx,zz]=pos(u,n)
      if(sealDistance(world,xx,zz,.36)>.168)continue
      assert.equal(world.terrain(xx,zz),surfaceAt(world.at(xx,zz),xx,zz))
      metrics.seals++
    }
  }
  for(const route of paths)for(let direction=0;direction<2;direction++){
    let prev=null
    for(const [a,c] of route.reverse()){
      const [u,v]=toVilla(a,c)
      const y=stream.floor(u,v,prev)
      assert(!stream.blocked(u,v,prev))
      if(prev!=null)metrics.worstStep=Math.max(metrics.worstStep,Math.abs(y-prev))
      prev=y
      const physical=terrain(a,c).sample(a,c)+.132
      metrics.footError=Math.max(metrics.footError,Math.abs(physical-y-home.alt))
      metrics.steps++
    }
  }
}
assert(metrics.seals>12000&&metrics.steps>2400)
assert(metrics.beams>=13&&metrics.beams<=22&&metrics.posts>=77&&metrics.posts<=117)
assert(metrics.cuts>=800&&metrics.triangles<19000)
assert(metrics.postGap<.003&&metrics.seatingError<.002)
assert(metrics.worstCrossfall<.171&&metrics.worstStep<.035)
assert(metrics.footError<.073&&metrics.geometryError<.00001)
console.log('Service-road ledges',metrics)
