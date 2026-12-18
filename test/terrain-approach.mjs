// Recreate the actual parking and motion envelopes, including mirrors,
// through every corrected bridge sidewalk. Use the maximum moving size
// for every approach, not just the model that happens to spawn there.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {spanWays} from '../src/auckland/terrain-span-geometry.js'
import {pavementEdge} from '../src/auckland/terrain-sidewalk-data.js'
import {streetsNear,routePart,along} from '../src/auckland/junctions.js'
import {streetParking} from '../src/auckland/parking.js'
import {halfLength,intersects,vehicleLengths} from '../src/auckland/fleet.js'
import {StreetTraffic} from '../src/auckland/street-traffic.js'

const {area,world}=district()
const ways=spanWays(world.bridges)
const fleetWidth=.994,longest=Math.max(...vehicleLengths.map((_,i)=>halfLength(i)))
// Separating axes of the car and each straight piece of the kerb.
// Roads underneath a bridge and vehicles on other levels do not count.
function clearance(edges,p,tx,tz,half){
  let separation=Infinity
  for(const [a,b] of edges){
    if(Math.min(a.y,b.y)>p.y+1.67||Math.max(a.y,b.y)<p.y-.522)continue
    const m=(a.x+b.x)*.5-p.x,n=(a.z+b.z)*.5-p.z
    const f=(b.x-a.x)*.5,g=(b.z-a.z)*.5
    const l=Math.hypot(f,g)
    const u=Math.abs(f*tx+g*tz),v=Math.abs(f*tz-g*tx)
    const d=Math.max(Math.abs(m*tx+n*tz)-half-u,Math.abs(m*tz-n*tx)-fleetWidth-v,
      (Math.abs(m*g-n*f)-half*v-fleetWidth*u)/l)
    separation=Math.min(separation,d)
  }
  return separation
}
let driven=0,parked=0,minPark=Infinity,minDrive=Infinity,crossings=0
for(const [id,[road]] of pavementEdge){
  const w=ways.get(id)
  const {x,z}=w.segments[Math.floor(.5*w.segments.length)]
  area(x,z,265)
  const {links}=streetsNear(world,x,z,147)
  const pages=new Set()
  const edges=w.segments.map(({a,b})=>{
    const r=w.kerbSide*(w.half+.04)
    const edge=p=>({x:p.x+p.nx*r,z:p.z+p.nz*r,y:p.y})
    for(let i=Math.floor((Math.min(a.x,b.x)-5)/60);i<=Math.floor((Math.max(a.x,b.x)+5)/60);i++){
      for(let j=Math.floor((Math.min(a.z,b.z)-5)/60);j<=Math.floor((Math.max(a.z,b.z)+5)/60);j++)
        pages.add(i+'_'+j)
    }
    return [edge(a),edge(b)]
  })
  for(const key of pages){
    const [i,j]=key.split('_').map(Number)
    const batch=new District(world,i*60,j*60,60,0,1)
    streetParking(batch)
    for(const [uid,model,x,y,z,yaw] of batch.cars){
      const d=clearance(edges,{x,y,z},Math.sin(yaw),Math.cos(yaw),halfLength(model))
      parked++
      minPark=Math.min(minPark,d)
      assert(d>2*w.half+.08,'Parked vehicle on bridge walk '+[id,uid,d,x,z])
    }
  }
  let active=false
  for(const e of links.values()){
    const inbound=e.a.in.some(l=>l.id===road)
    if(!inbound&&e.id!==road&&!e.b.out.some(l=>l.id===road))continue
    for(const {next} of e.tips.length?e.tips:[{next:null}]){
      if(e.id!==road&&next?.id!==road&&!inbound)continue
      const part=routePart(world,e,next)
      for(let s=0;s<part.length+.241;s+=.241){
        const p=along(part,s)
        if(Math.hypot(p.x-x,p.z-z)>w.len*.6+12)continue
        const a=along(part,s-1.366),b=along(part,s+1.366)
        const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)
        const d=clearance(edges,p,dx/l,dz/l,longest)
        if(d<1.54)driven++
        minDrive=Math.min(minDrive,d)
        if(Number.isFinite(d))active=true
        assert(d>.06,'Moving vehicle on bridge walk '+[id,e.id,s,d,p.x,p.z])
      }
    }
  }
  if(active)crossings++
}
assert(pavementEdge.size>=49&&crossings>=47&&driven>6500&&parked>35)
console.log(pavementEdge.size,'walkways,',parked,'parked,',driven,'passing poses, clearance ≥',
  minPark.toFixed(3),'parked and',minDrive.toFixed(3),'moving')

// The Ōrere Point Road bridge is alternating, not a pair of lanes.
const x=43321.65,z=12961.225
area(x,z,852)
for(const quality of [0,1,2]){
  const traffic=new StreetTraffic(world,quality)
  traffic.plan(x,z,0)
  const seen=[new Set(),new Set()]
  let last=-1
  for(let i=0;i<2700;i++){
    const time=i/15
    traffic.frame(x,21.401,z,time,1/15,c=>{
      const {e}=c.path[0]
      if(!e.single)return
      for(const p of traffic.cars)if(p!==c){
        const other=p.path[0].e
        if(other.single===e.single)assert.equal(e.reverse,other.reverse)
        assert(!intersects(c,p),'Opposing envelopes at Ōrere Point')
      }
      if(e.id!==894077436||c.speed<2)return
      seen[+e.reverse].add(c.id)
      last=time
    })
    assert(time-last<26,'Single-lane bridge blocked')
  }
  assert(seen.every(k=>k.size>4))
  console.log('Ōrere Point q'+quality,'forward and reverse vehicles over three minutes',seen.map(k=>k.size))
}
