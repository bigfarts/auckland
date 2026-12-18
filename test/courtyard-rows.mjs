// node test/courtyard-rows.mjs [--all]
// Check public walkability and supporting geometry separately from the
// attached-paths suite, which verifies each landing and path connection.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {hash,nearSegment} from '../src/auckland/world.js'
import {attachedCandidate,attachedSides} from '../src/auckland/architecture-attached.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {patioPlan} from '../src/auckland/streetscape-row-gardens.js'
import {courtyards,courtyardWalls} from '../src/auckland/streetscape-row-screens.js'
import {registeredPalms} from '../src/auckland/vegetation-palms.js'
import survey from '../src/auckland/streetscape-terrace-lines.js'

const {world,get,area,keys}=district()
const all=process.argv.includes('--all')
const seen=new Set(),owners=new Set()
const count={survey:0,rows:0,units:0,screens:0,returns:0,passages:0,triangles:[0,0,0]}
function gap(x,z,p){
  return Math.sqrt(nearSegment(x,z,p.ax,p.az,p.bx,p.bz))
}
function distance(a,b){
  const x=a.bx-a.ax,z=a.bz-a.az,u=b.bx-b.ax,v=b.bz-b.az
  const dx=b.ax-a.ax,dz=b.az-a.az,d=x*v-z*u
  if(Math.abs(d)>.001){
    const t=(dx*v-dz*u)/d,s=(dx*z-dz*x)/d
    if(t>0&&t<1&&s>0&&s<1)return 0
  }
  return Math.min(gap(a.ax,a.az,b),gap(a.bx,a.bz,b),gap(b.ax,b.az,a),gap(b.bx,b.bz,a))
}
function check(m){
  if(seen.has(m.id))return
  seen.add(m.id)
  const walls=attachedSides(world,m)
  if(!walls)return
  const measured=walls.filter(q=>survey.has(hash(q.e.cx,q.e.cz,m.id)))
  if(!measured.length)return
  count.survey+=measured.length
  const patios=patioPlan(world,m)
  if(!patios.length)return
  count.rows++
  const worldBlock=level=>new District(world,m.x-94,m.z-94,188,level,1)
  const b=worldBlock(0),trunks=Array.from(registeredPalms(b,98))
  const fences=Array.from(courtyardWalls(b))
  const belonging=fences.filter(e=>e.seed===hash(m.x,m.z,m.id))
  const paths=accessPaths(b,2)
  const start=e=>[m.id,e.x.toFixed(2),e.z.toFixed(2)].join(' ')
  for(let i=0;i<patios.length;i++){
    const length=belonging.filter(e=>e.mode!==2&&e.unit===i).length
    // A real drive across the frontage can suppress both panels.
    assert(length===0||length===2)
  }
  for(const e of belonging){
    assert(e.length>.312&&e.height>1&&e.height<1.7)
    if(e.mode===2)count.returns++
    else count.screens++
    for(const t of trunks)assert(gap(t.x,t.z,e)>.537,start(e)+' crowding a registered palm')
    for(const r of world.segments(e.x,e.z,14)){
      if(r.flags&6||r.k>14&&r.k!==21)continue
      assert(distance(e,r)>r.half+.104,start(e)+' on route '+r.id)
    }
    for(const path of paths)if(!path.patio)assert(distance(e,path)>path.half+.104,start(e)+' on another access route')
  }
  for(const p of patios){
    count.units++
    assert(measured.includes(p.q))
    const q=p.q,{cx,cz,nx,nz}=q.e
    const [left,right]=[p.gate-p.opening*.5,p.gate+p.opening*.5]
    assert(left>p.lo&&right<p.hi&&p.opening>=1.03)
    const datum=survey.get(hash(cx,cz,m.id))
    assert(p.leftDepth<(datum>>8)*.025-.164)
    assert(p.rightDepth<(datum&255)*.025-.164)
    const entry=paths.find(a=>a.gate&&a.patio===p)
    assert(entry)
    const v=p.depth
    const x=cx+p.gate*nz+v*nx,z=cz-p.gate*nx+v*nz
    for(const f of fences){
      if(Math.abs(f.x-x)+Math.abs(f.z-z)>f.length+3)continue
      const d=gap(x,z,f)
      assert(d>=p.opening*.5-.022,start(f)+' crossing the doorway')
      assert(distance(entry,f)>.437,start(f)+' crossing an access route')
    }
    count.passages++
  }
  // Verify the exclusive owner at load distances used by the viewer.
  // A stepped row can split across multiple 60 m blocks in both axes.
  for(let level=0;level<=2;level++)for(const panel of belonging){
    const x=60*Math.floor(panel.x/60),z=60*Math.floor(panel.z/60)
    const key=[level,x,z].join('_')
    if(owners.has(key))continue
    owners.add(key)
    const test=new District(world,x,z,60,level,1)
    const edges=Array.from(courtyardWalls(test))
    assert(edges.includes(panel))
    assert.equal(new Set(edges).size,edges.length)
    for(const e of edges)assert(test.covers(e.x,e.z))
    courtyards(test)
    assert.equal(test.obstacles.length,level?0:edges.length)
    for(const batch of test.batches.values()){
      count.triangles[level]+=batch.i.length/3
      for(const k of ['p','n','u','c'])assert(batch[k].every(Number.isFinite))
      for(let j=0;j<batch.n.length;j+=3)
        assert(Math.hypot(batch.n[j],batch.n[j+1],batch.n[j+2])>.93)
    }
  }
}
area(2380,-760,534)
for(const m of world.houses(2380,-760,94))check(m)
if(all)for(const key of keys){
  const s=get(key)
  if(!s.b.some(attachedCandidate))continue
  area(s.x+600,s.z+600,826)
  for(const m of world.houses(s.x+600,s.z+600,600))if(attachedCandidate(m.r))check(m)
}
assert(count.survey>=29&&count.units>=24&&count.returns>=12)
const [near,mid,far]=count.triangles
assert(near>mid&&mid>far&&far>200)
console.log(count)
