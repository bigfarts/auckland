// Compare incremental street arrivals against the original unsplit
// spatial index, including groups straddling negative cell coordinates.
import assert from 'node:assert/strict'
import {Stream} from '../src/auckland/stream.js'

const groups=new Map()
const stream=Object.assign(Object.create(Stream.prototype),{
  groups,obstacles:new Map(),gardenSteps:{rebuild(){}},ready:[],stats:{compile:0}
})
const expected=()=>{
  const cells=new Map()
  for(const [x,z,w,d,a] of Array.from(groups.values(),g=>g.solids).flat()){
    const r=Math.hypot(w,d)+.213
    for(let i=Math.floor((x-r)/12);i<=Math.floor((x+r)/12);i++)
      for(let j=Math.floor((z-r)/12);j<=Math.floor((z+r)/12);j++){
        const key=i*65536+j
        if(!cells.has(key))cells.set(key,[])
        cells.get(key).push({x,z,w,d,s:Math.sin(a),c:Math.cos(a)})
      }
  }
  return [...cells]
}
for(let step=0;step<40;step++){
  const x=step%4*60-120,z=step%3*60-60
  const key=x+'_'+z
  if(step%5===4)groups.delete(key)
  else groups.set(key,{solids:[
    [x+.02,z+.04,2,.124,0],[x+59.8,z+59.73,6.3,2,-.64],[x+6,z+21,1,4,step*.021]
  ]})
  const reference=expected()
  for(let pass=0;pass<2;pass++){
    stream.reindex=true
    stream.apply()
    assert.deepEqual([...stream.obstacles],reference)
  }
}
console.log('Streaming collision buckets match all insertions, removals and replacements')
