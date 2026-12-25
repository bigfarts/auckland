// node test/te-tiki.mjs [measurements.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {homes} from '../src/auckland/homes.js'
import {accessPaths,forecourts,forecourtBays} from '../src/auckland/streetscape-access.js'
import {puhiRings} from '../src/auckland/maungawhau-court-plan.js'
import {kerbOutline} from '../src/auckland/streetscape-curbs.js'
import {roadsideCars} from '../src/auckland/parking.js'
import {intersects,lengthOf} from '../src/auckland/fleet.js'
import {point,western,eastern,landingPlan,landingAprons,landing} from '../src/auckland/architecture-te-tiki-plan.js'
import {slabOutlook,addSlabs} from '../src/auckland/architecture-slab-additions.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {siloSurvey} from '../src/auckland/architecture-silo-plan.js'
import {within} from '../src/auckland/world.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'

const {world,get,area}=district(),s=get('0_12')
const file=name=>gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const raw=file('sheets/0_12'),page=file('outlook/0_12')
const current=s.b.filter(landingPlan)
assert.deepEqual(current.map(structureStamp),[1073749485,1030333583])
assert(s.d.some(q=>q[2]==='35'&&q[3]==='Te Tiki Road'&&within(current[1][1],q[0],q[1],.1)))
for(const tile of [s,unpackSheet(raw,false),unpackSheet(raw,true)]){
  assert.deepEqual(tile.b.filter(landingPlan),current)
  for(const [id,h] of [[-755813721,2012810226],[-1295100441,3936800912],[-1009186688,1754663161]]){
    assert.equal(structureStamp(tile.b.find(r=>r[0]===id)),h)
  }
  assert(siloSurvey(tile.b.find(q=>q[0]===4073108)))
}
assert(!JSON.parse(file('skyline')).skyline.some(([i,j,rows])=>!i&&j===12&&rows.some(landingPlan)))
for(const change of [
  q=>q.b.find(r=>r[0]===-1295100441)[1][0]++,
  q=>q.b.push(current[1]),
  q=>q.r.find(r=>r[0]===1180905170)[7][4]++,
  q=>q.r.find(r=>r[0]===1319189609)[2]++
]){
  const test=structuredClone({b:s.b.filter(r=>!landingPlan(r)),r:s.r})
  change(test)
  const old=structuredClone(test.b)
  addSlabs(0,12,test)
  assert.deepEqual(old,test.b)
}
const offset=16+14*page.readUInt32LE(8)
const n=page.readUInt32LE(offset),size=page.readUInt32LE(offset+4)
const p=page.subarray(offset+8,offset+8+n*16+size)
const signed=registeredBuildings(0,12,p,n,size)
const change=signed.filter(q=>q.r&&landingPlan(q.r))
assert.deepEqual(change,[{first:n,end:n,r:current[0],parts:[current[1]]}])
assert.equal(slabOutlook(0,12,p,n,size,signed),signed)
assert(signed.some(q=>q.r?.[0]===4073108))
for(const k of [0,3*n+7,6*n-1]){
  p[k]^=1
  assert.deepEqual(registeredBuildings(0,12,p,n,size)?.filter(q=>q.r&&landingPlan(q.r))||[],[])
  p[k]^=1
}
const {city}=outlook(page)
area(821,14678,246)
const pads=[...forecourts(world,821,14678,154)].filter(q=>current.some(r=>q.entrance===r[0]))
const sites=landingAprons(s,[])
assert.equal(pads.length,3)
assert.equal(sites.length,3)
for(const [id,,packed] of sites){
  const same=pads.some(q=>q.entrance===id&&packed.length===2*q.points.length+2&&q.points.every(
    ([x,z],i)=>Math.hypot(x-packed[i*2]*.1,z-14400-packed[i*2+1]*.1)<.071))
  assert(same)
}

const probes=[
  [[2,-28,24.22],[25,-49,23.052],[82,-6,22.872],[22,2,22.382],[2,-66,20.529],
    [7.82,-70.46,17.084],[45,-80,19.537],[78,-61,20.537]],
  [[140,-39,18.84],[143,-26,19.833],[149,-15,18.88],[184,-34,19.27],[135.6,-20,16.998],
    [143,-8.33,13.004],[167,-.62,17.238],[148,-8,16.583]]
]
const evidence=process.argv[2]&&JSON.parse(readFileSync(process.argv[2],'utf8'))
const obstacles=[]
for(const [i,wing] of [western,eastern].entries()){
  const host=[...world.houses(821,14678,142)].find(q=>q.id===wing.id)
  assert(host)
  const controls=probes[i].map(([u,v,h])=>[...point(u,v),h])
  for(let u=wing.l+.12;u<wing.r-.12;u+=.18){
    for(const gap of [-.007,0,.005])controls.push([...point(u,wing.ridge+gap),wing.h+.069])
  }
  for(const level of [0,1,2,3]){
    const verify=rays(controls,true)
    const hits=evidence?.[i].map(samples=>rays(samples,true))??[]
    const test=(p,index,x,z,scale=1)=>{
      assert(p.every(Number.isFinite))
      for(const q of [verify,...hits])q.mesh(p,index,x,z,scale)
    }
    if(level===3)test(city.position,city.index,600,15000,1/32)
    else{
      const b=new District(world,host.x-.01,host.z-.01,.02,level,2)
      homes(b)
      const {parts,solids,labels}=b.finish()
      assert.equal(solids.length,i?2:11)
      if(!level)obstacles.push(...solids)
      assert(parts.find(p=>p.id==='twine')?.i.length>=90)
      assert(!labels.length)
      assert(parts.find(p=>p.id==='urbanGlass')?.i.length>=84)
      assert(parts.reduce((n,q)=>n+q.i.length/3,0)<(i?3150:5900))
      for(const part of parts)test(part.p,part.i,b.ox,b.oz)
    }
    assert(verify.error().every(e=>e<.06),JSON.stringify(verify.error()))
    for(const [j,q] of hits.entries()){
      const errors=q.error().sort((a,b)=>a-b)
      const mean=errors.reduce((a,b)=>a+b,0)/errors.length
      const med=errors[Math.floor(.5*errors.length)]
      console.log(i,level,j,errors.length,med,mean,errors[Math.floor(.95*errors.length)])
      assert(Number.isFinite(mean)&&mean<.063&&med<.04)
    }
  }
}
const clear=(x,z)=>!world.blocked(x,z,.205)&&!obstacles.some(([a,b,w,d,t])=>{
  const c=Math.cos(t),s=Math.sin(t)
  return Math.abs((x-a)*c-(z-b)*s)<w+.205&&Math.abs((x-a)*s+(z-b)*c)<d+.205
})
const plot=new District(world,673,14540,300,0,2)
const bays=[...forecourtBays(world,plot.cx,plot.cz,150)]
assert.deepEqual([western,eastern].map(p=>bays.filter(q=>q.id===p.id).length),[18,14])
for(const {x,z,tx,tz,width,id,index} of bays){
  const a=Math.floor(x/48),c=Math.floor(z/48)
  assert([...forecourtBays(world,48*a+24,48*c+24,24)].some(q=>q.id===id&&q.index===index))
  for(const u of [-width/2,0,width/2])for(const v of [-2.5,0,2.5]){
    const X=x+tz*u+tx*v,Z=z-tx*u+tz*v
    assert(clear(X,Z),JSON.stringify([id,index,u,v]))
    assert(pads.some(q=>q.entrance===id&&within(q.points.flat(),X,Z)))
    assert(!world.roadAt(X,Z,.18))
  }
}
const cuts=accessPaths(plot).garageCuts
assert.equal(cuts.length,5)
for(const cut of cuts){
  const {ax,az,bx,bz}=cut
  const span=Math.hypot(bx-ax,bz-az)
  const crossings=[]
  for(const rings of puhiRings(s))for(const ring of rings){
    const {events}=kerbOutline(plot,s.x,s.z,ring,ring!==rings[0],[cut],[])
    crossings.push(...events)
  }
  assert.equal(crossings.length,1)
  assert(crossings[0].w>cut.half)
  for(const m of [-.95,0,.95])for(let i=0;i<=20;i++){
    const x=ax+(bx-ax)*i/20+m*cut.half*(bz-az)/span
    const z=az+(bz-az)*i/20-m*cut.half*(bx-ax)/span
    assert(clear(x,z))
    assert(pads.some(q=>within(q.points.flat(),x,z))||world.roadAt(x,z,.15,q=>q.k===6))
  }
}
roadsideCars(plot)
const parked=[]
for(const [id,kind,x,y,z,yaw] of plot.cars){
  if(!bays.some(q=>q.x===x&&q.z===z))continue
  const tx=Math.sin(yaw),tz=Math.cos(yaw),half=lengthOf(id,kind)/2
  const car={at:{x,z},kind,y,tx,tz}
  assert(!parked.some(q=>intersects(car,q)))
  parked.push(car)
  for(const u of [-1,1])for(const v of [-half,half]){
    const X=x+tz*u+tx*v,Z=z-tx*u+tz*v
    assert(clear(X,Z)&&!world.roadAt(X,Z,.125))
  }
}
assert(parked.length>0&&parked.length<bays.length)
let checks=0
for(const r of world.segments(821,14678,156)){
  if(!landing.routes.some(q=>q[0]===r.id))continue
  for(let j=0;j<=r.len;j+=.24){
    const x=r.ax+j*r.tx,z=r.az+j*r.tz
    if(Math.hypot(x-821,z-14678)>134)continue
    for(const edge of [-.64,0,.64]){
      assert(clear(x+r.tz*edge,z-r.tx*edge),JSON.stringify([r.id,x,z]))
      checks++
    }
  }
}
assert(checks>4000)
for(const [u,v] of [[24,-24],[4,-66],[101,-14],[136,-21],[145,-31],[181,-29]])assert(world.blocked(...point(u,v)))
for(const [u,v,U,V] of [[90,-93,90,-61],[26,-72,97,-72],[135,-5,190,-5],[143,-9.26,143,2.74],[7.82,-70.15,7.82,-74.2]]){
  for(let i=0;i<=120;i++){
    const p=point(u+(U-u)*i/120,v+(V-v)*i/120)
    assert(clear(...p),JSON.stringify([u,v,i]))
    assert(pads.some(q=>within(q.points.flat(),...p)))
  }
}
for(const [u,v,y] of [[143.27,-9.61,9.81],[7.78,-69.84,13.97]])for(const t of [-1,0,1]){
  const rise=y-world.terrain(...point(u+t,v))
  assert(rise>0&&rise<.16)
}
console.log({checks,bays:bays.length,cuts:cuts.length,parked:parked.length})
