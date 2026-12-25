// node test/open-bays.mjs [measurements.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {district} from './district.mjs'
import {height,skyline,prior as priorHeight,raw} from './terrace-rays.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {parkingBay,underBay} from '../src/auckland/architecture-open-bays.js'
import {openBays,baySpans} from '../src/auckland/architecture-open-bays-data.js'
import {laneStamp} from '../src/auckland/architecture-plan-stamp.js'
import {paintPublic} from '../src/auckland/architecture-public-paving.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {pathBounds,within} from '../src/auckland/world.js'
import {treesIn} from '../src/auckland/forest.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla} from '../src/auckland/archive.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {lightGrid} from '../src/auckland/light-grid.js'

const {area,world,get}=district()
const observations=JSON.parse(readFileSync(new URL('../scripts/auckland/open-bays.json',import.meta.url)))
const avg=(a,d,t)=>a.map((v,i)=>v+(d[i]-v)*t)
const point=(r,u,v)=>avg(avg(r[0],r[1],u),avg(r[3],r[2],u),v)
const stats={points:0,roof:0,error:0,head:Infinity,rise:0}
const fit=process.argv[2]&&JSON.parse(readFileSync(process.argv[2]))
if(fit)assert.deepEqual(fit.map(row=>row.slice(0,3)),openBays.map(([id,,,,,plane,tint])=>[id,plane,tint]))
let before=0,after=0,count=0

// Test actual clearances. An open collision volume on its own still
// permits a bogus wall, a deep inferred pitch or a dropped ceiling.
const ray=new Ray(new Vector3(),new Vector3(0,1,0))
const p0=new Vector3(),p1=new Vector3(),p2=new Vector3(),hit=new Vector3()
function clearance(parts,x,y,z,dx=0,dy=1,dz=0){
  ray.origin.set(x,y,z)
  ray.direction.set(dx,dy,dz).normalize()
  let head=Infinity
  for(const {p,i} of parts)for(let k=0;k<i.length;k+=3){
    if(ray.intersectTriangle(p0.fromArray(p,i[k]*3),p1.fromArray(p,i[k+1]*3),
      p2.fromArray(p,i[k+2]*3),false,hit))head=Math.min(head,hit.distanceTo(ray.origin))
  }
  return head
}

assert.equal(openBays.length,observations.length)
for(const [id,key,,lane,digest,entry,cut] of observations){
  const [i,j]=key.split('_').map(Number)
  const s=get(key),r=s.b.find(row=>row[0]===id)
  const {x,z}=pathBounds(r[1],.1,s.x,s.z)
  area(x,z,127)
  const m=[...world.houses(x,z,1)].find(q=>q.id===id)
  assert.deepEqual(openBays.find(t=>t[0]===id)[4],cut)
  assert.equal(laneStamp(s.r.find(q=>q[0]===lane)),digest)
  const {ring,top,wall}=parkingBay(m),centre=point(ring,.5,.5)
  const ordered=ring.slice(entry).concat(ring.slice(0,entry))
  const front=avg(ordered[0],ordered[1],.5),rear=avg(ordered[3],ordered[2],.5)
  assert(world.roadAt(...front,2,a=>a.id===lane,true).d<1.12)
  assert(world.blocked(...centre)&&underBay(m,...centre))
  assert(!parkingBay({...m,s:{x:s.x+1200,z:s.z}}))
  for(const slot of [1,3,4,12,13]){
    const before=structuredClone(r)
    if(slot===3||slot===4)before[slot]++
    else (before[slot]??=[]).push(1)
    assert(!parkingBay({...m,r:before}))
  }

  // Both the worker and the packed AKV2 page must have an open roof.
  const owner=[Math.floor(x/60),Math.floor(z/60)]
  const page=baySpans[key].slice(2).find(a=>a[3][0]===id)
  const packed=skyline(outlook(raw('outlook',key)).city,s,owner)
  const fresh=skyline(blocks([[i,j,[structuredClone(page[3])]]]),s,owner)
  if(process.argv[3]){
    const original=await priorHeight(key,id,world,process.argv[3])
    const cells=fit.find(row=>row[0]===id)[3]
    let a=0,b=0
    for(const [u,v,h] of cells){
      const x=s.x+u+.5,z=s.z+v+.5,y=r[2]*.1+h*.001
      a+=Math.abs(original(x,z)-y)
      b+=Math.abs(top(x,z)-y)
    }
    assert(Number.isFinite(a)&&b<a)
    count+=cells.length
    before+=a
    after+=b
  }
  const n=32,h=32,N=n*n,cells=new Uint32Array(n*n*h)
  lightGrid(world,cells,{n,h,below:8,spacing:.25,ratio:1,quality:1},false,
    {x:centre[0],z:centre[1],y:world.terrain(...centre)})
  const mid=(n+1)*(n>>1)
  for(let k=11;k<15;k++)assert(!cells[N*k+mid])
  assert(Array.from({length:9},(_,k)=>cells[N*(k+15)+mid]).some(Boolean))
  for(const level of [0,1,2]){
    const b=new District(world,x-.01,z-.01,.02,level,1)
    homes(b)
    const {parts}=b.finish(),mesh=parts.filter(p=>p.id==='archIron')
    if(level<2)assert(b.obstacles.length>=4)
    const u=front[0]-centre[0],v=front[1]-centre[1],floor=groundAt(b,...centre)
    for(const h of [.56,1.45]){
      const d=clearance(parts,centre[0]-b.ox,floor+h,centre[1]-b.oz,u,0,v)
      assert(d>Math.hypot(u,v)+.24,'solid opening '+id)
    }
    if(wall){
      const join=avg(ring[0],ring[3],.5)
      const u=join[0]-centre[0],v=join[1]-centre[1]
      const d=clearance(parts,centre[0]-b.ox,floor+1.11,centre[1]-b.oz,u,0,v)
      assert(Math.abs(d-Math.hypot(u,v))<.15,'missing return '+id)
    }
    for(const part of parts)for(const values of [part.p,part.c,part.n,part.u])
      assert(values.every(Number.isFinite))
    for(let k=1;k<8;k++)for(let t=1;t<8;t++){
      const [a,d]=point(ring,k/8,t/8),goal=top(a,d),floor=groundAt(b,a,d)+.134
      const head=clearance(parts,a-b.ox,floor,d-b.oz)
      assert(head>1.78&&head<3.7,'headroom '+[id,level,k,t,head])
      stats.head=Math.min(stats.head,head)
      const error=Math.abs(height(packed,a,d)-goal)
      assert(error<.032&&Math.abs(height(fresh,a,d)-goal)<.006)
      assert(Math.abs(height(mesh,a-b.ox,d-b.oz)-goal)<.006)
      stats.error=Math.max(stats.error,error)
      stats.roof++
    }
  }
  const yard=new District(world,x-22,z-22,44,0,1)
  const polygons=[]
  let path
  const g={beginPath(){path=[]},moveTo(x,z){path=[x,z]},lineTo(x,z){path.push(x,z)},
    closePath(){},fill(){if(this.fillStyle==='#04c400')polygons.push(path)}}
  paintPublic(g,yard)
  assert(polygons.some(p=>within(p,...centre)))
  if(wall){
    const f=frontage(yard,m)
    for(const step of [f.door,f.garage].filter(Boolean))
      assert(!underBay(m,step.x,step.z,.22),'changed entrance '+id)
    assert(f.door&&f.front)
    assert(!underBay(m,...avg(ring[0],ring[3],.5)))
    assert(!underBay(m,...point(ring,-.23,.5)))
    assert(!polygons.some(p=>within(p,...point(ring,-.23,.5))))
  }
  // Walk from an actual driveway across the former closed wall, on
  // both sides of the centreline, with surrounding fences and trees.
  homes(yard)
  streetscape(yard)
  treesIn(yard)
  const data=yard.finish(),camera={position:{}}
  const solids=data.solids.map(([x,z,w,d,a])=>({x,z,w,d,c:Math.cos(a),s:Math.sin(a)}))
  const app=Object.assign(Object.create(Stream.prototype),{
    world,view:{camera},marina:{},traffic:{used:false},trains:{},groups:new Map(),
    gardenSteps:new GardenSteps(),obstacles:{get:()=>solids}
  })
  app.gardenSteps.rebuild([data])
  const dist=Math.hypot(front[0]-rear[0],front[1]-rear[1])
  const start=avg(front,rear,-2.42/dist),end=avg(rear,front,.75/dist)
  for(const offset of [-.86,0,.86])for(const back of [false,true]){
    let prior
    for(let k=0;k<=120;k++){
      let [a,d]=avg(start,end,back?1-k/120:k/120)
      a+=offset*(front[1]-rear[1])/dist
      d-=offset*(front[0]-rear[0])/dist
      const [px,pz]=toVilla(a,d),y=app.floor(px,pz,prior)
      if(prior!=null){
        assert(!app.blocked(px,pz,prior),'blocked drive '+[id,k,offset])
        stats.rise=Math.max(stats.rise,Math.abs(prior-y))
      }
      camera.position.x=px
      camera.position.z=pz
      prior=y
      stats.points++
    }
  }
}
assert(stats.rise<.18)
console.log('Open parking',stats)
if(count)console.log('Mean absolute height error on fit cells',{count,before:before/count,after:after/count})
