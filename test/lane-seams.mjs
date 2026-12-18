// node test/lane-seams.mjs [--all]
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Region} from '../src/auckland/world.js'
import {roadLayers} from '../src/auckland/paving.js'
import {lanesAcross,markings} from '../src/auckland/streetscape-markings.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {laneSeam,offsetPath} from '../src/auckland/streetscape-lane-seams.js'

const distance=([x,z],[u,v])=>Math.hypot(x-u,z-v)
const length=path=>path.reduce((d,p,i)=>i?d+distance(path[i-1],p):0,0)
function trace(a,offset,to){
  const out=[],record=(x,z)=>out.push([x,z])
  offsetPath({moveTo:record,lineTo:record},a,offset,to)
  return out
}

// Shift an otherwise identical split through a full 3 m / 7 m cycle.
// An isolated dash, even a short distance away, must stay isolated.
const road='Example Road'
function example(phase,{name=road,w=1280,flags=128,count=4,branch=false,flip=false,kerb=false,bend=0}={}){
  const end=6000+phase,p=[5200,6000,5700,6000,end,6000]
  const q=flip?[6600,6000,end,6000]:[end,6000,6600,6000+bend]
  const r=[[1,3,1360,5,128,50,road,p],[2,3,w,count,flags,50,name,q]]
  if(branch)r.push([3,6,670,2,128,50,road,[end,6000,end,6600]])
  const top=kerb?15160:15500
  const c=[[[12700,14500,17000,14500,17000,top,12700,top]]]
  const region=new Region(new Map([['0_0',{x:0,z:0,r,c}]]))
  const a={x:0,z:0,id:1,k:3,w:13.6,lanes:5,flags:128,name:road,p}
  const b={region,cx:300,cz:300,size:120}
  const to=laneSeam(b,a,4,3.36)
  const original=trace(a,-3.36),next=trace(a,-3.36,to)
  if(next.length===original.length){
    assert.deepEqual(next,original)
    return false
  }
  assert.deepEqual(next.slice(0,-3),original.slice(0,-1))
  assert(distance(next.at(-1),trace({x:0,z:0,p:q},-Math.min(3.36,w*.0025))[0])<1e-8)
  assert(length(next.slice(0,-2))>40&&length(next)<43)
  return true
}
for(let i=0;i<200;i++){
  const active=example(i)
  if(i<14||i>=60)assert(!active)
  if(i>=22&&i<56)assert(active)
}
for(const reject of [{name:'Other Road'},{w:1350},{w:1190},{count:3},{flags:129},{flags:130},
  {flags:192},{flip:true},{branch:true},{kerb:true}])assert(!example(32,reject))

assert(example(32,{w:1360,bend:-30}))
assert(!example(32,{w:1360,bend:30})) // inside already overlaps
assert(!example(58,{w:1360,bend:-30})) // would cut through the dash end

const {world,sheet,keys,get}=district()
const totals={roads:0,joins:0,joined:0,probes:0}
let clearance=Infinity,largest=0
const dominion=new Set(),names=new Set()
for(const key of process.argv.includes('--all')?keys:['-1_4','-1_1','0_-1']){
  const s=get(key)
  if(!s.r.some(r=>r[3]>=4))continue
  const b=sheet(key),{items}=roadLayers(b)
  for(const a of items){
    if(a.x!==s.x||a.z!==s.z||a.k>5||a.lanes<4||a.flags&6||world.motorways.ids.has(a.id))continue
    totals.roads++
    const {count,pitch}=lanesAcross(a.w,a.lanes,a.flags,a.name)
    const seam=laneSeam(b,a,count,pitch)
    if(!seam)continue
    totals.joins++
    const {ax:x,az:z}=seam.after
    const ways=items.filter(j=>j.x+j.p[0]*.05===x&&j.z+j.p[1]*.05===z&&j.k===a.k)
    assert.equal(ways.length,1)
    const next=ways[0]
    assert.equal(next.name,a.name)
    for(let side=1-count/2;side<count/2;side++){
      if(!side)continue
      const original=trace(a,side*pitch),fitted=trace(a,side*pitch,seam)
      if(original.length===fitted.length){
        assert.deepEqual(fitted,original)
        continue
      }
      totals.joined++
      names.add(a.name)
      const follow=trace(next,side*lanesAcross(next.w,next.lanes,next.flags,next.name).pitch)
      const delta=distance(original.at(-1),follow[0])
      assert(delta>.104&&delta<.261)
      largest=Math.max(largest,delta)
      assert(distance(fitted.at(-1),follow[0])<1e-7)
      // Every previous vertex and dash stays on the original chord.
      assert.deepEqual(fitted.slice(0,-3),original.slice(0,-1))
      assert(Math.abs(distance(fitted.at(-2),follow[1])-distance(...follow.slice(0,2))-.11)<1e-7)
      const start=length(fitted.slice(0,-2)),d=length(original)
      const dash=10*Math.floor(d/10)
      assert(d<dash+3&&start>dash&&length(fitted)<dash+3)
      assert(Math.abs(start+distance(fitted.at(-3),original.at(-1))-d)<1e-7)
      const sx=Math.floor(x/120)*120,sz=Math.floor(z/120)*120
      for(const [size,level] of [[48,1],[120,0],[120,1],[120,2]]){
        const lot=new District(world,size===48?x-24:sx,size===48?z-24:sz,size,level,1)
        const item=roadLayers(lot).items.find(r=>r.p===a.p)
        assert.deepEqual(trace(item,side*pitch,laneSeam(lot,item,count,pitch)),fitted)
      }
      const lot=new District(world,sx,sz,120,1,1)
      const {places}=markings(lot)
      for(const i of [2,1])for(let k=0;k<=24;k++){
        const [ax,az]=fitted.at(-1-i),[bx,bz]=fitted.at(-i)
        const x=ax+(bx-ax)*k/24,z=az+(bz-az)*k/24
        const gap=-sealDistance(world,x,z,4)
        clearance=Math.min(clearance,gap)
        assert(gap>.3&&!world.blocked(x,z,.12))
        assert(!world.roadAt(x,z,.1,r=>r.k===11&&!(r.flags&6)))
        for(const c of places){
          const along=Math.abs((x-c.x)*c.tx+(z-c.z)*c.tz)-c.width/2-(c.kind==='zebra'?1.83:.063)
          const across=Math.abs((x-c.x)*c.tz-(z-c.z)*c.tx)-c.half
          assert(Math.max(along,across)>.12)
        }
        totals.probes++
      }
      if(a.id===150285889){
        assert.equal(next.id,163692275)
        assert(Math.abs(delta-.16890452)<1e-7)
        dominion.add(side)
      }
    }
  }
}
assert.equal(dominion.size,2)
assert(names.has("New North Road")&&names.has("Mayoral Drive"))
console.log('Lane seams',totals,{streets:names.size,largest,clearance})
