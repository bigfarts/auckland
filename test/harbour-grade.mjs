import assert from 'node:assert/strict'
import {Vector3} from '../vendor/three/three.module.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {bridgePoint,level,crest} from '../src/auckland/crossing.js'
import {groundStep,meshVertex} from '../src/auckland/streetscape-height.js'
import {retain} from '../src/auckland/streetscape-cut.js'
import {gridSampler} from '../src/auckland/paving.js'
import {motorwayMeshes} from '../src/auckland/viaduct.js'

const {area,world}=district()
area(106,-3759,185)
const fw=world.motorways
const rows=[[183732426,1,-12.32],[623894429,-1,0],[119983816,-1,12.32]]

// Wearing-course measurements from single bridge-deck returns in two
// flight lines, relative to the straight NZVD2016 gradient. No parapets.
let laserError=0
for(const [s,r,median] of [[1160,-13,.639],[1200,-3,.630],[1240,3,.629],[1280,13,.618],[1320,-13,.650]]){
  const measured=43.21-.05*(s-914.1)-.0163*Math.abs(r)+median
  laserError=Math.max(laserError,Math.abs(level(s,r)-measured))
}
assert.ok(laserError<.023)
for(let s=0;s<=crest;s+=.5){
  const d=crest-s
  const old=d<122?46.26-.05*d*d/244:43.21-.05*(d-122)
  assert.equal(level(s,-12.32),old-.0163*12.32)
}

// Verify each station along the shared cross section, including the
// stripe offsets between carriageways. The shoulder and reversible lane
// point in opposite directions in the motorway file.
let maxJoin=0,maxSlopeChange=0,maxNormalAngle=0,normalChecks=0,anchors=0
const normals=new Map()
const deckAt=(p,r)=>[p.x+p.nx*r,p.z+p.nz*r,p.y+.052+p.bank*r]
const incline=(p,q)=>(q[2]-p[2])/Math.hypot(q[0]-p[0],q[1]-p[1])
for(const [id,step,offset] of rows){
  const route=fw.routes.get(id)
  const start=route.first+(step===1?0:route.count-1)
  const a=fw.station(start),b=fw.station(start+step)
  const [x,z]=bridgePoint(1597,offset)
  const [u,v]=bridgePoint(1597,offset+1)
  const dir=Math.sign((u-x)*a.nx+(v-z)*a.nz)
  assert.ok(Math.abs(dir*a.bank-.081)<1e-7)
  for(let i=0;i<=48;i++){
    const t=i*(a.left+a.right)/48-a.right,r=offset+dir*t
    const from=[...bridgePoint(1596.875,r),level(1596.875,r)]
    const edge=[...bridgePoint(1597,r),level(1597,r)]
    const to=deckAt(a,t),next=deckAt(b,t)
    maxJoin=Math.max(maxJoin,Math.hypot(...edge.map((a,k)=>a-to[k])))
    maxSlopeChange=Math.max(maxSlopeChange,Math.abs(incline(from,edge)-incline(to,next)))
  }
  const [oldX,oldZ]=bridgePoint(1596.875,offset)
  const forward=new Vector3(x-oldX,level(1597,offset)-level(1596.875,offset),z-oldZ)
  normals.set(id,new Vector3(u-x,.081,v-z).cross(forward).normalize())
  anchors++
}
assert.ok(maxJoin<.000002)
assert.ok(maxSlopeChange<.0045)

// Sample the actual ground triangles and carriageway vertices emitted by
// each worker LOD. Keep the test local to the bank transition.
function terrain(lod){
  const cache=new Map()
  return (x,z)=>{
    const u=Math.floor(x/120)*120,v=Math.floor(z/120)*120,key=u+'_'+v
    if(!cache.has(key)){
      const b=new District(world,u,v,120,lod,1)
      const step=groundStep(b),n=120/step+1,heights=new Float32Array(n*n)
      for(let j=0;j<n;j++)for(let i=0;i<n;i++)heights[j*n+i]=meshVertex(b,u+i*step,v+j*step,step)
      const packet=retain(b,heights,new Int16Array(2*n*n),n,step)
      cache.set(key,gridSampler(b,heights,n,step,packet))
    }
    return cache.get(key)(x,z)
  }
}
let highest=-Infinity,samples=0,pieces=0
for(const lod of [0,1,2]){
  const ground=terrain(lod)
  for(let s=1570;s<=1597;s+=.25)for(let r=-17.25;r<=17.25;r+=.25){
    const gap=ground(...bridgePoint(s,r))-level(s,r)
    highest=Math.max(highest,gap)
    samples++
  }
  for(const ox of [60,120])for(const oz of [-3900,-3840,-3780]){
    const segments=(fw.owned(ox+30,oz+30)||[]).filter(({route,a,b,street})=>{
      if(street)return false
      const row=rows.find(q=>q[0]===route.id)
      return row&&(row[1]===1?a.len:route.length-b.len)<80
    })
    if(!segments.length)continue
    const region=Object.create(world)
    region.motorways=Object.create(fw)
    region.motorways.owned=()=>segments
    const b=new District(region,ox,oz,60,lod,1)
    motorwayMeshes(b)
    const {p,i,n}=b.batches.get('motorway')
    assert.equal(i.length,segments.length*6)
    // Quantize the emitted normals exactly as the worker does. Match
    // the signed bank across both reversing and non-reversing ribbons.
    for(const [j,seg] of segments.entries()){
      if(seg.i!==1&&seg.i!==seg.route.count-1)continue
      const k=(4*j+(seg.i===1?0:1))*3
      const v=new Vector3(...n.slice(k,k+3).map(q=>Math.round(q*127))).normalize()
      normalChecks++
      maxNormalAngle=Math.max(maxNormalAngle,v.angleTo(normals.get(seg.route.id))*180/Math.PI)
    }
    pieces+=segments.length
    for(let j=0;j<i.length;j+=3){
      const a=i[j]*3,c=i[j+1]*3,d=i[j+2]*3
      for(let k=0;k<=24;k++)for(let l=0;l+k<=24;l++){
        const vertex=t=>(p[a+t]*(24-k-l)+p[c+t]*k+p[d+t]*l)/24
        highest=Math.max(highest,ground(ox+vertex(0),oz+vertex(2))-vertex(1))
        samples++
      }
    }
  }
}
assert.ok(pieces>=225)
console.log({anchors,laserError,maxJoin,maxSlopeChange,maxNormalAngle,normalChecks,highest,samples,pieces})
assert.equal(normalChecks,9)
assert.ok(maxNormalAngle<.5)
assert.ok(highest<=0)

// Approach the seam from both directions on every traffic lane using
// the actual bridge/terrain selector, including its overlap tolerance.
let walks=0,maxStep=0,maxHeightError=0
for(const r of [-14.216,-10.393,-4.632,-1.594,1.594,4.632,10.393,14.216]){
  const [id,step,off]=rows.find(q=>Math.abs(r-q[2])<6)
  const route=fw.routes.get(id)
  const first=route.first+(step===1?0:route.count-1)
  const points=[]
  for(let i=40;i>=0;i--){
    const s=1597-i*.125
    points.push([...bridgePoint(s,r),level(s,r)])
  }
  for(let j=0;j<4;j++){
    const a=deckAt(fw.station(first+j*step),(off-r)*step)
    const b=deckAt(fw.station(first+(j+1)*step),(off-r)*step)
    for(let k=1;k<=24;k++)points.push(a.map((v,i)=>v+(b[i]-v)*k/24))
  }
  for(const path of [points,[...points].reverse()]){
    let prior=path[0][2]
    for(const [x,z,y] of path){
      const h=world.terrain(x,z)
      const at=world.bridges.at(x,z,h,prior)
      assert.ok(at?.route.id===id||at?.route.name==='Auckland Harbour Bridge')
      const height=at.height+.052
      maxStep=Math.max(maxStep,Math.abs(prior-height))
      maxHeightError=Math.max(maxHeightError,Math.abs(height-y))
      prior=height
      walks++
    }
  }
}
console.log({walks,maxStep,maxHeightError})
assert.ok(maxStep<.055&&maxHeightError<.035)
