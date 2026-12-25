// Registered Twin Parks drives, inner slabs and door approaches.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {accessPaths,frontagePlan} from '../src/auckland/streetscape-access.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {kerbOutline} from '../src/auckland/streetscape-curbs.js'
import {surveyedYard} from '../src/auckland/streetscape-yard-survey.js'
import {roadLayers} from '../src/auckland/paving.js'
import {walking} from '../scripts/auckland/inner-step-walk.mjs'

const {world,area}=district()
area(19336,21915,358)
const b=new District(world,19208,21788,260,0,1)
const paths=accessPaths(b,6),{kerbs}=roadLayers(b,2)
const walk=walking(world)
const houses=[...world.houses(19341,21910,159)]
let probes=0,rise=0,legs=0,segments=0
function inspect(points,id){
  const distances=[0]
  for(let i=1;i<points.length;i++){
    const [a,c]=points[i-1],[x,z]=points[i]
    distances.push(distances[i-1]+Math.hypot(x-a,z-c))
  }
  function at(_,d){
    d-=.39
    let i=1
    while(i<points.length-1&&d>distances[i])i++
    const [a,c]=points[i-1],[x,z]=points[i],t=(d-distances[i-1])/(distances[i]-distances[i-1])
    return [a+t*(x-a),c+t*(z-c)]
  }
  const result=walk(at,.39+distances.at(-1))
  assert(!result.blocked,'Blocked approach '+id)
  probes+=result.probes
  rise=Math.max(rise,result.worst)
  legs++
}

// Replay the registered crossing endpoints and observed kerb widths.
// The end of a registered cut extends 54 cm into the seal.
for(const [id,u,v,width] of [
  [-180292182511,19247.47,22014.11,4.86],[-180292253879,19291.06,21979.63,5.16],
  [-180292368588,19363.38,21896.47,5.932],[-180292383975,19374.91,21883.16,5.654],
  [-180292350325,19390.73,21840.41,5.56],[-180292245329,19292.89,21867.58,3.524],
  [-180292270528,19309.26,21865.72,5.158],[-180292353110,19390.43,21824.62,5.892]
]){
  const m=houses.find(h=>h.id===id),q=frontagePlan(b,m)
  assert(q?.yard,'Missing registration '+id)
  const d=q.drive,{bx:x,bz:z}=d
  assert(Math.hypot(x-u,z-v)<.045)
  assert.equal(d.kerbHalf*2,width)
  assert.equal(q.paths.filter(p=>!p.joined).length,1)
  assert(sealDistance(world,x,z)<-.4)
  assert(kerbs.some(({x,z,rings})=>rings.some((p,j)=>
    kerbOutline(b,x,z,p,!!j,[d],[]).events.some(e=>e.w>d.kerbHalf))))
  const old=structuredClone(m.r)
  old[1][0]++
  assert(!surveyedYard(world,{...m,r:old},q.f))
  const other=m.s.r.map(r=>{
    if(r[0]!==q.road.id)return r
    const row=structuredClone(r)
    row[7][2]++
    return row
  })
  assert(!surveyedYard(world,{...m,s:{...m.s,r:other}},q.f))
  assert(!surveyedYard(world,m,{...q.f,door:{...q.f.door,x:q.f.door.x+.2}}))
  for(const p of q.paths){
    assert(p.observed&&paths.includes(p))
    assert(!trunkInPath(p.ax,p.az,p.bx,p.bz,p.half,world))
    if(p.maskOnly)continue
    const len=Math.hypot(p.bx-p.ax,p.bz-p.az),tx=(p.bx-p.ax)/len,tz=(p.bz-p.az)/len
    const n=Math.ceil(len/.17)
    let prior
    for(let i=0;i<=n;i++){
      const x=p.ax+(p.bx-p.ax)*i/n,z=p.az+(p.bz-p.az)*i/n
      const h=world.terrain(x,z)
      if(prior!=null)assert(Math.abs(h-prior)<.057)
      prior=h
      const half=p.half+((p.kerbHalf??p.half)-p.half)*Math.min(1,len*i/n/(p.kerbRun??len))
      for(const sign of [-1,0,1]){
        const u=x+tz*sign*(half-.1),v=z-tx*sign*(half-.1)
        assert(!world.blocked(u,v,.07),'Outline inside apron '+[id,u,v])
        assert(!trunkInPath(u,v,u,v,.15,world))
      }
    }
    segments++
  }
  // Walk in both directions with actual buildings, stairs, parked cars,
  // gates and trees. Start the pedestrian trip on the public walk.
  const start=[x,z],gate=[d.ax,d.az]
  const links=q.paths.filter(p=>p.maskOnly)
  const first=links[0],len=Math.hypot(first.ax-first.bx,first.az-first.bz)
  const stop=[first.ax+.51*(first.bx-first.ax)/len,first.az+.51*(first.bz-first.az)/len]
  const route=links.slice().reverse().map(p=>[p.bx,p.bz])
  inspect([start,gate],id)
  inspect([...route,stop],id)
  if(q.f.garage){
    const {x,z,nx,nz}=q.f.garage
    inspect([start,gate,[x+.58*nx,z+.58*nz]],id)
  }
}
console.log('Twin Parks drive contacts',{probes,rise,legs,segments})
assert(legs===17&&probes>2660&&segments>=30&&rise<.18)
