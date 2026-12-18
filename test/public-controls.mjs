// Run node test/public-controls.mjs. Exercise the same measured
// traffic controller in the simulation graph, signs and physical mesh.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {roadLayers} from '../src/auckland/paving.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {createKerbs} from '../src/auckland/streetscape-curbs.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {streetsNear,aspect,roadLevel,routePart,along} from '../src/auckland/junctions.js'
import {stopDistance,survey,junctions} from '../src/auckland/streetscape-survey.js'
import {zebras,markings} from '../src/auckland/streetscape-markings.js'
import {raisedTables,tableLift} from '../src/auckland/streetscape-tables.js'
import {signalColumns,trafficLights} from '../src/auckland/traffic-lights.js'
import {signposts} from '../src/auckland/streetscape-signs.js'
import {balmoralFrame as centre,measuredApproach} from '../src/auckland/streetscape-control-survey.js'

const {world,area}=district()
area(centre.x,centre.z,354)
const b=new District(world,-360,3300,120,0,1)
const stream=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},gardenSteps:{at:()=>-Infinity},obstacles:new Map()})
const centreDistance=p=>Math.hypot(p.x-centre.x,p.z-centre.z)
const {nodes,links}=streetsNear(world,centre.x,centre.z,180)
const gates=[...nodes.values()].filter(p=>p.gate&&centreDistance(p)<73)
assert.equal(gates.length,2)
assert(gates.every(p=>p.signal&&p.control===gates[0].control),'one signal controller')
const masts=[...signalColumns(b)].filter(p=>centreDistance(p)<38)
assert.equal(masts.length,10)
assert.equal(masts.filter(p=>p.arm).length,4)
assert.equal(masts.filter(p=>p.side<0).length,2)
for(const p of masts){
  const {e,j,angle,phase}=p
  assert(sealDistance(world,p.x,p.z)>.453,'post on carriageway')
  assert(-Math.sin(angle)*e.tx-Math.cos(angle)*e.tz>.99999,'faces oncoming traffic')
  assert(measuredApproach(j,e),'surveyed approach')
  assert(Math.abs(e.limit-stopDistance(e,j)-2.973)<1e-5,'driver and paint stop lines')
  for(const s of masts)for(let t=0;t<48;t+=.25){
    const parallel=Math.abs(e.tx*s.e.tx+e.tz*s.e.tz)>.9
    const a=aspect(t+phase,0),other=aspect(t+s.phase,0)
    if(parallel)assert.equal(a,other)
    else assert(a===0||other===0,'conflicting green or amber')
  }
}
trafficLights(b)
const {c}=b.batches.get('diode')
assert.equal(c.filter((n,i)=>i%3===2&&n===1).length,4*3*10)
const all=survey(b,31)
all.nodes=junctions(b)
signposts(b,all)
assert.equal(all.signs.filter(s=>s.disc&&centreDistance(s)<36).length,8)
const {places,cuts}=markings(b)
const crossings=zebras(b,all.points,all.posts).filter(q=>centreDistance(q)<36)
assert.equal(crossings.length,4)
assert.equal(cuts.filter(c=>c.level).length,8)
assert.equal(places.filter(p=>centreDistance(p)<30&&p.kind==='signal').length,6)

const surface=new District(world,b.ox,b.oz,b.size,0,1)
const height=(x,z)=>groundAt(b,x,z)
raisedTables(surface,height)
const {items,kerbs}=roadLayers(surface)
createKerbs(surface,kerbs,new Uint8Array(512*512*4),512,items,accessPaths(b,4),cuts,height)
const patches=[]
for(const name of ['kerb','stripe','tactile']){
  const {p,i}=surface.batches.get(name)
  for(let j=0;j<i.length;j+=3){
    const a=i[j]*3,l=i[j+1]*3,r=i[j+2]*3
    const x=p[a]+b.ox,z=p[a+2]+b.oz
    if(!crossings.some(q=>Math.hypot(x-q.x,z-q.z)<7))continue
    const u=p[l]-p[a],v=p[l+2]-p[a+2],s=p[r]-p[a],t=p[r+2]-p[a+2]
    const det=u*t-s*v
    if(Math.abs(det)<1e-9)continue
    patches.push({x,z,u,v,s,t,det,y:p[a+1],h:p[l+1]-p[a+1],k:p[r+1]-p[a+1],name})
  }
}
function top(x,z,kind){
  let high=-Infinity
  for(const a of patches){
    const u=x-a.x,v=z-a.z
    if(Math.abs(u)>3||Math.abs(v)>3||kind&&kind!==a.name)continue
    const l=(u*a.t-v*a.s)/a.det,r=(a.u*v-a.v*u)/a.det
    if(Math.min(l,r,1-l-r)>=-.00001)high=Math.max(high,a.y+l*a.h+r*a.k)
  }
  return high
}
let vehicle=0,steps=0,worst=0,peak=0
for(const q of crossings){
  assert(q.swedish&&q.nearby.length===2)
  let run=0
  for(const e of links.values()){
    if(e.id!==q.id)continue
    for(const tip of e.tips){
      const arc=routePart(world,e,tip.next)
      for(let d=0;d<arc.length;d+=.079){
        const {x,y,z}=along(arc,d)
        if(Math.hypot(x-q.x,z-q.z)>6.4)continue
        const lift=tableLift(world,x,z)
        const error=Math.abs(y-roadLevel(world,x,z,e))
        worst=Math.max(worst,error)
        assert(sealDistance(world,x,z)<-1.077,'turn clipped an island')
        if(lift>.015){
          assert(Math.abs(top(x,z)-height(x,z)-lift)<.02,'ramp grade')
          run++
        }
        vehicle++
      }
    }
  }
  assert(run>68)
  for(const side of [-1,1]){
    const x=q.x+q.tz*2.45*side,z=q.z-q.tx*2.45*side
    const rise=top(x,z,'tactile')-height(x,z)
    assert(rise>.139&&rise<.163,'tactile landing '+q.id+' '+side+' '+rise)
  }
  for(const t of [-.871,0,.871])for(const dir of [-1,1]){
    let prev=null
    for(let i=-40;i<=40;i++){
      // The short SE island reaches the next traffic lane at 3.52 m
      // near its tip. Cross from tactile apron to tactile apron.
      const d=i*.0814*dir
      const x=q.x+t*q.tx+d*q.tz,z=q.z+t*q.tz-d*q.tx
      const p=toVilla(x,z).slice(0,2),h=stream.floor(...p,prev)
      assert(!stream.blocked(...p,prev),'crossing obstruction')
      if(prev!=null)peak=Math.max(peak,Math.abs(h-prev))
      assert(Math.abs(h+home.alt-height(x,z)-.132)<.037,'table support')
      if(Math.abs(d)<1.68)assert(Math.abs(top(x,z)-height(x,z)-.132)<.015,'visible deck')
      for(const [a,c,w,r] of b.obstacles)
        assert(Math.hypot(a-x,c-z)>Math.max(w,r)+.2,'post crossing walkway')
      steps++
      prev=h
    }
  }
}
assert(worst<.013&&peak<.051)
console.log(masts.length+' masts, '+steps+' two-way walking probes, '+vehicle+
  ' vehicle samples, largest road error '+worst.toFixed(3)+' m, step '+peak.toFixed(3)+' m.')
