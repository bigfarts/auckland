// node test/road-profiles.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {raw} from './terrace-rays.mjs'
import {laneStamp} from '../src/auckland/architecture-plan-stamp.js'
import {fitSurveyRuns,fitGuideRuns} from '../src/auckland/streetscape-path-fit.js'
import {surveyedRuns} from '../src/auckland/streetscape-path-geometry.js'
import {walkSection,strokeWalk} from '../src/auckland/streetscape-sections.js'
import {footwayOffset,footwayWidth,vergeLanes} from '../src/auckland/streetscape-verge.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {cartography,nearestStreet} from '../src/auckland/cartography.js'
import {District} from '../src/auckland/batch.js'
import {crossingCuts} from '../src/auckland/streetscape-markings.js'
import {walking} from '../scripts/auckland/inner-step-walk.mjs'

const {world,get,area}=district()
const key='-4_-23',plan=surveyedRuns[key]
const k=584509158,q=584509157,t=725707432,s=460290615
const sheet=get(key),{x:ox,z:oz}=sheet
const source=raw('sheets',key),input=JSON.parse(source.subarray(-source.readUInt32LE(16)))
area(ox+327,oz+170,275)
const all=[...world.segments(ox+327,oz+170,275)]
const asPath=p=>Array.from({length:p.length/2},(_,i)=>[p[2*i]*.05,p[2*i+1]*.05])
const worldAt=(x,z)=>[ox+x,oz+z]

// Walkway, sign and curb controls are local metres in this sheet.
for(const damage of [
  o=>o.r.find(r=>r[0]===k)[7][2]++,
  o=>o.r.find(r=>r[0]===q)[6]+='?',
  o=>o.r.push(o.r.find(r=>r[0]===t)),
  o=>{const [i,j]=plan.rings.at(-1);o.c[i][j][0]++}
]){
  const data=structuredClone(input)
  damage(data)
  const prior=structuredClone(data)
  assert.equal(fitSurveyRuns(data,plan),false)
  assert.deepEqual(data,prior)
}
const runs=structuredClone(input)
assert(fitSurveyRuns(runs,plan))
const way=id=>sheet.r.find(r=>r[0]===id)
for(const [id] of plan.ways)
  assert.deepEqual(sheet.r.filter(r=>r[0]===id),runs.r.filter(r=>r[0]===id))
assert.equal(way(k)[2],806)
assert.equal(way(t)[2],556)
assert.deepEqual(way(t)[7],[5309,3237,6649,3637])

// Names and NZTM plan controls from the published AT centrelines.
// Only the full-resolution roads use the 12 cm comparison.
const distanceTo=(path,x,z)=>{
  let d=Infinity
  for(let i=1;i<path.length;i++){
    const [ax,az]=path[i-1],u=path[i][0]-ax,v=path[i][1]-az
    const f=Math.max(0,Math.min(1,((x-ax)*u+(z-az)*v)/(u*u+v*v)))
    d=Math.min(d,Math.hypot(x-ax-u*f,z-az-v*f))
  }
  return d
}
for(const [id,controls] of [
  [k,[[373.58,82.87],[357.37,108.06],[346.13,135.83],[332.41,181.84],
    [323.84,210.57],[318.12,229.74],[316.43,239.56],[317.58,249.46],[331.81,292.10]]],
  [t,[[265.42,161.86],[298.92,171.85],[332.41,181.84]]]
]){
  const before=asPath(input.r.find(r=>r[0]===id)[7]),after=asPath(way(id)[7])
  for(const [x,z] of controls){
    assert(distanceTo(after,x,z)<.12)
    if(x===332.41)assert(distanceTo(before,x,z)>4)
  }
}
for(const [a,b] of [[q,t],[k,t],[k,s],[q,s],[k,584509156],[k,755754823]]){
  const points=id=>sheet.r.filter(r=>r[0]===id).flatMap(r=>asPath(r[7]).map(p=>p.join()))
  assert(points(a).some(p=>points(b).includes(p)))
}
for(const [,,u,v,labels,titles=labels] of plan.blades){
  assert(titles.every(name=>runs.s.some(row=>row[0]===u&&row[1]===v&&row[3]===name)))
}
for(const [,,u,v,note] of plan.crossings){
  assert(runs.p.some(row=>row[0]===2&&row[1]===u&&row[2]===v&&row[4]===note))
}
const guide=JSON.parse(gunzipSync(Buffer.from(readFileSync('Auckland-data/guide.js','ascii').split('"')[3],'base64')))
const stale=structuredClone(guide)
stale.roads[plan.guide.at(-1)[0]][1][0]++
fitGuideRuns(stale,{[key]:plan})
assert.deepEqual(stale.roads[plan.guide[0][0]],guide.roads[plan.guide[0][0]])
fitGuideRuns(guide,{[key]:plan})
for(const [slot,,,,p] of plan.guide)assert.deepEqual(guide.roads[slot][1],p)
const map=cartography(guide)
for(const [name,x,z] of [['Kuku Avenue',329.2,192.5],['Toka Lane',291,169],['Koura Drive',263,170],['Symes Drive',300,302.5]])
  assert.equal(nearestStreet(map,...worldAt(x,z),2.6)?.name,name)

for(const [a,b] of plan.ramps){
  const [x,z]=worldAt(a*.1,b*.1)
  const district=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,0,1)
  const cuts=crossingCuts(district).filter(p=>Math.hypot(p.x-x,p.z-z)<4)
  assert.equal(cuts.length,2)
  for(const {x,z,kind} of cuts){
    assert.equal(kind,'plain')
    assert(Math.abs(sealDistance(world,x,z,1))<.05)
  }
}
const pathways=[],gaps=[]
for(const [id,stamp,name,change] of plan.ways){
  if(!change)continue
  const row=sheet.r.find(r=>r[0]===id&&laneStamp(r)!==stamp&&!change.pieces?.includes(laneStamp(r)))
  assert(row,'Missing active '+id)
  for(const [side,width,gap,first,paths] of change.walks??[]){
    const trace=[]
    assert(strokeWalk({moveTo:(x,z)=>trace.push([x,z]),lineTo:(x,z)=>trace.push([x,z])},
      id,row[7],ox,oz,side*(row[2]*.005+gap*.01),true))
    let previous,section=[]
    for(const [i,p] of paths.entries()){
      const segment=all.find(r=>r.r===row&&r.vertex===(first+i)*2)
      assert(segment)
      const offset=footwayOffset(segment,side)
      assert(Math.abs(offset-gap*.01)<1e-5)
      assert(Math.abs(footwayWidth(segment,side)-width*.01)<1e-5)
      const item={id,p:row[7],k:row[1]}
      assert.equal(footwayOffset(item,side),offset)
      assert.equal(footwayWidth(row,side),footwayWidth(item,side))
      const {lines,cuts}=walkSection(segment,side,offset)
      if(!p.length){
        assert(!lines.length&&cuts.length)
        previous=null
        continue
      }
      assert.equal(lines.length,p.length/2-1)
      for(const l of lines){
        const {ax,az,bx,bz,half}=l
        assert(trace.some(([x,z])=>Math.hypot(ax-ox-x,az-oz-z)<1e-5))
        assert(trace.some(([x,z])=>Math.hypot(bx-ox-x,bz-oz-z)<1e-5))
        assert(Math.abs(half-width*.005)<1e-5&&vergeLanes(segment).includes(l))
        if(!previous){section=[[ax,az]];pathways.push([id,side,first+i,section])}
        else if(Math.hypot(ax-previous[0],az-previous[1])>=1e-4){
          assert.equal(l,lines[0])
          // Retain an actual street crossing on the walking route.
          gaps.push([id,Math.hypot(ax-previous[0],az-previous[1])])
          // Taikura has separate west and east returns around the
          // junction. A diagonal across its centre is not a footway.
          if(id===755754823){
            section=[]
            pathways.push([id,side,first+i,section])
          }
          section.push([ax,az])
        }
        previous=[bx,bz]
        section.push(previous)
      }
    }
  }
}
assert.deepEqual(gaps.map(([id,len])=>[id,Math.round(len)]),[[k,8],[q,8],[755754823,30]])
const walk=walking(world)
let distance=0,probes=0,worst=0
for(const [id,sign,first,points] of pathways){
  const segments=[]
  let end=0
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i]
    const len=Math.hypot(u-x,v-z)
    assert(len>.05)
    segments.push([end,end+len,x,z,(u-x)/len,(v-z)/len])
    end+=len
  }
  const result=walk((_,d)=>{
    const [start,,x,z,tx,tz]=segments.find(q=>q[1]>=d-.39)??segments.at(-1)
    return [x+tx*(d-.39-start),z+tz*(d-.39-start)]
  },end+.39)
  assert(!result.blocked&&result.worst<.21,'Blocked route '+[id,sign,first])
  distance+=end
  probes+=result.probes
  worst=Math.max(worst,result.worst)
}
assert.equal(pathways.length,9)
assert(probes>22800&&distance>1090)
console.log({paths:pathways.length,distance,probes,worst})
