import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {point,nathanID,nathanPlan} from '../src/auckland/architecture-nathan-plan.js'
import {nathanAprons,nathanCourt} from '../src/auckland/architecture-nathan-grounds.js'
import {forecourts} from '../src/auckland/streetscape-access.js'
import {treesIn} from '../src/auckland/forest.js'
import {within} from '../src/auckland/world.js'

const {get,area,world}=district()
area(2720,744,182)
const s=get('2_0'),row=s.b.find(nathanPlan)
const near=[...forecourts(world,2720,744,80)].filter(q=>q.entrance===nathanID)
const far=nathanAprons(s,[])
assert.equal(near.length,2)
assert.equal(far.length,2)
assert.deepEqual(nathanCourt(row).stalls,[])
const change=structuredClone(row)
change[1][1]++
assert(!nathanCourt(change))
assert(!nathanAprons({...s,b:[change]},[]).length)
for(let i=0;i<2;i++){
  const path=near[i].points
  const [id,concrete,closed]=far[i]
  assert(id===nathanID&&concrete<0)
  assert.equal(closed.length,path.length*2+2)
  for(let j=0;j<path.length;j++){
    const [x,z]=path[j]
    assert(Math.hypot(closed[2*j]*.1+2400-x,closed[2*j+1]*.1-z)<.071)
  }
}
const onApron=(x,z)=>near.some(q=>within(q.points.flat(),x,z))
function touches([x,z],margin=0){
  return beds.some(([a,b,w,h,yaw])=>{
    const c=Math.cos(yaw),s=Math.sin(yaw),u=x-a,v=z-b
    return Math.abs(c*u-s*v)<w+margin&&Math.abs(s*u+c*v)<h+margin
  })
}
let beds
for(const detail of [0,1,2]){
  const b=new District(world,2719.63,743.98,.05,detail,2)
  homes(b)
  assert.equal(b.obstacles.length,3)
  if(beds)assert.deepEqual(beds,b.obstacles)
  beds=b.obstacles
}
const connections=[
  [6.92,23.19,4.19,28.68,63.473,1226630108],
  [65.27,7.97,69.45,7.97,63.41,1118815683]
]
let checks=0
for(const [u,v,U,V,sill,id] of connections){
  const [x,z]=point(U,V)
  assert(world.roadAt(x,z,.3,r=>r.id===id,true))
  for(const edge of [-.49,0,.49]){
    // Advance straight off the sill before turning to meet the path.
    const right=(U-u)>(V-v)
    const at=t=>point(u+(U-u)*(right?t:t*t)+(right?0:edge),
      v+(V-v)*t+(right?edge:0))
    const gap=sill-world.terrain(...at(0))
    assert(gap>0&&gap<.145,String(gap))
    for(let j=3;j<=40;j++){
      const p=at(j/40)
      assert(onApron(...p)&&!touches(p,.2)&&!world.blocked(...p,.21),JSON.stringify({p,u,edge,j}))
      checks++
    }
  }
}
let paths=0
for(const r of world.segments(2720,744,60)){
  if(![1118815683,1022567463,1226630108].includes(r.id))continue
  for(let d=.08;d<r.len;d+=.14){
    const x=r.ax+r.tx*d,z=r.az+r.tz*d
    assert(!touches([x,z],r.half+.28))
    paths++
  }
}
assert(paths>700)
const stems=new Set()
let standard=0
for(let i=44;i<=46;i++)for(let j=11;j<=12;j++){
  const b=new District(world,i*60,j*60,60,0,2)
  treesIn(b)
  for(const t of b.crowns){
    const x=b.ox+t.x,z=b.oz+t.z
    assert(!onApron(x,z),JSON.stringify([t.form,x,z]))
    if(!t.vessel||!touches([x,z]))continue
    assert(!stems.has(t.key)&&!world.blocked(x,z,.15))
    stems.add(t.key)
    if(t.form==='verge')standard++
    assert(b.covers(x,z)&&world.terrain(x,z)<t.y)
  }
}
assert.equal(stems.size,58)
assert.equal(standard,4)
console.log({checks,paths,plants:stems.size})
