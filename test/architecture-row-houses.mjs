// node test/architecture-row-houses.mjs
// Inspect all landings, glass and joinery in two four-home buildings.
// The atlas must count only the lights verified in two clear views.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {bandPages} from '../src/auckland/architecture-veranda-data.js'
import {recordedWalls} from '../src/survey/evidence.js'

function surfaces(b,local){
  const result=[]
  const face=b.face.bind(b)
  b.face=(kind,col,...args)=>{
    const points=args.slice(0,4).filter(Boolean).map(([a,y,h])=>{
      const v=b.worldPoint(a,y,h)
      return [...local(v.x,v.z),v.y-44.2]
    })
    const [u,w,y]=[0,1,2].map(i=>points.map(p=>p[i]))
    result.push({kind,col,l:Math.min(...u),r:Math.max(...u),a:Math.min(...y),h:Math.max(...y),
      near:Math.min(...w),far:Math.max(...w)})
    return face(kind,col,...args)
  }
  homes(b)
  return result
}

const {world,area}=district()
const tally={entries:0,lights:0,rails:0,panels:0,posts:0}
for(const [id,frames,count,centres] of [
  [4100603,[15,10],6,[5.91,7.36,19.08,20.50]],
  [4100607,[19,14],4,[.88,12.57,14.00,25.41]]
]){
  const {stamp,sections:{base:[x,z,c,s]},trace}=bandPages['12_11'].plans.find(p=>p.id===id)
  const local=(a,b)=>[(a-x)*c+(b-z)*s,(a-x)*s-(b-z)*c]
  area(x,z,168)
  const m=[...world.houses(x,z,46)].find(p=>p.id===id)
  const observed=recordedWalls({id,stamp,evidence:{stamp}})
  assert.equal(observed.walls,2)
  assert.equal(observed.glass.length,count)
  assert.deepEqual(observed.photo.frames,frames)
  const row=trace.find(([j])=>!j)[1]
  for(const level of [0,1,2]){
    const b=new District(world,m.x-.02,m.z-.02,.04,level,1)
    const f=frontage(b,m)
    assert(!f.garage&&!f.wing&&f.units.length===4)
    const panels=surfaces(b,local)
    const front=panels.filter(p=>p.near>-.205&&p.far<.262)
    const glass=front.filter(p=>p.kind==='housePane')
    const offsets=b.obstacles.map(([x,z])=>local(x,z))
    assert.equal(offsets.filter(([,w])=>Math.abs(w+1.72)<.086).length,4)
    for(const [i,o] of row.entries()){
      const unit=f.units.find(q=>q.opening===o)
      const [u,w]=local(unit.door.x,unit.door.z)
      assert(Math.abs(u-centres[i])<.08&&Math.abs(w)<.078,[id,u,w])
      const origin=u-(o.door[0]+o.door[1])*.005
      assert(front.some(p=>p.kind==='paint'&&p.col===o.door[5]&&
        p.l<u&&p.r>u&&p.h-p.a>1.8&&p.near>.05),'Missing entrance leaf')
      const [sideline]=o.sidelight
      const side=origin+(sideline+(sideline<o.door[0]*.01?o.door[0]:o.door[1])*.01)*.5
      assert(glass.some(p=>p.l<side&&p.r>side&&p.h<2.22&&p.a<1),'Missing fixed sidelight')
      assert(!offsets.some(([a,w])=>Math.abs(u-a)<.47&&w<0&&w>-2),'Post blocks door')
      for(const [l,r,a,h,body] of o.spandrels){
        const x=origin+(l+r)*.5
        assert(front.some(p=>p.kind==='paint'&&p.col===body&&p.l<x&&p.r>x&&p.a<a+.11&&p.h>h-.09))
        tally.panels++
      }
      for(const [l,r,a,h,,,rails] of [...o.windows,...o.secondary]){
        if(h<300)continue
        const x=origin+(l+r)*.005
        assert(glass.some(p=>p.l<x+.11&&p.r>x-.11&&p.h>h*.01-.14&&p.a<a*.01+.14))
        for(const at of rails){
          assert(front.some(p=>p.l<x+.08&&p.r>x-.08&&p.r-p.l>.54&&
            p.a<=at*.01+.004&&p.h>=at*.01-.004&&p.h-p.a<.115),'Rail '+[id,level,x,at])
          tally.rails++
        }
        tally.lights++
      }
      tally.entries++
    }
    assert(panels.some(p=>p.near<-.54&&p.r-p.l>26&&p.h-p.a>1.3),'Raked soffit')
    tally.posts+=4
  }
}
assert.deepEqual(tally,{entries:24,lights:48,rails:96,panels:48,posts:24})
console.log('Terraced homes at all three walking distances',tally)
