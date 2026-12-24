// node test/pole-heights.mjs [--all]
// An observation can only replace an estimated height on an extant,
// non-transmission street pole that stayed close to its source.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import heights from '../src/auckland/streetscape-pole-heights.js'
import {supportData} from '../src/auckland/streetscape-power.js'
import {support} from '../src/auckland/streetscape-survey.js'

const {world,sheet}=district()
const all=process.argv.includes('--all')
const keys=Object.keys(heights).sort((a,b)=>{
  const [i,j]=a.split('_').map(Number),[p,q]=b.split('_').map(Number)
  return i-p||j-q
})
const streets=new Set()
let tested=0,fitted=0,absent=0,protectedHeights=0
for(const key of all?keys:keys.filter((_,i)=>i%103===0)){
  const b=sheet(key)
  const record=Buffer.from(heights[key],'base64')
  assert.equal(record.length%5,0)
  const seen=new Set()
  for(let i=0;i<record.length;i+=5){
    const u=record.readInt16LE(i),v=record.readInt16LE(i+2)
    const x=u/10+b.ox,z=v/10+b.oz,h=record[i+4]/10
    assert(!seen.has(u*32768+v))
    seen.add(u*32768+v)
    const source=support(world,x,z)?.p
    assert.equal(source?.k,15)
    assert.equal(source?.h,0)
    assert(h>=7.3&&h<13.4)
    tested++
    const s=supportData(b,x,z)
    if(!s){absent++;continue}
    if(s.major||s.secondary&&!s.fit||!s.road||Math.hypot(s.x-x,s.z-z)>1.94){
      protectedHeights++
      continue
    }
    assert.equal(s.h,s.fit?.h??h)
    fitted++
    if(s.road.road.name)streets.add(s.road.road.name)
  }
}
console.log({tested,fitted,absent,protectedHeights,streets:streets.size})
assert(fitted>.65*tested)
