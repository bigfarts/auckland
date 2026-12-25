// node test/corner-bars.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {approaches} from '../src/auckland/streetscape-markings.js'
import {survey,junctions} from '../src/auckland/streetscape-survey.js'
import {observedYield,turnPaint} from '../src/auckland/streetscape-turn-paint.js'
import bars from '../src/auckland/streetscape-corner-bars.js'

const {area,get,world}=district()
let n=0,metres=0

// The near canvas uses world coordinates. The horizon texture uses
// page coordinates. Verify both deliver the same paths at both ends of
// the Gidran Street way, including the end outside the current block.
function strokes(s,b){
  const paths=[],stack=[]
  let ox=b?0:s.x,oz=b?0:s.z
  const g={
    save(){stack.push([ox,oz])},restore(){[ox,oz]=stack.pop()},
    beginPath(){},closePath(){},stroke(){},fill(){},setLineDash(){},
    translate(x,z){ox+=x;oz+=z},
    moveTo(x,z){paths.push([]);this.lineTo(x,z)},
    lineTo(x,z){paths.at(-1).push(x+ox,z+oz)}
  }
  turnPaint(g,s,b)
  return paths
}

for(const [key,sets] of Object.entries(bars)){
  const s=get(key)
  const b=new District(world,s.x,s.z,1200,0,1)
  const ink=strokes(s,b)
  assert.deepEqual(ink,strokes(s))
  assert.deepEqual(strokes({...s,cornerBars:undefined}),[])
  assert.equal(ink.length,4*sets.length)
  for(const plan of sets){
    const [x,z]=plan.centre
    area(x,z,160)
    const block=new District(world,x-30,z-30,60,0,1)
    const active=approaches(survey(block,66).posts,junctions(block,47)).filter(
      a=>a.e.b.x===x&&a.e.b.z===z&&observedYield(world,a.e))
    assert.equal(active.length,1)
    const {e,kind}=active[0]
    assert.equal(kind,'yield')
    assert(!observedYield(world,{...e,b:{x:x+1,z}}))
    const [u,v,p,q]=plan.bars[0]
    const span=Math.hypot(p-u,q-v)
    assert(span>e.width*.5+1.2&&span<9)
    assert.deepEqual(plan.white[0].slice(0,2),[p,q])
    for(let k=0;k<=64;k++)for(const w of [-.147,.147]){
      assert(sealDistance(world,u+(p-u)*k/64+(v-q)*w/span,v+(q-v)*k/64+(p-u)*w/span)<-.10)
    }
    const [a,c,d,f]=plan.triangles[0]
    assert(sealDistance(world,a,c)<-1.05&&sealDistance(world,d,f)<-1.05)
    assert((a-d)*e.tx+(c-f)*e.tz>3.7)
    n++
    metres+=span
  }
}
assert.equal(n,4)
console.log('Measured Give Way bars',n,'total length',+metres.toFixed(2),'m')
