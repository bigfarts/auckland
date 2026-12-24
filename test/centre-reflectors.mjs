// node test/centre-reflectors.mjs
import assert from 'node:assert/strict'
import {roadTrace,tracedReflectors} from '../src/auckland/streetscape-traces.js'
import data from '../src/auckland/streetscape-trace-data.js'

const dash=t=>[t*20,0,t*20+60,0]
const test={x:25,z:-2,lines:[
  dash(0),dash(10),dash(20),dash(30),
  dash(70),dash(80),[1800,0,2400,0],dash(140),dash(150),
  [3000,37,3000,97]
]}
assert.deepEqual(tracedReflectors(test).map(q=>q.x),[31.5,51.5,101.5,171.5])

let fitted=0,ways=0
for(const id of Object.keys(data).map(Number)){
  const trace=roadTrace(id)
  const markers=tracedReflectors(trace)
  if(!markers.length)continue
  ways++
  for(const p of markers){
    assert(Math.abs(Math.hypot(p.tx,p.tz)-1)<1e-6)
    let left=false,right=false
    for(const q of trace.lines){
      const n=q.length
      const x=trace.x+(q[0]+q[n-2])*.025-p.x
      const z=trace.z+(q[1]+q[n-1])*.025-p.z
      const d=x*p.tx+z*p.tz
      if(Math.abs(x*p.tz-z*p.tx)>.001||Math.abs(d)<4||Math.abs(d)>6.07)continue
      const length=Math.hypot(q[n-2]-q[0],q[n-1]-q[1])*.05
      if(length>=1.65&&length<=4.43){
        if(d<0)left=true
        if(d>0)right=true
      }
    }
    assert(left&&right,id)
    fitted++
  }
}
assert(fitted>3000&&ways>300)
console.log({ways,fitted})
