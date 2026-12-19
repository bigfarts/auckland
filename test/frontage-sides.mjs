// node test/frontage-sides.mjs
// Replay each surveyed partial side in its street owner's 60 m block.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {nearSegment} from '../src/auckland/world.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {accessPaths,usableRoad,vehicleAccess,vergeLanes} from '../src/auckland/streetscape-access.js'
import {lotLines} from '../src/auckland/streetscape-lot-lines.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {secondaryScreens,boundaries,boundaryRuns,frontageFixtures} from '../src/auckland/streetscape-fronts.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {trunkSize} from '../src/auckland/vegetation-species.js'
import bands from '../src/auckland/streetscape-side-bands.js'

const {world,area,get}=district()
const blocks=new Map(),active=new Set()
const counts={records:0,guides:0,blocks:0,spans:0,metres:0,probes:0}
for(const [key,data] of Object.entries(bands)){
  const bytes=Buffer.from(data,'base64'),s=get(key)
  assert.equal(bytes.length%6,4)
  const read=tile=>[...lotLines({near:()=>[tile]},s.x+600,s.z+600,615,0)].filter(p=>p.sideBands)
  const rows=read(s)
  let runs=0
  for(const p of rows){
    assert.equal(p.k,1)
    assert(!p.height&&!p.join&&p.length<=63.001)
    let end=0
    for(const {a,b,h} of p.sideBands){
      assert(a>=end&&b-a>=3.99&&b<=p.length+.01&&h>.5&&h<=2.25)
      end=b
      runs++
    }
    const x=Math.floor(p.x/60)*60,z=Math.floor(p.z/60)*60
    blocks.set(x+'_'+z,{x,z,key})
  }
  assert.equal(runs,(bytes.length-4)/6,key)
  counts.guides+=rows.length
  counts.records+=runs
  // A reordered or moved underlying guide invalidates the entire page.
  const parcels=Buffer.from(s.parcels)
  parcels[bytes.readUInt16LE(4)*10]^=1
  assert.equal(read({...s,parcels}).length,0)
}

const near=(e,x,z,margin)=>nearSegment(x,z,e.ax,e.az,e.bx,e.bz)<margin*margin
for(const {x,z,key} of blocks.values()){
  area(x+30,z+30,251)
  const b=new District(world,x,z,60,0,1)
  const all=survey(b,31),paths=accessPaths(b,15)
  const panels=[...secondaryScreens(b,all,paths)].filter(q=>q.p.sideBands)
  if(!panels.length)continue
  active.add(key)
  counts.blocks++
  const approaches=accessPaths(b,30)
  for(const r of world.segments(b.cx,b.cz,78)){
    if(r.flags&6)continue
    if(vehicleAccess(r)||[10,11,12,13,14,17].includes(r.k))approaches.push(r)
    if(r.flags&768&&usableRoad(r))approaches.push(...vergeLanes(r))
  }
  // Capture the previous opaque frontage before adding its neighbours.
  const saved=[]
  let existing
  try{
    for(const p of lotLines(world,b.cx,b.cz,70,0))if(p.sideBands){
      saved.push([p,p.sideBands])
      delete p.sideBands
    }
    existing=boundaryRuns(b,40)
  }finally{
    for(const [p,list] of saved)p.sideBands=list
  }
  const fixtures=frontageFixtures(b,33)
  const trees=[...correctedTrees(new District(world,x-35,z-35,130,0,1))]
  for(const {p,l,r} of panels){
    const others=existing.filter(t=>Math.abs(p.tx*(t.bx-t.ax)+p.tz*(t.bz-t.az))>.91*Math.hypot(t.bx-t.ax,t.bz-t.az))
    const dir=(p.bx-p.ax)*p.tx+(p.bz-p.az)*p.tz>0?1:-1
    const start=p.length*.5+Math.min(dir*l,dir*r),end=start+r-l
    assert(p.sideBands.some(({a,b,h})=>a<=start+1e-6&&b>=end-1e-6&&p.height===h))
    const gap=p.frontHint>>>8
    if(gap)assert(end<(gap&255)/8||start>(gap>>>8)/8)
    if(p.apron){
      const u=(p.apron&127)*.25,half=p.apron&128?1.74:1.48
      assert(end<u-half||start>u+half)
    }
    counts.spans++
    counts.metres+=r-l
    const n=Math.ceil((r-l)/.263)
    for(let i=0;i<=n;i++){
      const t=l+(r-l)*i/n,u=p.x+p.tx*t,v=p.z+p.tz*t
      const where=key+' '+u.toFixed(3)+','+v.toFixed(3)
      assert(!world.blocked(u,v,.141),'building '+where)
      assert(sealDistance(world,u,v,.95)>=.213,'sealed road '+where)
      assert(!world.motorways.obscures(u,v,b.ground(u,v),1.26,.226),'motorway '+where)
      assert(!approaches.some(a=>near(a,u,v,a.half+.05)),'drive or walk '+where)
      assert(!others.some(a=>near(a,u,v,.05)),'parallel barrier '+where)
      assert(!fixtures.some(f=>Math.hypot(f.x-u,f.z-v)<.269),'front fixture '+where)
      assert(!trees.some(f=>Math.hypot(f.x-u,f.z-v)<.072+Math.max(f.rx,f.rz)*trunkSize(f)),'tree '+where)
      counts.probes++
    }
  }
}
counts.metres=Math.round(counts.metres)
console.log({...counts,sheets:active.size})
assert(active.size>=45&&counts.metres>1100)

// Verify three levels in real render batches. Include an exposed slope,
// a long house frontage, an orthophoto-only case, and a corner return.
for(const [x,z,h] of [[-45.75,-3565.875,1.52],[-3110.9,2746.675,1.64],
  [296.95,2067.875,1.4],[9506.025,-212.95,2.04]]){
  area(x,z,320)
  let interval
  for(const level of [0,1,2]){
    const size=level?120:60
    const b=new District(world,Math.floor(x/size)*size,Math.floor(z/size)*size,size,level,1)
    const all=survey(b,31)
    const {p,l,r}=[...secondaryScreens(b,all,accessPaths(b,15))].find(a=>Math.hypot(x-a.p.x,z-a.p.z)<.005)
    assert(Math.abs(p.height-h)<.001)
    if(interval)assert(Math.abs(interval[0]-l)+Math.abs(interval[1]-r)<.01)
    interval=[l,r]
    if(level===2)b.batch('far')
    boundaries(b,all)
    const {parts,solids}=b.finish()
    let low=Infinity,high=-Infinity
    for(const {p:vertices} of parts){
      assert(vertices.every(Number.isFinite))
      for(let i=0;i<vertices.length;i+=3){
        const u=vertices[i]+b.ox-x,v=vertices[i+2]+b.oz-z,t=u*p.tx+v*p.tz
        if(t<l+.4||t>r-.4||Math.abs(u*p.tz-v*p.tx)>.03)continue
        const height=vertices[i+1]-groundAt(b,x+u,z+v)-.132
        low=Math.min(low,height)
        high=Math.max(high,height)
      }
    }
    assert(low<-.065&&high>=h-.14,'seated on grade at '+x+','+z+' L'+level)
    if(level<2){
      const u=x+p.tx*(l+r)*.5,v=z+p.tz*(l+r)*.5
      assert(solids.some(([a,c,w,d,yaw])=>{
        const dx=u-a,dz=v-c
        return Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw))<w+.01&&
          Math.abs(dx*Math.sin(yaw)+dz*Math.cos(yaw))<d+.01
      }))
    }
  }
}
