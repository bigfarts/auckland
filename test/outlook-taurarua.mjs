// node test/outlook-taurarua.mjs
// Two independent 60 m handoffs around Point Resolution. The white
// bridge switches piece by piece and the causeway switches as a whole.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {outlook} from '../src/auckland/outlook-build.js'
import {inletOutlook} from '../src/auckland/outlook-taurarua.js'
import {tauraPaths} from '../src/auckland/terrain-taurarua.js'
import {estuaryPoint,estuaryRows,estuaryLevel} from '../src/auckland/terrain-estuary.js'

const input=gunzipSync(Buffer.from(readFileSync(new URL(
  '../Auckland-data/outlook/3_-1.js',import.meta.url),'utf8').split('"')[3],'base64'))
const n=input.readUInt32LE(16+input.readUInt32LE(8)*14)
const {position,owner,index}=outlook(input,false).city
const active=new Set(),cells=new Set()
for(const k of index)if(k>=n)active.add([owner[k*2],owner[k*2+1],
  position[k*3]+4200*32,position[k*3+1],position[k*3+2]-600*32].join())
let tested=0,triangles=0
const expect=(x,z,p)=>{
  const cell=[Math.floor(x/60),Math.floor(z/60)]
  const tag=[...cell,...p.map(v=>Math.round(Math.fround(v)*32))].join()
  cells.add(cell.join())
  assert(active.has(tag),'missing crossing point '+tag)
  tested++
}
for(const p of tauraPaths.get(223210053).pieces){
  const x=(p.a.x+p.b.x)*.5,z=(p.a.z+p.b.z)*.5
  for(const v of [-p.half,p.half])for(const q of [p.a,p.b])
    expect(x,z,[q.x+q.nx*v,q.h,q.z+q.nz*v])
}
for(const [u] of estuaryRows){
  for(const [v,role] of [[-10.037,2],[-6.598,2],[-6.598,1],[-.556,1],[5.447,1],
    [5.447,3],[8.977,3],[9.214,4],[10.99,4],[12.769,4]]){
    const [x,z]=estuaryPoint(u,v)
    expect(3944.86,-679.1,[x,estuaryLevel(u,v,role),z])
  }
}
const b={
  cell(){},
  line(...values){assert(values.every(Number.isFinite));triangles+=8},
  face(type,col,a,c,d,e){
    assert(Number.isFinite(col))
    for(const p of [a,c,d,e])if(p)assert(p.every(Number.isFinite))
    triangles+=e?2:1
  }
}
inletOutlook(b,3,-2)
inletOutlook(b,2,-1)
assert.equal(triangles,0)
inletOutlook(b,3,-1)
assert(triangles<7000)
assert(cells.size>=3)
console.log({cells:cells.size,tested,triangles})
