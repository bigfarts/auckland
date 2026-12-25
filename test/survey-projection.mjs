// Exercise only the signed additions present in the current archive.
// The optional file contains the first 8192 bytes of one local COG.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {flightDirectory,flightEdition,flightSheet,flightWindow} from '../src/auckland/flight-raster.js'
import {flightPlans,flightField} from '../src/auckland/flight-projection.js'
import {registeredProjection} from '../src/auckland/architecture-renewed.js'
import {pathBounds} from '../src/auckland/world.js'
import measures from '../scripts/auckland/survey-additions.json' with {type:'json'}

const {world,area,get}=district()
const input=process.argv[2]&&readFileSync(process.argv[2])
let count=0,checked=0
for(const {id,sheet,projection,lean} of measures){
  const s=get(sheet),r=s.b.find(q=>q[0]===id)
  assert(r)
  const m={id,s,r,...pathBounds(r[1],.1,s.x,s.z)}
  const view=registeredProjection(m)
  if(!projection){
    assert(!view)
    continue
  }
  const [edition,,quality]=projection
  assert.deepEqual(view,[edition,...lean.map(v=>Math.round(v*100)),quality])
  assert(!registeredProjection({...m,s:{...s,j:s.j+1}}))
  for(const [a,k] of [[r,0],[r,2],[r,4],[r[1],2],[r[12],3]]){
    a[k]++
    assert(!registeredProjection(m))
    a[k]--
  }
  assert.deepEqual(registeredProjection(m),view)
  area(m.x,m.z,125)
  const box=flightWindow(m.x,m.z,2)
  const plan=flightPlans(world,box).find(q=>q.id===id)
  assert(plan)
  if(!plan.slope)assert.deepEqual(plan.prior,view)
  count++
  if(!input)continue
  const i=Math.floor(m.x/480),j=Math.floor((m.z+26400)/720)
  const key=flightSheet(i,j)
  if(!process.argv[2].includes(key))continue
  const index=flightDirectory(input.buffer.slice(input.byteOffset,input.byteOffset+input.byteLength),i,j)
  assert.equal(flightEdition(key,index),edition)
  const field=flightField(box,[plan],null,new Map([[key,index]]))
  assert.equal(field.aligned,1)
  assert.equal(field.refined,0)
  assert(field.data.some(v=>v))
  checked++
}
assert(count>0&&(!input||checked>0))
console.log({count,checked})
