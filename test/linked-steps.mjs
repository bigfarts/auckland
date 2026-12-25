// node test/linked-steps.mjs [frontage-checks.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {raw,skyline,height} from './terrace-rays.mjs'
import {District} from '../src/auckland/batch.js'
import {hash} from '../src/auckland/world.js'
import {withSeed} from '../src/mesh.js'
import {roofColour} from '../src/auckland/homes.js'
import {residence} from '../src/auckland/architecture-residence.js'
import {blocks,outlook} from '../src/auckland/outlook-build.js'
import {linkedSteps} from '../src/auckland/architecture-linked-steps.js'
import {bindStep,storeySurvey} from '../src/auckland/architecture-stepped-plan.js'
import {oldEnvelopes} from '../src/auckland/architecture-recovery-far.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {measuredSides} from '../src/auckland/architecture-street-cladding.js'

import {toVilla,home} from '../src/auckland/archive.js'
import {Stream} from '../src/auckland/stream.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {homes} from '../src/auckland/homes.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {streetParking} from '../src/auckland/parking.js'
import {treesIn} from '../src/auckland/forest.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'

import {sideBed} from '../src/auckland/streetscape-side-beds.js'

function screenChecks(world,m,source){
  const q=sideBed(m)
  const {datum,base:[x,z,c,s],screenDeck:{trace,top,floor}}=source
  assert.equal(q.walls.length,trace.length-1)
  assert(!sideBed({...m,s:{...m.s,r:[]}}))
  const local=([u,w])=>[x+c*u+s*w,z+s*u-c*w]
  const expected=trace.map(local)
  const ox=Math.floor(m.x/60)*60,oz=Math.floor(m.z/60)*60
  for(const lod of [0,1,2]){
    const b=new District(world,ox,oz,60,lod,1)
    streetscape(b)
    const {parts}=b.finish()
    for(const p of [[-2,-19],[2,-19.5],[4.23,-17.77]]){
      const [a,d]=local(p)
      assert(Math.abs(height(parts,a-ox,d-oz)-datum-floor)<.008)
    }
    for(const [i,{ax,az,bx,bz}] of q.walls.entries()){
      assert(Math.hypot(ax-expected[i][0],az-expected[i][1],
        bx-expected[i+1][0],bz-expected[i+1][1])<.001)
      const a=(ax+bx)*.5,d=(az+bz)*.5,length=Math.hypot(bx-ax,bz-az)
      if(lod<2)assert(b.obstacles.some(([u,w,t])=>Math.hypot(u-a,w-d)<.002&&Math.abs(2*t-length)<.002))
      const h=height(parts,a-ox-(bz-az)*.044/length,d-oz+(bx-ax)*.044/length)
      assert(Math.abs(h-datum-top)<.071,[i,lod,h])
    }
  }
}

function walk(world,m,door,stairs){
  const eye={x:0,z:0}
  const app=Object.assign(Object.create(Stream.prototype),{
    world,groups:new Map(),marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
    gardenSteps:new GardenSteps(),view:{camera:{position:eye}},ready:[],stats:{compile:0}
  })
  const tile=(x,z)=>{
    const i=Math.floor(x/60),j=Math.floor(z/60)
    return new District(world,i*60,j*60,60,0,1)
  }
  const {foot}=frontagePlan(tile(m.x,m.z),m)
  assert(Math.hypot(foot.ax-door.x,foot.az-door.z)<.02)
  const length=Math.hypot(foot.bx-foot.ax,foot.bz-foot.az)
  assert(length>3&&foot.half>.41)
  const points=[]
  for(let t=.31;t<=length;t+=.046){
    const x=foot.ax+(foot.bx-foot.ax)*t/length,z=foot.az+(foot.bz-foot.az)*t/length
    const key=Math.floor(x/60)+'_'+Math.floor(z/60)
    if(!app.groups.has(key)){
      const b=tile(x,z)
      for(const build of [homes,streetscape,streetParking])build(b)
      treesIn(b,true)
      app.groups.set(key,{solids:b.obstacles,gardenSteps:b.gardenSteps})
    }
    points.push([x,z])
  }
  app.reindex=true
  app.apply(1)
  let worst=0
  for(const delta of [-.17,0,.17])for(const run of [points,[...points].reverse()]){
    let previous
    for(const point of run){
      const [a,b]=point
      const [u,v]=toVilla(a+delta*door.nz,b-delta*door.nx)
      const next=app.floor(u,v,previous)
      if(point===points[0])assert(Math.abs(next+home.alt-m.r[2]*.1-stairs.y)<.003)
      if(previous!=null){
        assert(!app.blocked(u,v,previous),[m.id,a,b])
        worst=Math.max(worst,Math.abs(next-previous))
      }
      previous=next
      eye.x=u
      eye.z=v
    }
  }
  assert(worst<.20)
  console.log(m.id,points.length*6,'walking probes, largest rise',worst.toFixed(3))
}

const {world,area}=district()
const data=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):null
const controls=JSON.parse(readFileSync(new URL('../scripts/auckland/linked-steps.json',import.meta.url)))
for(const source of controls){
  const {id,base:[x,z,c,d]}=source
  const i=Math.floor(x/1200),j=Math.floor(z/1200),key=i+'_'+j
  const q=linkedSteps[key].find(q=>q.id===id)
  area(x,z,182)
  const m=[...world.houses(x,z,60)].find(q=>q.id===id)
  assert(m)
  const {r,s}=m
  assert.equal(storeySurvey(r)?.sections,q.sections)
  assert.equal(r[1].length/2,source.path.length)
  const shape=corners(r[1],s),lines=edges(shape)
  for(const [k,[u,w]] of source.path.entries()){
    const [a,b]=shape[k]
    assert(Math.hypot(x+c*u+d*w-a,z+d*u-c*w-b)<.001)
  }
  for(const k of [0,1,2,3,4,6,7,8,10,12,13,14]){
    const a=structuredClone(r)
    if(k===1||k===12)a[k][0]++
    else if(k>8)a[k]=[1]
    else a[k]++
    bindStep(s,a,q)
    assert(!storeySurvey(a),'Stale control '+k)
  }
  // The two signed geometry sources are independent. A modified packed
  // vertex hash must never replace a different roof on the same page.
  const bytes=raw('outlook',key),offset=16+14*bytes.readUInt32LE(8)
  const n=bytes.readUInt32LE(offset),p=bytes.subarray(offset+8)
  const find=t=>oldEnvelopes(i,j,p,n,undefined,undefined,undefined,undefined,undefined,
    new Map([[id,t]]))?.find(v=>v.r[0]===id)
  const active=find(q)
  assert(active&&storeySurvey(active.r)?.sections===q.sections)
  assert(!find({...q,packed:q.packed+1}))
  const owner=[Math.floor(m.x/60),Math.floor(m.z/60)]
  const packed=skyline(outlook(bytes).city,s,owner)
  const direct=skyline(blocks([[i,j,[active.r]]]),s,owner)
  const layout=frontage({region:world},m,lines),stairs=stepPlan(world,m,layout)
  const sampled=openingHeight(m,lines)
  const door=layout.door
  assert(door&&stairs&&door.head-stairs.y>=2.01&&stairs.rise<.195)
  for(const off of [-.56,0,.56])assert(sampled(door.x+door.nz*off,door.z-door.nx*off)>stairs.y+2)
  for(const wall of measuredSides(m)){
    assert(wall.ground&&wall.trim)
    const {x,z,u,v}=wall,w=Math.hypot(u-x,v-z)
    for(const [left,right,,head] of wall.ground)for(const station of [left,right]){
      const t=station*.01/w
      assert(sampled(x+(u-x)*t,z+(v-z)*t)>head*.01+.12)
    }
  }
  walk(world,m,door,stairs)
  if(source.screenDeck)screenChecks(world,m,source)
  function mesh(record,lod){
    const batch=new District(world,m.x-30,m.z-30,60,lod,1)
    withSeed(hash(m.x,m.z,id),()=>residence(batch,{...m,r:record},shape,edges(shape),r[2]*.1,null,roofColour(r[5])))
    const {parts}=batch.finish()
    for(const part of parts){
      for(const a of [part.p,part.c,part.n,part.u])assert(a.every(Number.isFinite))
      assert(part.i.every(k=>k>=0&&k*3<part.p.length))
    }
    const roofs=parts.filter(q=>q.id==='archIron'||q.id==='panTiles')
    if(record===r)assert.equal(new Set(roofs.map(p=>p.id)).size,2)
    const sample=(x,z)=>height(roofs,x-batch.ox,z-batch.oz)
    sample.full=(x,z)=>height(parts,x-batch.ox,z-batch.oz)
    return sample
  }
  const runs=[0,1,2].map(lod=>mesh(r,lod))
  const old=mesh(r.slice(),0)
  const model=(x,z)=>r[2]*.1+sampled(x,z)
  const walks=[...runs,(x,z)=>height(direct,x,z),(x,z)=>height(packed,x,z)]
  if(source.brickFlue){
    const [u,w,,,coping,cowl]=source.brickFlue,base=r[2]*.1
    const h=(f,a,b)=>f(x+c*a+d*b,z+d*a-c*b)-base
    for(const f of walks){
      // The cap overhangs the shaft. The concentric metal cowl is
      // present only in the two close walking meshes.
      assert(Math.abs(h(f.full??f,u+.197,w+.216)-coping)<.032)
      if(f===runs[0]||f===runs[1])assert(Math.abs(h(f.full,u+.029,w+.01)-cowl)<.011)
    }
  }
  let worst=0,count=0
  for(const [u,w] of [[-7,-16],[-5,-11],[1,-14],[.3,-10],[3,-1],[6,1],[-1,6],[4,8],[2,13],[4,16]]){
    const a=x+c*u+d*w,b=z+d*u-c*w
    const target=model(a,b)
    for(const f of walks){
      const y=f(a,b)
      worst=Math.max(worst,Math.abs(y-target))
      count++
      assert(Math.abs(y-target)<.046,[u,w,y,target])
    }
  }
  console.log('Linked roof',id,count,'section rays, maximum error',worst.toFixed(3))
  if(!data)continue
  const samples=data[id]
  assert(samples.length>2000)
  const percentile=(a,p)=>a[Math.floor(p*a.length)]
  for(const f of [old,...walks]){
    const errors=samples.map(([a,b,h])=>Math.abs(f(a,b)-h)).sort((a,b)=>a-b)
    assert(errors.every(Number.isFinite))
    const m=percentile(errors,.5),p=percentile(errors,.8),high=percentile(errors,.95)
    const matched=errors.filter(d=>d<.15).length
    console.log(id,m.toFixed(3),p.toFixed(3),high.toFixed(3),matched,errors.length)
    if(f!==old)assert(m<.05&&p<.105&&matched>.90*errors.length)
  }
}
