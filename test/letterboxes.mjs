// Inferred installations must stay inside the envelope used to keep
// shrubs and furniture clear. Check the emitted mesh as well as the
// plan, including sloping ground, metalwork and both door sides.
import assert from 'node:assert/strict'
import {District} from '../src/auckland/batch.js'
import {boxPlan,letterbox} from '../src/auckland/streetscape-letterboxes.js'
const materials=['open','steel','picket','slat','timber','basalt','brick','block','wall']
const installations=new Set()
let count=0,vertices=0
for(const kind of materials)for(const key of [0,1,2,6]){
  for(const slope of [-.358,-.041,.012,.292])for(const h of [.818,1.132,1.804]){
    const rail=['basalt','brick','block','wall'].includes(kind)&&key===6?.468:0
    const s={kind,h,key,legacy:key%2===0,rail}
    const t=-1.032
    const e={x:0,z:3.53,tx:1,tz:0,ground:(u,v=0)=>25.6+slope*(u+v*.434)}
    const q={x:0,z:0,nx:0,nz:1,path:2.386,m:{x:14+key,z:43},f:{number:'73A'}}
    const plan=boxPlan(t,e,q,s)
    assert(plan)
    assert(plan.slot-plan.grade>=.90&&plan.slot-plan.grade<=1.20)
    assert(e.z-plan.front-q.path>=.548)
    const type=plan.insert?plan.wall?'masonry':'fence':plan.open?'post':plan.rear?'raised':plan.mounted?'bracket':'low'
    installations.add(type)
    if(rail)assert(!plan.insert&&plan.mounted&&plan.z-plan.depth>.129)
    const b=new District(null,0,0,60,0,1)
    letterbox(b,t,e,q,s,0x393f45)
    const {labels,parts,solids}=b.finish()
    assert.equal(labels.length,1)
    assert.equal(labels[0][0].msg,'73A')
    assert.equal(solids.length,kind==='open'?1:0)
    for(const {p,n} of parts)for(let i=0;i<p.length;i+=3){
      assert(Math.hypot(p[i]-t,p[i+2])<=.524)
      assert(Math.abs(Math.hypot(n[i],n[i+1],n[i+2])-127)<1.2)
      assert(Number.isFinite(p[i+1]))
      assert(p[i+2]<=plan.front+.001)
      vertices++
    }
    // A projecting box is omitted at an undersized walkway rather
    // than hanging over the pedestrian route or burying the door.
    const tight={...q,path:3.209}
    assert.equal(boxPlan(t,e,tight,s),undefined)
    count++
  }
}
assert.deepEqual(installations,new Set(['low','post','bracket','raised','masonry','fence']))
console.log({count,vertices,installations:[...installations]})
