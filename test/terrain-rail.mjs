import assert from 'node:assert/strict'
import {railSoffits} from '../scripts/auckland/terrain-soffits.mjs'
import {trackSections,gauge,projected} from '../scripts/auckland/terrain-clearance.mjs'
import {WIRE,trackPoint,trackIndex} from '../src/auckland/streetscape-track-grade.js'
import {wiredProfile} from '../src/auckland/streetscape-track-wire.js'
import {junctionWay,junctionStructure} from '../src/auckland/terrain-trench.js'
import {District} from '../src/auckland/batch.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {district} from './district.mjs'

const worst=new Map()
function minimum(name,gap,id,e,t){
  if(worst.has(name)&&worst.get(name).gap<=gap)return
  worst.set(name,{gap,id,track:e.id,x:e.a.x+t*e.dx,z:e.a.z+t*e.dz})
}

// Overhead() renders straight chords between suspension subdivisions.
// Test the chord itself as well as the moving collector, which samples
// the continuous wire height directly at the pantograph.
const cache=new WeakMap()
function chord(e,t){
  let nodes=cache.get(e)
  if(!nodes){
    const step=47.681/6
    nodes=[{t:0,...wiredProfile(e,0)}]
    for(let i=Math.floor(e.a.u/step)+1;i*step<e.b.u;i++){
      const at=(i*step-e.a.u)/e.len
      nodes.push({t:at,...wiredProfile(e,at)})
    }
    nodes.push({t:1,...wiredProfile(e,1)})
    cache.set(e,nodes)
  }
  let i=1
  while(i<nodes.length-1&&nodes[i].t<t)i++
  const a=nodes[i-1],b=nodes[i],f=(t-a.t)/(b.t-a.t)
  return a.high+(b.high-a.high)*f
}
const counts=railSoffits(({id,e,roof,wires})=>{
  for(const [t,,h] of roof)minimum('roof',h-4.428,id,e,t)
  for(const [t,,h] of wires){
    const p=wiredProfile(e,t)
    minimum('collector',h+p.y-p.low,id,e,t)
  }
  for(const [t,,h] of gauge(wires,.08)){
    const p=wiredProfile(e,t)
    minimum('messenger',h+p.y-p.high,id,e,t)
    minimum('chord',h+p.y-chord(e,t),id,e,t)
  }
})
let wired=0
for(const e of trackSections()){
  if(!(e.mask&WIRE))continue
  const n=Math.ceil(e.len/2)
  for(let j=0;j<=n;j++){
    const p=wiredProfile(e,j/n)
    assert(p.low-p.y>=4.749&&p.high-p.low>.084,'Wire geometry at '+p.x+','+p.z)
    wired++
  }
}
const gaps=Object.fromEntries([...worst].map(([name,r])=>[name,+r.gap.toFixed(4)]))
console.log({...counts,wired,gaps})
assert(counts.spans>195&&counts.overlaps>80000&&wired>50000)
for(const [name,min] of Object.entries({roof:.18,collector:.145,messenger:.045,chord:.04})){
  const result=worst.get(name)
  assert(result.gap>=min,name+' clearance '+JSON.stringify(result))
}

// A former building and two overlapping retaining lines used to cover
// the train at the east junction. Test the physical ground triangles
// under both running rails, and the struts and hangers above them.
const {world,area}=district()
area(1000,1301,135)
const sheet=world.at(1000,1301)
assert(!sheet.b.some(r=>r[0]===3926867))
const cut=trackIndex(sheet).sections.filter(e=>e.id===junctionWay)
assert.equal(cut.length,5)
let probes=0,soffit=Infinity,hanger=Infinity
for(const x of [960,1020]){
  const b=new District(world,x,1260,60,0,1)
  for(const e of cut){
    junctionStructure(b,e,trackPoint)
    const n=Math.ceil(e.len*4)
    for(let j=0;j<=n;j++){
      const p=trackPoint(e,j/n)
      if(!b.covers(p.x,p.z))continue
      for(const d of [-.534,0,.534]){
        const u=p.x+p.nx*d,v=p.z+p.nz*d
        const h=groundAt(b,u,v)-p.y
        assert(h>-.21&&h<-.09,'Trench formation '+[u,v,h])
        probes++
      }
    }
  }
  for(const {p,i,id} of b.finish().parts){
    const vertex=k=>[b.ox+p[k*3],b.oz+p[k*3+2],p[k*3+1]]
    for(let j=0;j<i.length;j+=3){
      const tri=[vertex(i[j]),vertex(i[j+1]),vertex(i[j+2])]
      for(const e of cut){
        const poly=gauge(projected(e,tri),1.74)
        if(!poly.length||poly.every(v=>v[2]<0))continue
        for(const [,,h] of poly){
          if(id==='metal')hanger=Math.min(hanger,h)
          else soffit=Math.min(soffit,h)
        }
      }
    }
  }
}
assert(probes>660&&soffit>6.41&&soffit<6.51&&hanger>5.6&&hanger<5.65)
console.log({junctionProbes:probes,soffit:+soffit.toFixed(3),hanger:+hanger.toFixed(3)})
