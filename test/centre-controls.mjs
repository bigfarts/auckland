// node test/centre-controls.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {streetNodes} from '../src/auckland/intersection.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {approaches} from '../src/auckland/streetscape-markings.js'
import {controlCentre} from '../src/auckland/streetscape-control-line.js'

const {sheet,world}=district()
const controls=new Map([[174189253,-.575],[7637173,-.358],[7632089,.261],[6172356,.046]])
let checked=0,accepted=0,signals=0,variable=0
for(const key of ['0_3','-1_2','13_3','-3_5','1_11','14_10','-1_-1','1_5','12_11']){
  const b=sheet(key)
  const arms=approaches(survey(b,0).posts,[...streetNodes(b)])
  for(const a of arms){
    const {kind,e}=a,offset=controlCentre(world,a)
    if(kind==='signal'){
      assert.equal(offset,undefined)
      signals++
      continue
    }
    if(e.n!==2||e.k<4)continue
    checked++
    if(offset==null)continue
    accepted++
    assert(Number.isFinite(offset)&&offset>=-1.47&&offset<=1.18)
    assert(e.width*.5-Math.abs(offset)>2.53)
    if(Math.abs(offset)>.2)variable++
    for(const override of [{kind:'signal'},{turn:1},{length:3},{e:{...e,n:3}},{e:{...e,circle:true}}]){
      assert.equal(controlCentre(world,{...a,...override}),undefined)
    }
    assert.equal(controlCentre({at:()=>undefined},a),undefined)
    const expected=controls.get(e.id)
    if(expected!=null&&Math.abs(offset-expected)<.04)controls.delete(e.id)
  }
}
assert.equal(controls.size,0)
assert(accepted>24&&signals>0&&variable>6)
console.log({checked,accepted,signals,variable})
