// A separate host chunk can put garage parapets and roof returns
// through a closed door. Replay the real sources on both sides.
import assert from 'node:assert/strict'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {pathBounds,within,nearSegment} from '../src/auckland/world-math.js'
import {homes} from '../src/auckland/homes.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {airlink,galleryLevel} from '../src/auckland/architecture-airlink-plan.js'
import {galleryJoints} from '../src/auckland/architecture-airlink-joints.js'

const {world,get,area}=district()
const hosts=[
  ['0_-7',3907178,[[-836948851,8],[-836948851,12]]],
  ['0_-7',4985243,[[-836948851,4]]],
  ['0_-7',-31651939,[[-836948851,0]]],
  ['0_0',3922249,[[-391682502,1],[-391682974,3]]]
]
const a=new Vector3(),c=new Vector3(),d=new Vector3(),hit=new Vector3()
const stats={hosts:0,added:0,before:0,after:0,rays:0,hits:0}
function count(b,links,rays){
  let inside=0,triangles=0
  for(const [material,g] of b.batches){
    const {p,n,c:col,u,i}=g
    assert(p.length===n.length&&p.length===col.length&&p.length*2===u.length*3)
    assert(p.every(Number.isFinite)&&n.every(Number.isFinite)&&col.every(Number.isFinite)&&u.every(Number.isFinite))
    assert(i.every(v=>v>=0&&v*3<p.length))
    if(material==='marker'){
      assert.deepEqual(i,[0,1,2])
      continue
    }
    triangles+=i.length/3
    for(let j=0;j<i.length;j+=3){
      a.fromArray(p,i[j]*3)
      c.fromArray(p,i[j+1]*3)
      d.fromArray(p,i[j+2]*3)
      const low=Math.min(a.y,c.y,d.y),high=Math.max(a.y,c.y,d.y)
      for(const probe of rays){
        const {ray,range}=probe
        if(probe.blocked||low>ray.origin.y||high<ray.origin.y)continue
        if(ray.intersectTriangle(a,c,d,false,hit)&&hit.distanceTo(ray.origin)<range)probe.blocked=true
      }
      const y=(a.y+c.y+d.y)/3
      for(const site of links){
        if(y<galleryLevel(site)+.01||y>site.top-.2)continue
        const x=(a.x+c.x+d.x)/3+b.ox-site.x,z=(a.z+c.z+d.z)/3+b.oz-site.z
        const path=site.row[1]
        if(!within(path,x,z,.1))continue
        let distance=Infinity
        for(let k=0,h=path.length-2;k<path.length;h=k,k+=2){
          distance=Math.min(distance,nearSegment(x,z,path[h]*.1,path[h+1]*.1,path[k]*.1,path[k+1]*.1))
        }
        if(distance>.002**2)inside++
      }
    }
  }
  return {inside,triangles,blocked:rays.filter(q=>q.blocked).length}
}
for(const [key,id,ends] of hosts){
  const s=get(key),r=s.b.find(t=>t[0]===id),m={...pathBounds(r[1],.1,s.x,s.z),s,r,id}
  area(m.x,m.z,235)
  const links=[...new Set(ends.map(([id])=>airlink(s.b.find(t=>t[0]===id))))]
  function render(enabled){
    const b=new District(world,m.x-.01,m.z-.01,.02,0,1)
    const probes=[]
    for(const [fid,k] of ends){
      const site=links.find(q=>q.row[0]===fid)
      const e=edges(corners(site.row[1],s))[k]
      for(const offset of [-.39,0,.39]){
        const X=e.cx+e.nz*offset,Z=e.cz-e.nx*offset
        let run=2.36
        for(;run>.3;run-=.1)if(within(site.row[1],X-e.nx*run-s.x,Z-e.nz*run-s.z,.1))break
        assert(run>.3)
        for(const h of [.147,.51,1.22,1.67,2.028]){
          const start=new Vector3(X-e.nx*run-b.ox,galleryLevel(site)+h,Z-e.nz*run-b.oz)
          probes.push({ray:new Ray(start,new Vector3(e.nx,0,e.nz)),range:run-.047})
        }
      }
    }
    // Geometry emitted before this host in the same batch must survive.
    const p=probes[0].ray.origin
    b.face('marker',0x324350,[p.x,p.y,p.z],[p.x+.01,p.y,p.z],[p.x,p.y,p.z+.01])
    const source=s.b
    if(!enabled)s.b=source.filter(t=>!links.some(q=>q.row[0]===t[0]))
    try{homes(b)}finally{s.b=source}
    if(enabled)stats.rays+=probes.length
    return count(b,links,probes)
  }
  const before=render(false),after=render(true)
  assert(before.inside>0)
  assert.equal(after.inside,0,'Host enters upper level '+id)
  assert.equal(after.blocked,0,'Host across door '+id)
  assert(after.triangles<before.triangles*1.1)
  const changed=structuredClone(r)
  changed[1][0]++
  assert(!galleryJoints({batches:new Map()},{...m,r:changed}))
  stats.hosts++
  stats.added+=after.triangles-before.triangles
  stats.before+=before.inside
  stats.after+=after.inside
  stats.hits+=before.blocked
}
assert(stats.hits>10)
console.log(stats)
