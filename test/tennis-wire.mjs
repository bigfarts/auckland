// node test/tennis-wire.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import samples from '../scripts/auckland/tennis-wire.json' with {type:'json'}
import {District} from '../src/auckland/batch.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {sportsGrounds,courtKits} from '../src/auckland/streetscape-court-kit.js'
import {courtWire} from '../src/auckland/streetscape-wire-data.js'
import {enclosureParts} from '../src/auckland/streetscape-court-wire.js'
import {courts,courtPosition,playingSize,onCourt,TENNIS,NETBALL} from '../src/auckland/streetscape-courts.js'
import {frontageFixtures,boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {foundationRuns} from '../src/auckland/boundary-light.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {nearSegment} from '../src/auckland/world-math.js'

function collision(b,x,z,r){
  return b.obstacles.some(([a,c,w,d,yaw])=>{
    const u=(x-a)*Math.cos(yaw)-(z-c)*Math.sin(yaw)
    const v=(z-c)*Math.cos(yaw)+(x-a)*Math.sin(yaw)
    return Math.hypot(Math.max(0,Math.abs(u)-w),Math.max(0,Math.abs(v)-d))<r
  })
}

function standing(b,c,x,z,rise,height,head=null){
  // Check the actual near/far post mesh against both terrain levels.
  const vertices=b.batches.get(b.level===2?'far':'metal').p
  let lo=Infinity,hi=-Infinity
  for(let j=0;j<vertices.length;j+=3){
    const u=vertices[j]+b.ox,v=vertices[j+2]+b.oz
    if(Math.hypot(u-x,v-z)<(head?.164:.075))lo=Math.min(lo,vertices[j+1])
    const [tx,tz]=head??[x,z]
    if(Math.hypot(u-tx,v-tz)<(head?.46:.075))hi=Math.max(hi,vertices[j+1])
  }
  const base=Math.min(groundAt(b,x,z),groundAt(c,x,z))+.132
  const cap=(head?rise+.132:Math.min(base,rise+.132))+height
  assert(lo<=base-.04&&lo>base-.96)
  assert(hi>=cap&&hi<cap+(head?.29:.1))
  assert(collision(b,x,z,.06))
}

const {area,world}=district()
const totals={sites:0,wires:0,posts:0,masts:0,walk:0}
assert.equal(courtWire.length,samples.length)
for(const [i,site] of courtWire.entries()){
  const {hosts,grade,rails,masts}=site
  assert.deepEqual(rails,samples[i].wire)
  assert.deepEqual(masts,samples[i].poles)
  const x0=hosts[0][1]*.025,z0=hosts[0][2]*.025
  area(x0,z0,135)
  const list=[...courts(world,x0,z0,24)]
  const group=hosts.map(([id])=>list.find(p=>p.id===id))
  const x=group.reduce((s,t)=>s+t.x,0)/group.length
  const z=group.reduce((s,t)=>s+t.z,0)/group.length
  const at=(u,v)=>courtPosition({...group[0],x,z},u,v)
  const plane=(u,v)=>grade[0]*.01+grade[1]*u+grade[2]*v
  const blocks=[0,1,2].map(level=>new District(world,x-36,z-36,72,level,1))
  const first=blocks[0]
  const records=survey(first,10)
  const points=[...records.points,...records.posts,...correctedTrees(first),...frontageFixtures(first)]
  const spans=[...records.lines,...foundationRuns(first,0),...boundaryRuns(first,0),...accessPaths(first)]
  const check=(x,z)=>{
    assert(!points.some(t=>Math.hypot(t.x-x,t.z-z)<.41))
    assert(!spans.some(r=>nearSegment(x,z,r.ax,r.az,r.bx,r.bz)<.25**2))
    assert(!world.blocked(x,z,.2))
    for(const q of group){
      const [l,w]=playingSize(q,q.kind&NETBALL?NETBALL:TENNIS)
      const u=(x-q.x)*q.tx+(z-q.z)*q.tz,v=(z-q.z)*q.tx-(x-q.x)*q.tz
      assert(Math.abs(u)>l+1.2||Math.abs(v)>w+1.2)
    }
  }
  for(const q of group){
    for(const changed of [{x:q.x+.04},{kind:TENNIS|32},{front:q.front+.32}]){
      assert.equal([...enclosureParts(first,{...q,...changed})].length,0)
    }
    for(const key of ['blocked','roadAt']){
      const b=new District(Object.assign(Object.create(world),{[key]:()=>true}),x-36,z-36,72,0,1)
      assert.equal([...enclosureParts(b,q)].length,0)
    }
  }
  if(group.length>1){
    const b=new District(Object.assign(Object.create(world),{near:()=>[]}),x-36,z-36,72,0,1)
    assert.equal([...enclosureParts(b,group[0])].length,0)
    for(let j=-34;j<=34;j++)assert(group.some(p=>onCourt(p,...at(j*.5,0))))
  }
  function gate(b,axis,d,low,high){
    const width=high-low
    assert(width>=95&&width<=210)
    for(const off of width>200?[-51,51]:[0])for(let j=-12;j<=12;j++){
      const t=(low+high)*.005+off*.01,a=.01*d+.15*j
      const [u,v]=axis?at(t,a):at(a,t)
      assert(!world.blocked(u,v,.3)&&!collision(b,u,v,.3))
      if(!j){
        for(const batch of b.batches.values()){
          for(let k=0;k<batch.p.length;k+=3){
            if(Math.hypot(batch.p[k]+b.ox-u,batch.p[k+2]+b.oz-v)<.35)
              assert(batch.p[k+1]-groundAt(b,u,v)-.132>2)
          }
        }
      }
      totals.walk++
    }
  }
  for(const b of blocks){
    const kits=[...courtKits(b,true)]
    assert.equal(kits.filter(k=>k.enclosure).length,rails.length+masts.length)
    sportsGrounds(b)
    assert.equal(kits.length,b.obstacles.length)
    for(const {i,p} of b.batches.values()){
      assert(p.every(Number.isFinite)&&i.every(j=>j>=0&&j<p.length/3))
    }
    const other=blocks[b.level?0:1]
    function owned(x,z){
      const segment=new District(world,x-.2,z-.2,.4,b.level,1)
      sportsGrounds(segment)
      assert.equal(segment.obstacles.length,1)
      assert(collision(segment,x,z,.04))
    }
    const pairs=new Map(),supports=new Set(),ends=[]
    for(const [axis,d,h,row,shared,head] of rails){
      const local=t=>axis?[t*.01,d*.01]:[d*.01,t*.01]
      const low=row[0],high=row.at(-1)
      owned(...at(...local((low+high)/2)))
      for(let t=low;t<=high;t+=23){
        const [x,z]=at(...local(t))
        if(!b.level)check(x,z)
        assert(collision(b,x,z,.025))
      }
      for(const t of row){
        const [u,v]=local(t),key=String([u,v])
        if(t===low&&(shared&1)||t===high&&(shared&2)){ends.push(key);continue}
        assert(!supports.has(key))
        supports.add(key)
        standing(b,other,...at(u,v),plane(u,v),h*.01)
        if(!b.level)totals.posts++
      }
      const key=String([axis,d])
      if(head!=null){
        ends.push(String(local(head)))
        gate(b,axis,d,high,head)
      }else if(pairs.has(key))gate(b,axis,d,pairs.get(key),low)
      if(head==null)pairs.set(key,high)
    }
    assert(ends.every(key=>supports.has(key)))
    for(const [j,[a,c,h]] of masts.entries()){
      const [u,v]=site.feet[j].map(q=>q*.01)
      const [x,z]=at(u,v)
      if(!b.level)check(x,z)
      owned(x,z)
      standing(b,other,x,z,plane(a*.01,c*.01),h*.01,at(a*.01,c*.01))
    }
  }
  totals.sites++
  totals.wires+=rails.length
  totals.masts+=masts.length
}
assert.deepEqual(totals,{sites:2,wires:10,posts:72,masts:4,walk:450})
console.log(totals)
