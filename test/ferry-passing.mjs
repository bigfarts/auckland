// Replay all unique pairs sharing the water at the same time. A voyage
// shape and its interval determine the motion, so only the relative
// departure time matters. Keep the longest overlap from all service days.
import {along,travelled} from '../src/auckland/ferry-motion.js'
import {overlap} from '../src/auckland/ferry-clearance.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {FerrySchedule} from '../src/auckland/ferry-schedule.js'
import {FerryService} from '../src/auckland/ferry-service.js'

function read(name){
  const text=readFileSync(new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8')
  return JSON.parse(gunzipSync(Buffer.from(text.split('"')[3],'base64')))
}
const schedule=await new FerrySchedule(read('ferries')).ready
const vehicles=process.argv.includes('--vehicles')
const sim=await new FerryService(schedule,undefined,{vehicles}).ready
assert.ok(sim?.loaded)

const profiles=new Map(),pairs=new Map()
const step=4
function profile(leg){
  const route=sim.path(leg)
  if(!route)return
  const seconds=leg.arrival-leg.departure
  const key=[leg.route,leg.trackId,leg.fromSlot,leg.toSlot,seconds].join('/')
  if(!profiles.has(key)){
    const end=seconds*step,pose=new Float64Array((end+1)*3)
    const lip=route.f.projection??0
    let previous=-1
    for(let i=0;i<=end;i++){
      const d=travelled(route,i/step,seconds)
      assert.ok(d>previous&&d<=route.total,key)
      previous=d
      const {x,z,r}=along(route,d)
      assert.ok(Number.isFinite(x+z+r),key)
      // Include the car ferry's projecting bow ramp.
      pose[i*3]=x+Math.sin(r)*lip*.5
      pose[i*3+1]=z-Math.cos(r)*lip*.5
      pose[i*3+2]=r
    }
    assert.equal(previous,route.total)
    profiles.set(key,{key,pose,end,l:route.f.l+lip,w:route.f.w*2})
  }
  return profiles.get(key)
}

for(let day=schedule.first;day<=schedule.last;day+=86400000){
  schedule.set(day,0)
  const active=[]
  for(const leg of schedule.sailings){
    const b=profile(leg)
    if(!b)continue
    for(let j=active.length-1;j>=0;j--){
      const {leg:prior,a}=active[j]
      if(prior.end<=leg.start){active.splice(j,1);continue}
      const delta=(leg.departure-prior.departure)*step
      const key=[a.key,b.key,delta].join(' ')
      const lo=(leg.start-prior.departure)*step
      const hi=(Math.min(prior.end,leg.end)-prior.departure)*step
      const pair=pairs.get(key)
      if(pair){
        pair.lo=Math.min(pair.lo,lo)
        pair.hi=Math.max(pair.hi,hi)
      }else pairs.set(key,{a,b,delta,lo,hi})
    }
    active.push({a:b,leg})
  }
}

let samples=0
for(const {a,b,delta,lo,hi} of pairs.values()){
  const p={l:a.l,w:a.w},q={l:b.l,w:b.w}
  for(let i=lo;i<hi;i++){
    const u=Math.max(0,Math.min(i,a.end)),v=Math.max(0,Math.min(i-delta,b.end))
    if(Math.abs(a.pose[u*3]-b.pose[v*3])>55||Math.abs(a.pose[u*3+1]-b.pose[v*3+1])>55)continue
    p.x=a.pose[u*3];p.z=a.pose[u*3+1];p.r=a.pose[u*3+2]
    q.x=b.pose[v*3];q.z=b.pose[v*3+1];q.r=b.pose[v*3+2]
    const dock=Math.min(u,a.end-u,v,b.end-v)/step
    const safety=1+2*Math.min(1,Math.max(0,(dock-49)/126))
    if(overlap(p,q,safety))
      assert.fail('Ferries overlap: '+[a.key,b.key,delta/step,i/step,p.x,p.z].join(' '))
    samples++
  }
}
assert.ok(samples>0)
console.log('Ferry passing.',profiles.size,'movement profiles,',pairs.size,
  'simultaneous pairs,',samples,'nearby positions checked at',step,'Hz.')
