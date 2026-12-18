// node test/median-walks.mjs [median_survey.py --audit output.json]
// Probe retained grades, normal directions and access on both road halves.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {vergeLanes} from '../src/auckland/streetscape-verge.js'
import {plantedMedian,medianWalks} from '../src/auckland/streetscape-medians.js'
import {sealDistance} from '../src/auckland/road-footprint.js'

const {world,area}=district()
const sites=process.argv[2]?JSON.parse(readFileSync(process.argv[2])).filter(r=>r.accepted):[
  {id:-207134646,start:[13081.15,13103.3],end:[13023.15,13304.75],width:7.12,metres:210,partners:[-150736570]},
  {id:-150736570,start:[12995.9,13355.85],end:[13065.65,13096.6],width:6.72,metres:269,
    partners:[-627832390,-623928289,-207134646]}
]
let probes=0,pairs=0,clear=0,rise=0,arrivals=0
for(const row of sites){
  const uid=Math.abs(row.id),sign=Math.sign(row.id)
  const bit=sign>0?256:512,flags=1|128|768|1024|4096|(sign>0?8192:0)
  const fake=[[uid,4,738,2,flags],[uid,4,738,2,flags|2],[uid,4,738,2,flags^8192]]
  assert(plantedMedian(uid,sign)&&!plantedMedian(uid,-sign))
  medianWalks(fake)
  medianWalks(fake)
  assert.deepEqual(fake.map(r=>r[4]),[flags-bit,flags|2,flags^8192])

  const [ax,az]=row.start,[bx,bz]=row.end
  const x=(ax+bx)*.5,z=(az+bz)*.5,r=row.metres*.5
  area(x,z,r+127)
  const seen=new Set()
  let n=0,match=0,longest
  for(const t of world.segments(x,z,r+42)){
    if(t.id!==uid)continue
    const key=[t.ax,t.az,t.bx,t.bz].map(v=>v.toFixed(2)).join('/')
    if(seen.has(key))continue
    seen.add(key)
    assert(t.flags&1&&!(t.flags&94)&&!(t.flags&bit))
    assert.equal(sign,t.flags&8192?1:-1)
    const nx=sign*t.tz,nz=-sign*t.tx
    for(const p of vergeLanes(t))
      assert((p.ax-t.ax)*nx+(p.az-t.az)*nz<0,'the outer walk must stay on the left of travel')
    if(!longest||longest.len<t.len)longest=t
    const count=Math.max(1,Math.ceil(t.len/1.18))
    for(let i=0;i<count;i++){
      const u=t.ax+t.tx*t.len*(i+.5)/count,v=t.az+t.tz*t.len*(i+.5)/count
      if(!world.at(u,v))continue
      const a=u+nx*(t.half+1.25),c=v+nz*(t.half+1.25),h=world.terrain(a,c)
      const delta=Math.abs(h-world.terrain(u,v))
      assert(delta<.943,'avoid a path at a different grade')
      rise=Math.max(rise,delta)
      if(sealDistance(world,a,c)>.11)clear++
      n++
      const other=world.roadAt(a+nx*row.width*.5,c+nz*row.width*.5,15,
        q=>row.partners.includes(q.flags&8192?q.id:-q.id))
      if(!other)continue
      const across=(other.x-u)*nx+(other.z-v)*nz
      if(across<=t.half)continue
      assert(Math.abs(world.terrain(other.x,other.z)-h)<1.1+across*.065)
      match++
    }
  }
  assert(n>0&&match>n*.91)
  probes+=n
  pairs+=match
  const s=longest
  if(s.flags&(sign>0?512:256)){
    const [a,c]=world.spawn((s.ax+s.bx)*.5,(s.az+s.bz)*.5,false,s.name)
    assert(Number.isFinite(a+c))
    assert(!world.blocked(a,c,.264))
    const near=world.roadAt(a,c,8.05,r=>r.id===uid)
    if(near&&Math.sign(near.side)===sign&&near.d<=near.road.half+row.width*.5){
      const walk=world.roadAt(a,c,.25,r=>r.k>=11&&r.k<=14)
      assert(walk,'avoid spawning on a planted median')
    }
    arrivals++
  }
}
console.log({sides:sites.length,probes,pairs,clear,rise,arrivals})
assert(!!probes&&clear>probes*.89&&pairs>probes*.958)
