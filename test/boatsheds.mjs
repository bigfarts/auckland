// Closed-loop replay against the original walking and skyline pages.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {pathBounds} from '../src/auckland/world.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {civic} from '../src/auckland/architecture-civic.js'
import {dwelling} from '../src/auckland/architecture-front.js'
import {forecourts,frontagePlan} from '../src/auckland/streetscape-access.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {boathouses} from '../src/auckland/coastal-boatshed-data.js'
import {boatSurvey,shedSpans,privateSlips,shedApron} from '../src/auckland/coastal-boatshed-plan.js'
import {at} from '../src/auckland/coastal-boatshed-roof.js'
import {blocks,outlook} from '../src/auckland/outlook-build.js'

const {world,get,area}=district()
area(4980,-198,246)
const s=get('4_-1')
const read=k=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+k+'/4_-1.js',import.meta.url),
  'utf8').split('"')[3],'base64'))
const raw=read('outlook'),original=read('sheets')
const content=JSON.parse(original.subarray(original.length-original.readUInt32LE(16)))
const packed=raw.subarray(16+14*raw.readUInt32LE(8))
const n=packed.readUInt32LE(0),size=packed.readUInt32LE(4),p=packed.subarray(8)
const rows=registeredBuildings(4,-1,p,n,size)
const city=outlook(raw).city,live=new Set(city.index)
const tracks=[1078358823,1078358824,1078358831,1078358833,1078358837]
const stats={sheds:0,matched:0,walk:[0,0,0],sky:0,path:0}

assert.equal(s.b.filter(boatSurvey).length,17)
assert.deepEqual(s.r.find(r=>r[0]===1208003096),content.r.find(r=>r[0]===1208003096))
assert(s.r.some(r=>r[0]===815458771))
const legs=content.r.filter(r=>tracks.includes(r[0]))
assert.equal(legs.length,5)
assert.equal(s.r.filter(r=>tracks.includes(r[0])).length,0)
for(const change of ['width','name','alignment','stale']){
  const test={b:structuredClone(s.b.filter(boatSurvey)),r:structuredClone(legs)}
  if(change==='width')test.r[0][2]++
  if(change==='name')test.r[0][6]='A named lane'
  if(change==='alignment')test.r[0][7][0]++
  if(change==='stale')test.b[0][1][0]++
  privateSlips(4,-1,test)
  assert.equal(test.r.length,change==='stale'?5:1)
  assert.equal(test.r[0][0],legs[0][0])
}

for(const {id,ax,az,tx,tz,len} of world.segments(4979,-192,88)){
  if(id!==1208003096)continue
  for(let d=.01;d<len;d+=.25){
    const x=ax+tx*d,z=az+tz*d
    if(z< -253||z> -151)continue
    for(const w of [-1,0,1]){
      const a=x-w*tz,c=z+w*tx,h=world.terrain(a,c)
      assert(h>2.37&&h<2.91&&!world.blocked(a,c))
      stats.path++
    }
  }
}
assert(stats.path>1400)

function key(c,k,x=0,z=0){
  const scale=c===city?1:32
  return [Math.round((c.position[k*3]-x)*scale),Math.round(c.position[k*3+1]*scale),
    Math.round((c.position[k*3+2]-z)*scale),c.owner[2*k],c.owner[2*k+1],
    ...c.colour.subarray(4*k,4*k+4),...c.uv.subarray(2*k,2*k+2)].join(',')
}
const added=new Map()
for(const k of live)if(k>=n){
  const token=key(city,k)
  added.set(token,(added.get(token)??0)+1)
}

const planArea=ring=>ring.reduce((sum,[x,z],k)=>{
  const [u,v]=ring[(k+1)%ring.length]
  return sum+.5*(u*z-x*v)
},0)
const pavement=Array.from(forecourts(world,4980,-198,108))
for(const [first,count,,raw] of boathouses){
  const id=raw[0],r=s.b.find(row=>row[0]===id),q=boatSurvey(r)
  assert.equal(q.raw[0],id)
  assert(!dwelling(r))
  assert.deepEqual(r,raw)
  for(const k of [1,2,3,4,6,7,8,9,10,11,12,13,14]){
    const copy=structuredClone(r)
    if(k===1)copy[k][0]++
    else if(k===9)copy[k]='Measured replacement'
    else if(k>=10)copy[k]=[[-51,1,2]]
    else copy[k]++
    assert.equal(boatSurvey(copy),undefined)
  }
  const m={...pathBounds(r[1],.1,s.x,s.z),r,s,id}
  assert(!frontagePlan({region:world},m))
  const ring=corners(r[1],s),lines=edges(ring),area=planArea(ring)
  const street=lines[q.street],sea=lines[q.bay]
  assert(street.nx>.5&&sea.nx<-.5)
  const forecourt=shedApron(world,m)
  if(q.index===10){
    const levels=[1,2,3,4,5].map(d=>{
      const [x,,z]=at(street,0,0,d)
      return world.terrain(x,z)
    })
    assert(levels.every((v,i)=>!i||v>levels[i-1]))
    assert(Math.abs(levels[0]-q.floor)<.15&&levels.at(-1)-levels[0]>.76)
  }
  assert(forecourt&&!forecourt.stalls.length,id)
  assert.equal(forecourt.pads.length,lines.length===5?2:1)
  for(const pad of forecourt.pads){
    const [a,c,v,u]=pad.points
    assert(pavement.some(q=>q.sealed&&JSON.stringify(q.points)===JSON.stringify(pad.points)))
    for(const [x,z] of [u,v])assert(world.roadAt(x,z,3,r=>r.id===1208003096).d<.75)
    assert(Math.abs(planArea([a,c,v,u]))>2)
  }
  assert(!shedApron(world,{...m,s:{...s,r:[]}}))
  const endpoints=[at(street,q.front,q.peak),at(sea,-q.back,q.peak)]
  for(const level of [0,1,2]){
    const b=new District(world,m.x-30,m.z-30,60,level,1)
    let roof=0,lip=0
    const face=b.face.bind(b),ridges=new Set()
    b.face=(name,col,a,u,v,w,...more)=>{
      if(name==='tidalConcrete'&&w&&a[1]>1.8&&u[1]>1.8){
        lip++
        assert(Math.abs(a[1]-q.floor)<.06)
        for(const [x,y,z] of [u,v])assert(Math.abs(y-world.terrain(x,z))<.18)
      }
      if(name==='archIron'||name==='metal'){
        const points=(w?[a,u,v,w]:[a,u,v])
        const surface=planArea(points.map(([x,,z])=>[x,z]))
        assert(surface>1e-6,'Culled pitch on '+id)
        roof+=surface
        for(const [x,y,z] of points){
          assert(y>=q.eave-.001&&y<=q.peak+.001)
          for(const [i,end] of endpoints.entries())if(Math.hypot(x-end[0],y-end[1],z-end[2])<1e-5)ridges.add(i)
        }
      }
      face(name,col,a,u,v,w,...more)
    }
    assert(civic(b,m,ring,lines,r[2]*.1))
    assert.equal(lip,q.index===10?1:0)
    const mesh=b.finish()
    assert.equal(mesh.labels.length+mesh.solids.length,0)
    assert.equal(ridges.size,2)
    assert(Math.abs(roof-area)<.001,'Overlapping or missing roof on '+id)
    for(const part of mesh.parts){
      assert(part.id!=='housePane')
      assert(part.p.every(Number.isFinite)&&part.u.every(Number.isFinite))
      assert(part.i.every(k=>k<part.p.length/3))
      stats.walk[level]+=part.i.length/3
    }
  }

  const end=first+count
  assert.equal(rows.find(t=>t.first===first&&t.end===end)?.r[0],id)
  const changed=Buffer.from(p)
  changed[first]^=1
  assert(!registeredBuildings(4,-1,changed,n,size)?.some(t=>t.first===first))
  assert(!shedSpans(4,-1,[{first,end,r:[id,[]]}]).slice(2).some(t=>t[0]===first))
  for(let k=first;k<end;k++)assert(!live.has(k),'Retained old span on '+id)
  const direct=blocks([[4,-1,[r]]])
  for(const k of new Set(direct.index)){
    const token=key(direct,k,5400,-600)
    assert(added.get(token)>0,'Missing registered skyline vertex on '+id+' '+token)
    added.set(token,added.get(token)-1)
    stats.matched++
  }
  stats.sky+=direct.index.length/3
  stats.sheds++
}
assert.equal(stats.sheds,17)
assert(stats.walk[0]<36000&&stats.walk[2]<11000&&stats.sky<4200)
console.log(stats)
