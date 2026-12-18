// Node test/public-terraces.mjs. Test actual street meshes against the
// table, seat and shade clearances of each measured dining terrace.
import assert from 'node:assert/strict'
import {Box3,Triangle} from '../vendor/three/three.module.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {insideArcade} from '../src/auckland/architecture-walk.js'
import {publicBlocked} from '../src/auckland/architecture-public-walk.js'
import {sharedFurniture,sharedPlacements} from '../src/auckland/architecture-public-furniture.js'
import {vulcanRows} from '../src/auckland/architecture-public-vulcan-plan.js'
import {sharedStreet} from '../src/auckland/architecture-public-shared.js'
import {homes} from '../src/auckland/homes.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {streetParking} from '../src/auckland/parking.js'

const {area,world}=district()
area(1410,-939,722)
const site=(x,z,level=0)=>new District(world,x,z,120,level,1)
const cells=new Map(),probes=[]
const blocked=(x,z,r)=>publicBlocked(x,z,r)||
  world.blocked(x,z,r,m=>!insideArcade(m,x,z,r,world))
function bounds(w,d,low,high){
  const box=new Box3()
  box.min.set(-w,low,-d)
  box.max.set(w,high,d)
  return box
}
function furniture(x,z){
  const u=120*Math.floor(x/120),v=120*Math.floor(z/120),key=u+','+v
  if(!cells.has(key)){
    const b=site(u,v),mid=site(u,v,1)
    sharedFurniture(b)
    sharedFurniture(mid)
    for(const group of b.batches.values())for(const a of Object.values(group)){
      assert(a.every(Number.isFinite),'invalid coordinates at '+key)
    }
    assert.deepEqual(mid.obstacles,b.obstacles,'level-dependent access at '+key)
    cells.set(key,b)
  }
  return cells.get(key)
}
for(const p of sharedPlacements){
  const {x,z,name,type,u,tint}=p
  const b=furniture(x,z),at=name+' '+u
  const entry=b.obstacles.find(q=>Math.hypot(q[0]-x,q[1]-z)<.01)
  assert(entry,'no matching footprint for '+at)
  const [,,w,d,yaw]=entry,A=Math.cos(yaw),B=Math.sin(yaw)
  const base=groundAt(b,x,z)+.132
  let low=Infinity,high=-Infinity
  for(const i of [-w,0,w])for(const j of [-d,0,d]){
    const a=x+i*A+j*B,c=z-i*B+j*A
    assert(sharedStreet(a,c)&&!blocked(a,c,.123),'building contact at '+at)
    const h=groundAt(b,a,c)
    low=Math.min(low,h)
    high=Math.max(high,h)
  }
  assert(high-low<.198,'excessive cross fall at '+at)
  const height=type==='pot'?.664:type==='bench'||type==='block'?.481:type==='cafe'?.892:1.118
  const body=bounds(w+.023,d+.025,.111,height)
  const span=type==='picnic'?1.133:.997
  const hat=tint?bounds(span,span,2.074,name==='Fort'&&type==='picnic'?2.433:2.663):null
  for(const q of probes){
    if(q.name===name&&Math.abs(q.u-u)<w+q.w+.167&&Math.abs(q.v-p.v)<d+q.d+.156)
      assert.fail(at+' too close to '+q.at)
  }
  probes.push({...p,w,d,A,B,at,base,body,hat})
}
assert(probes.length>=90)
const tri=new Triangle()
let examined=0
function check(b,source,tail){
  const nearby=probes.filter(q=>Math.abs(q.x-b.cx)<136&&Math.abs(q.z-b.cz)<136)
  for(const [key,{p,i}] of b.batches){
    // The street furniture is emitted last. Omit that identical tail
    // from this pass. The checks above compare separate placements.
    const end=i.length-(tail?.batches.get(key)?.i.length||0)
    for(let j=0;j<end;j+=3){
      const a=i[j]*3,c=i[j+1]*3,d=i[j+2]*3
      const lo=Math.min(p[a+1],p[c+1],p[d+1]),hi=Math.max(p[a+1],p[c+1],p[d+1])
      const l=Math.min(p[a],p[c],p[d])+b.ox-3.49,r=Math.max(p[a],p[c],p[d])+b.ox+3.49
      const f=Math.min(p[a+2],p[c+2],p[d+2])+b.oz-3.49,t=Math.max(p[a+2],p[c+2],p[d+2])+b.oz+3.49
      for(const q of nearby){
        if(q.x<l||q.x>r||q.z<f||q.z>t||q.base+.09>hi||q.base+2.67<lo)continue
        const point=(u,v)=>{
          const dx=p[v]+b.ox-q.x,dz=p[v+2]+b.oz-q.z
          u.set(q.A*dx-q.B*dz,p[v+1]-q.base,q.B*dx+q.A*dz)
        }
        point(tri.a,a);point(tri.b,c);point(tri.c,d)
        examined++
        assert(!q.body.intersectsTriangle(tri)&&!q.hat?.intersectsTriangle(tri),
          q.at+' intersects '+source+' '+key)
      }
    }
  }
  b.batches.clear()
}
for(const q of cells.values()){
  const b=site(q.ox,q.oz)
  homes(b)
  check(b,'frontage',q)
  streetscape(b)
  check(b,'streetscape')
  streetParking(b)
  check(b,'parking')
}
// Test the new lower wing, including both sides of each collision plane.
for(const {ring:[[x,z],[u,v]],name} of vulcanRows){
  const span=Math.hypot(x-u,z-v)
  for(let i=1;i<=17;i++){
    const a=x+(u-x)*i/18,b=z+(v-z)*i/18
    const nx=(z-v)/span,nz=(u-x)/span
    assert(blocked(a-nx*.27,b-nz*.27,.211),name+' has a hole in the frontage')
    assert(!blocked(a+nx*.46,b+nz*.46,.211),name+' has a hidden barrier')
  }
}
console.log(probes.length,'placements,',cells.size,'city tiles,',examined,
  'triangle tests,',vulcanRows.length,'heritage fronts')
