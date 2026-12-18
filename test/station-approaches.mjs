// node test/station-approaches.mjs
// Sample the same worker triangles as landMesh, including the split at
// the base of a retaining wall. The closed Manukau box is already cut
// from the pavement mask, as are the subways and indoor galleries.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {connections,tread} from '../src/auckland/station-routes.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {approachGrade,stationBed} from '../src/auckland/station-earthworks.js'
import {trackNear} from '../src/auckland/streetscape-track-grade.js'

const {area,world}=district()
const counts={samples:0,spans:0,roads:0,rails:0,landings:0}
const blocks=new Map()
let current
function block(x,z){
  const i=Math.floor(x/60),j=Math.floor(z/60),key=i*65536+j
  if(!blocks.has(key))blocks.set(key,new District(world,i*60,j*60,60,0,1))
  return blocks.get(key)
}
const surfaceRoad=r=>r.k<10&&!(r.flags&6)
const findings=[]
let max=0,edgeMax=0
for(const q of connections){
  if(q.indoor||q.hidden||q.void||q.subway||q.s.name==='Manukau')continue
  if(current!==q.s.name){
    current=q.s.name
    area(q.s.x,q.s.z,348)
    blocks.clear()
  }
  counts.spans++
  const n=Math.ceil(q.span/.155)
  const loc=(j,side)=>{
    const t=j/n,d=q.span*t
    const w=q.miter?d+(q.miter[0]*(1-t)+q.miter[1]*t)*side:d
    return [q.x+q.tx*w-q.tz*side,q.z+q.tz*w+q.tx*side,tread(q,d,side)]
  }
  let high=-Infinity,why=''
  for(let j=0;j<=n;j++){
    for(const v of [-.84,-.42,0,.42,.84]){
      const [x,z,y]=loc(j,v*q.half)
      const terrain=groundAt(block(x,z),x,z)+.132
      const error=terrain-y
      counts.samples++
      // At the bottom edge of a stair the ground meets the vertical
      // riser. It may rise part-way up that face, never above the step.
      const toe=q.count&&(q.rise>0?!j:j===n)
      if(toe){edgeMax=Math.max(edgeMax,error);counts.landings++}
      else max=Math.max(max,error)
      if(error>(toe?.087:.008)&&error>high){
        high=error;why=[q.s.name,connections.indexOf(q),x,z,y,error,j,n,v]
      }
    }
  }
  if(why)findings.push(why)
  for(let j=0;j<=n;j+=6)for(const side of [-1,1]){
    const [x,z,y]=loc(j,side*(q.half+.27))
    const road=world.roadAt(x,z,.37,surfaceRoad)
    const rail=trackNear(world,x,z,2.46)
    if(!road&&!rail)continue
    counts.roads+=+!!road;counts.rails+=+!!rail
    // Even a deliberately high sample must not cut into a road or
    // running formation where the two footprints come together.
    assert.equal(approachGrade(world,x,z,y+.151),y+.151,q.s.name)
  }
}
console.log(counts,{max,edgeMax})
if(findings.length)console.log(findings.map(v=>v.map(x=>typeof x==='number'?+x.toFixed(3):x).join(' ')).join('\n'))
assert.equal(findings.length,0)
assert(counts.samples>50000&&counts.roads>20&&counts.rails>20)
// Confirm the underlay covers concrete at the two formerly grassy
// approaches, without sealing a bank beneath the raised bridge.
function hard(x,z){
  area(x,z,142)
  blocks.clear()
  let covered=false,t=0,v=0
  const context={
    save(){},restore(){},
    transform(tx,tz,nx,nz,u,w){
      t=(x-u)*tx+(z-w)*tz
      v=(x-u)*nx+(z-w)*nz
    },
    fillRect(l,a,width,depth){
      if(t>=l&&t<=l+width&&v>=a&&v<=a+depth)covered=true
    }
  }
  stationBed(context,block(x,z),'#00ff00')
  return covered
}
assert(hard(2433.516,-196.456),'Parnell exposed eastern path')
assert(hard(2758,-853.33),'The Strand entrance')
assert(!hard(4136.58,3716.27),'Greenlane elevated ramp')
