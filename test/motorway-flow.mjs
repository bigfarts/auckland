// Exercise the actual time-expanded journey ledger, bridge and lane
// stations. --all scans traffic in the entire region simultaneously.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {Flow,pointOnLane} from '../src/auckland/flow.js'
import {Freeways} from '../src/auckland/freeways.js'
import {bridgePoint,level,bridgeCoordinate} from '../src/auckland/crossing.js'
import {cycle,timeRange,timeAt,travel,identity,drift,period} from '../src/auckland/motorway-jobs.js'
import {intersects} from '../src/auckland/fleet.js'
const read=k=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+k+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const map=new Freeways(read('freeways'))
const flow=new Flow(map,read('journeys'))
const all=process.argv.includes('--all'),diag=process.argv.includes('--diag')
const models=[3,0,2,1,4,3,2,2,1,4,5,6,0,4,1,2,6,3]
const at=k=>flow.links.get(k)
const id=l=>l.road.id+':'+l.ix+(l.toLane?'>'+l.toLane.ix:'')
const pos=(j,s)=>pointOnLane(j,s)
const fixed=n=>+n.toFixed(4)
const slerp=(a,b,c)=>{
  const dx=b.x-a.x,dz=b.z-a.z,ux=c.x-b.x,uz=c.z-b.z
  return Math.abs(Math.atan2(dx*uz-dz*ux,dx*ux+dz*uz))*180/Math.PI
}
const physical=new Set(),jumps=[],bends=[],turnouts=at(-4).lanes[0].exit
let switches=0,links=0,maxError=0,km=0,arrivals=0
for(const j of flow.journeys){
  let d=0
  assert.equal(j.first.lane.from.in.length,0)
  assert.equal(j.last.lane.to.out.length,0)
  for(let q=j.first;q;q=q.next){
    const l=q.lane
    assert.equal(q.s0,d)
    assert.equal(q.lane.jobs[q.start%period],q)
    if(l.fromLane){switches++;physical.add(l.fromLane);physical.add(l.toLane)}
    else physical.add(l)
    d+=l.length
    if(!q.next)continue
    const a=pos(q,l.length),b=pos(q.next,0)
    const gap=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
    const angle=slerp(pos(q,l.length-2),a,pos(q.next,2))
    if(gap>.001)jumps.push([gap,id(q.lane),id(q.next.lane)])
    if(angle>15)bends.push([angle,id(q.lane),id(q.next.lane)])
    assert(Math.abs(q.shift+l.duration-q.next.shift)<1e-8)
    assert.equal(q.lane.v1,q.next.lane.v0)
    assert.equal(identity(q,28),identity(q.next,28))
    assert.equal(q.next.prev,q)
    links++
    if(q.next.lane.shelly){
      arrivals++
      assert.equal(q.lane.road.id,-4)
      assert.equal(q.lane.ix,0)
      assert(q.exit)
    }
  }
  assert.equal(d,j.length)
  assert(j.entry>=0&&j.leave<=j.length&&j.leave-j.entry>3.2)
  km+=d/1000
}
for(const l of flow.lanes)for(let i=0;i<=12;i++){
  const s=i*l.length/12
  const t=timeAt(l,s)
  assert(t>=0&&t<=l.duration+1e-6)
  maxError=Math.max(maxError,Math.abs(s-travel(l,t)))
}
const peak=list=>list.sort((a,b)=>b[0]-a[0]).slice(0,4).map(([a,b,c])=>[fixed(a),b,c])
console.log({journeys:flow.journeys.length,lanes:physical.size,links,switches,arrivals,km:fixed(km),maxError,
  gaps:peak(jumps),bends:peak(bends),tight:bends.length})
assert(maxError<.0001)
assert(arrivals>0)
if(!diag)assert(!jumps.length||jumps[0][0]<.035)
const hb=at(-4).lanes[0]
for(let d=0;d<91;d+=.25){
  const p=pos(turnouts,hb.length-d)
  const [s,x]=bridgeCoordinate(p.x,p.z)
  assert(Math.abs(d-s)<.001)
  assert(Math.abs(p.y-level(s,x))<.003)
  assert(x+1.2<16.912+Math.max(0,1-s/88)*5.622)
  if(s<37)assert(x-1.15>16.22+.042*(37-s))
}
let frames=0,vehicles=0,conflicts=0,pairs=new Map()
const cells=new Map()
const seen=new Set()
const visit=(uid,p,q,s,d2,approach,speed)=>{
  assert(!seen.has(uid),'duplicate identity '+uid)
  seen.add(uid)
  const m=pos(q,s-1.433),n=pos(q,s+1.433),l=Math.hypot(m.x-n.x,m.z-n.z)
  if(l<.17)throw Error('reversed vehicle at '+id(q.lane))
  const car={at:p,y:p.y,kind:models[uid%models.length],tx:(n.x-m.x)/l,tz:(n.z-m.z)/l,q,s,uid}
  const a=Math.floor(p.x/7),b=Math.floor(p.z/7),key=a*65536+b
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const near=cells.get(key+i*65536+j)
    if(near)for(const other of near){
      if(!intersects(car,other))continue
      const tag=[id(car.q.lane),id(other.q.lane)].sort().join(' ')
      const entry=pairs.get(tag)||{n:0,x:fixed(p.x),z:fixed(p.z),example:[frames,car.q.start,other.q.start,fixed(s),fixed(other.s)]}
      entry.n++
      pairs.set(tag,entry)
      conflicts++
    }
  }
  let current=cells.get(key)
  if(!current)cells.set(key,current=[])
  current.push(car)
  vehicles++
}
function frame(clock){
  cells.clear();seen.clear()
  flow.positions(clock,visit)
  frames++
}
function summary(){
  console.log({frames,vehicles,conflicts,unique:pairs.size,locations:[...pairs].sort((a,b)=>b[1].n-a[1].n)
    .slice(0,10).map(([k,p])=>[k,p.n,p.x,p.z,p.example.join('/')])})
}
function clean(){frames=vehicles=conflicts=0;pairs.clear()}
const [x,z]=bridgePoint(37,15)
if(all){
  flow.x=0;flow.z=0;flow.range=1e6
  flow.active=flow.lanes.filter(l=>l.load).map(l=>timeRange(l,0,l.length))
  for(let i=0;i<+process.env.SCANS||i<(!process.env.SCANS?182:0);i++)frame(i*.3421)
}else{
  for(const [a,b] of [[x,z],[388,234],[-2411,5135],[85,-3668],[811,-1241]]){
    flow.seek(a,b,384)
    for(let t=0;t<cycle*1.2;t+=.378)frame(t)
  }
}
summary()
if(!diag)assert.equal(conflicts,0)
clean()
// One physical trip, including wheel position, follows the slip from the
// first dashed line onto the ramp. The through lane keeps running.
flow.seek(x,z,250)
let matches=0
const past=new Map()
for(let i=0;i<2400;i++){
  const time=i/24
  flow.positions(time,(uid,p,q,s)=>{
    if(q.lane!==hb&&!q.lane.shelly)return
    const previous=past.get(uid)
    if(previous&&i===previous.i+1){
      if(q.lane.shelly&&previous.q.lane===hb)matches++
      const step=Math.hypot(p.x-previous.p.x,p.y-previous.p.y,p.z-previous.p.z)
      assert(step>.512&&step<1.14)
    }
    past.set(uid,{i,p,q})
  })
}
assert(matches>=arrivals,'Traffic disconnected at Shelly Beach Road')
console.log('Vehicles observed crossing ramp seam',matches)
// Stopping for a pedestrian must not stop a different lane or block
// the traveller above or below the road.
// Exercise the opening of the clip-on as well as the lane-change
// recovery below. After the crossing clears, a delayed driver can now
// meet a car from a different time slot on the adjacent through lane.
const crossings=all?[855,85,74,68,66,61,57,54,52,51,50,49,48,46,45,44,40,34,23,10]:[855,54,48]
for(const s of crossings){
  const r=14.216,[a,b]=bridgePoint(s,r)
  flow.seek(a,b,168)
  const y=level(s,r)
  let clear=Infinity,stopped=0,moving=0
  for(let i=0;i<960;i++){
    const time=i/20,wait=i<530
    flow.reserve(a,y+(wait?0:23),b)
    flow.yieldToWalker(time,.05)
    cells.clear();seen.clear()
    flow.positions(time,(uid,p,q,d,dd,edge,v)=>{
      visit(uid,p,q,d,dd,edge,v)
      if(wait&&q.lane===hb&&!q.exit){
        if(v<.1)stopped++
        if(i>60)clear=Math.min(clear,Math.sqrt(dd))
      }
      if(wait&&q.lane===at(-4).lanes[1]&&v>16)moving++
    })
    frames++
  }
  console.log('Walker at',s,{stopped,moving,clear})
  assert(stopped>0&&moving>0)
  if(!diag)assert(clear>3.14)
}
summary()
if(!diag)assert.equal(conflicts,0)
