// node test/architecture-dormers.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {pathBounds,within} from '../src/auckland/world.js'
import {dormerPages} from '../src/auckland/architecture-dormer-data.js'
import {dormerPlans,dormerWall,nearDormer,packedDormers,supportedDormer} from '../src/auckland/architecture-dormer-plan.js'
import {roofFixtures} from '../src/auckland/outlook-roof-fixtures.js'
import {outlook} from '../src/auckland/outlook-build.js'

const {world,area,get}=district()
let total=0,homesChecked=0,switchError=0

function guards(m,plans){
  const {r}=m
  for(const index of [0,1,2,3,4,6,7,8,9,10,11,12,13,14]){
    const changed=structuredClone(r)
    if(index===1||index===12)changed[index][1]++
    else if(index>=10)changed[index]=[1]
    else changed[index]=(r[index]||0)+1
    assert(!dormerPlans({...m,r:changed}),'Changed parent '+m.id+' field '+index)
  }
  const repaint=r.slice()
  repaint[5]=0x885533
  assert.deepEqual(dormerPlans({...m,r:repaint}),plans)
  assert(!nearDormer(plans,m.a-10,m.b-10))
  for(const q of plans){
    const height=(x,z)=>q.base+q.grade*((x-q.x)*q.c+(z-q.z)*q.d)
    assert(nearDormer(plans,q.x,q.z))
    assert(supportedDormer(q,height))
    assert(dormerWall(q,height))
    assert(!dormerWall(q,(x,z)=>height(x,z)-.1))
    assert(!dormerWall(q,(x,z)=>height(x,z)+.3))
    assert(!supportedDormer(q,(x,z)=>height(x,z)+.06))
    const [a,b]=q.ring[3]
    assert(!supportedDormer(q,(x,z)=>Math.hypot(x-a,z-b)<.1?NaN:height(x,z)))
    for(const [x,z] of q.ring){
      assert(within(r[1],x-m.s.x,z-m.s.z,.1))
      assert(nearDormer(plans,x,z))
    }
  }
}

function walking(m,plans){
  area(m.x,m.z,158)
  for(let level=0;level<3;level++){
    const b=new District(world,m.x-.02,m.z-.02,.04,level,1)
    const emit=b.face
    const sides=new Map(plans.map(q=>[q,new Set()]))
    b.face=function(material,tint,a,d,c,e,...rest){
      if(material==='archIron'||material==='panTiles'){
        const p=b.worldPoint(...a)
        const q=plans.find(q=>Math.abs(p.y-q.peak)<.001&&Math.hypot(p.x-q.x,p.z-q.z)<.003)
        if(q){
          const [j,k,l]=[d,c,e].map(point=>b.worldPoint(...point))
          assert((j.z-p.z)*(k.x-p.x)-(j.x-p.x)*(k.z-p.z)>0,'Inverted roof')
          const indices=[j,k,l].map(v=>q.ring.findIndex(([x,z])=>Math.hypot(v.x-x,v.z-z)<.034))
          const side=indices[0]===2?'left':'right'
          const uv=rest[0]
          assert(uv[5]<uv[1]&&uv[1]===0,'Upside down courses')
          assert.deepEqual(indices,side==='left'?[2,1,0]:[4,3,2])
          for(const [i,v] of [j,k,l].entries()){
            assert(Math.abs(v.y-(indices[i]===2?q.peak:q.eave))<.002)
          }
          const seen=sides.get(q)
          assert(!seen.has(side),'Duplicate cover')
          seen.add(side)
        }
      }
      return emit.call(this,material,tint,a,d,c,e,...rest)
    }
    homes(b)
    for(const set of sides.values())assert.equal(set.size,2,'Missing cap '+m.id+' level '+level)
    for(const {p,u,i} of b.finish().parts){
      assert(p.every(Number.isFinite)&&u.every(Number.isFinite))
      assert(i.every(k=>3*k<p.length))
    }
  }
}

function skyline(key,s,expected){
  const raw=readFileSync(new URL('../Auckland-data/outlook/'+key+'.js',import.meta.url),'utf8')
  const {city}=outlook(gunzipSync(Buffer.from(raw.split('"')[3],'base64')))
  const dormers=packedDormers(s)
  assert.equal(dormers.length,expected)
  const roofs={x:s.x,z:s.z,b:[],dormers}
  const result=roofFixtures(roofs,city)
  assert(result,'Missing skyline '+key)
  const {position,owner,index,colour}=result
  assert.equal(index.length,27*expected)
  assert.equal(position.length,39*expected)
  assert(index.every(k=>3*k<position.length))
  for(const [k,{dormer:q,i,j}] of dormers.entries()){
    for(let l=13*k;l<13*(k+1);l++){
      assert.equal(owner[l*2],i)
      assert.equal(owner[l*2+1],j)
      assert.equal(colour[l*4+3],18)
    }
    for(const [l,[x,z]] of [...q.ring,[q.x,q.z]].entries()){
      const p=(13*k+7+l)*3
      assert(Math.abs(s.x+600+position[p]/32-x)<.016)
      assert(Math.abs(s.z+600+position[p+2]/32-z)<.016)
      const delta=Math.abs(position[p+1]/32-(l===2||l===5?q.peak:q.eave))
      assert(delta<.088,'Height jump '+key+' '+delta)
      switchError=Math.max(switchError,delta)
    }
  }
  const stale=structuredClone(roofs)
  for(const {dormer} of stale.dormers)dormer.base+=.18
  assert(!roofFixtures(stale,city),'Detached geometry')
}

for(const [key,rows] of Object.entries(dormerPages)){
  const s=get(key)
  let expected=0
  for(const [id,,profiles] of rows){
    const r=s.b.find(row=>row[0]===id)
    const m={s,r,id,...pathBounds(r[1],.1,s.x,s.z)}
    const plans=dormerPlans(m)
    assert.equal(plans?.length,profiles.length,'Stale '+id)
    guards(m,plans)
    walking(m,plans)
    homesChecked++
    expected+=plans.length
  }
  skyline(key,s,expected)
  total+=expected
}
assert(total>=26&&homesChecked>=15)
console.log({homesChecked,projections:total,walks:3*homesChecked,switchError})
