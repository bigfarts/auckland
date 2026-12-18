// Surface transfers at real signals and roundabouts. Run with --all to
// sample the full set of caps on both terrain grids across the region.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {streetLinks} from '../src/auckland/terrain-crossings.js'

const {world,area}=district()
const fw=world.motorways
const all=process.argv.includes('--all')
const block=(x,z,level)=>new District(world,120*Math.floor(x/120),120*Math.floor(z/120),120,level,1)
let switched=0,links=0,barriers=0
for(const [id,n,left,right] of streetLinks){
  const r=fw.routes.get(id)
  assert.equal(r.count,n,'Outdated station list at '+id)
  for(const [side,trim] of [left,right].entries()){
    if(!trim)continue
    const edge=side?n-1:0
    const cap=side?r.exit:r.entry
    for(let j=0;j<=Math.max(0,trim);j++){
      const p=fw.station(r.first+edge+(side?-j:j))
      assert.equal(p.wall,0,'Guardrail in a through lane on '+id)
      barriers++
    }
    if(trim===-1){
      assert(!cap,'Elevated deck turned into a ground crossing at '+id)
      continue
    }
    if(r.endAt>r.startAt)assert(cap,'No connection to the street at '+id)
    links++
  }
  for(let i=1;i<n;i++){
    if(i>r.startAt&&i<=r.endAt)continue
    const a=fw.station(r.first+i-1),b=fw.station(r.first+i)
    const s=fw.near((a.x+b.x)/2,(a.z+b.z)/2).find(q=>q.route===r&&q.i===i)
    assert(s?.street,'Motorway still spans a signalised junction on '+id)
    switched++
  }
}
assert(links>160&&switched>480)

const ends=[]
for(const r of fw.routes.values())for(const pad of [r.entry,r.exit]){
  if(!pad)continue
  if(all||pad.deck||streetLinks.some(([id])=>id===r.id)&&r.id%4===0||
      [173719395,8096663,109018467,524526504,668594363,598204491,4282847].includes(r.id))ends.push({r,pad})
}
ends.sort((a,b)=>Math.floor(a.pad.p.x/1200)-Math.floor(b.pad.p.x/1200)||a.pad.p.z-b.pad.p.z)
let worst=0,visible=0
for(const {r,pad} of ends){
  const {p,tx,tz}=pad
  area(p.x,p.z,44)
  assert(sealDistance(world,p.x,p.z,.4)<-.34,'Bare centreline at '+r.id)
  for(const level of [0,1]){
    const b=block(p.x,p.z,level)
    const receiving=(x,z,y)=>{
      const ground=groundAt(b,x,z)
      if(!pad.deck)return ground
      const road=world.bridges.at(x,z,y-8,y,.01,{id:0,name:pad.deck})
      return road?Math.max(road.height+.052,ground):ground
    }
    const offsets=pad.deck?Array.from({length:21},(_,i)=>i*.1-1):[0,-.4,.4,-.8,.8]
    for(const offset of offsets){
      const v=offset*(offset<0?p.right:p.left)
      const x=p.x+v*p.nx,z=p.z+v*p.nz
      const y=p.y+.052+v*p.bank
      const lip=y-receiving(x,z,y)
      worst=Math.max(worst,Math.abs(lip))
      visible=Math.max(visible,lip)
      assert(lip<.035&&lip>-.125,'Bump on '+r.id+' at '+x+','+z+' (level '+level+') '+lip)
      const u=.25
      const near=y-receiving(x-tx*u,z-tz*u,y)
      assert(near<.12&&near>-.16,'Unsafe edge on '+r.id+' at '+x+','+z)
    }
  }
}
assert(ends.length>(all?350:15))

// Walk across both carriageways where a motorway link is split into
// separate pieces on either side of each mapped signal. Set the level
// from the street itself so an overhead flyover is a separate layer.
const controls=[
 ['Lincoln Road',-10542.6,-1073.3],['Te Atatū Road',-8754.1,-230.75],
 ['Albany Highway',-3958.5,-11117.8],['Great North Road',-4011.3,1699.05],
 ['Maioro Street',-2440.55,5144.95],['Maioro Street',-2478.4,5194.15],
 ['Saint Lukes Road',-2174.35,1343.85],['Dominion Road',-1031.3,6008.95],
 ['Dominion Road',-1048.55,6071.1],['Hillsborough Road',596.5,6818.35],
 ['Mount Wellington Highway',7878.15,7000.25],['East Tāmaki Road',10338.45,12046.4],
 ['Te Irirangi Drive',11691.25,14555.85],['Lambie Drive',10880.55,15746.7]
]
let maxStep=0,walked=0
for(const [name,x,z] of controls){
  area(x,z,48)
  const {road}=world.roadAt(x,z,7,r=>r.name===name)
  const {tx,tz}=road
  for(const off of [-1.6,0,1.6]){
    let prior=world.terrain(x,z)
    for(let i=-32;i<=32;i++){
      const u=x+tx*i*.25+tz*off,v=z+tz*i*.25-tx*off
      const h=world.terrain(u,v)
      const deck=world.bridges.at(u,v,h,prior)
      const y=deck?deck.height+.052:h
      if(i> -32){
        const step=Math.abs(y-prior)
        maxStep=Math.max(maxStep,step)
        assert(step<.11,'Jump of '+step+' m on '+name+' at '+u+','+v)
      }
      if(deck?.freeway){
        const route=deck.route
        assert(fw.near(u,v).some(s=>s.route===route&&s.street),'Wrong surface on '+name)
      }
      prior=y
      walked++
    }
  }
}
console.log({links,switched,barriers,caps:ends.length,worst,visible,walked,maxStep})
