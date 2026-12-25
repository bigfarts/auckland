// node test/tower-setbacks.mjs [--all]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {blocks} from '../src/auckland/outlook-build.js'
import {surveyBuildings} from '../src/auckland/architecture-registration.js'
import {plateEnvelope} from '../src/auckland/architecture-plate-plan.js'
import {supportedEnvelope} from '../src/auckland/architecture-support.js'
import {profile} from '../src/auckland/architecture-elevation.js'
import {upperFloors,podiumHeight,towerSoffit} from '../src/auckland/architecture-towerlines.js'
import {pathBounds,nearSegment,within} from '../src/auckland/world.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'

const box=[0,0,0,200,300,200,300,0]
function trial(first,second,height=43){
  return upperFloors({x:1188,z:-1340},{height},3,[[160,first],[430,second]])[1]
}
assert.equal(trial(box,box).start,16)
assert.equal(trial(box,[300,0,0,0,0,200,300,200]).start,16)
assert.equal(trial(box,box,21).start,3)
assert.equal(trial(box,[300,0,300,200,510,200,510,0]).start,3)
// A chord across an open court fails even though all four corners lie
// on the lower walls and its long return coincides with the back.
assert.equal(trial([0,0,0,200,90,200,90,40,190,40,190,200,300,200,300,0],box).start,3)
assert.equal(trial(box,[0,0,0,200,300,200,300,0,160,-50]).start,3)

function overlap(a,b){
  const {x,z,nx,nz,w}=a
  if(Math.abs(nx*(b.x-x)+nz*(b.z-z))>1e-6||nx*b.nx+nz*b.nz<.999999999)return 0
  const projection=(b.x-x)*nz-(b.z-z)*nx
  return Math.max(0,Math.min(w,projection+b.w)-Math.max(0,projection))
}
function area(path){
  let s=0
  for(let i=0,j=path.length-2;i<path.length;j=i,i+=2)s+=path[i]*path[j+1]-path[j]*path[i+1]
  return Math.abs(s)*.5
}
function coincident(layers){
  let total=0
  for(const a of layers)for(const b of layers){
    if(a.h<=b.h||a.start>=b.h)continue
    const height=b.h-Math.max(a.start,b.start)
    for(const e of a.walls)for(const f of b.walls)total+=overlap(e,f)*height
  }
  return total
}
function check(layer,lower,y){
  const support=lower.filter(a=>a.h===layer.start).map(a=>{
    let common=0
    for(const e of a.walls)for(const f of layer.walls)common+=overlap(e,f)
    return {a,common}
  }).sort((a,b)=>b.common-a.common)[0]
  assert(support?.common>=2.6)
  const {a}=support
  for(const e of layer.walls){
    for(let k=0,n=Math.ceil(e.w/.087);k<=n;k++){
      const x=e.x+(e.u-e.x)*k/n,z=e.z+(e.v-e.z)*k/n
      assert(within(a.path,x,z)||a.walls.some(q=>nearSegment(x,z,q.x,q.z,q.u,q.v)<.81**2))
    }
  }
  const {x,z,a:l,b:t,c:r,d}=pathBounds(layer.path,1,0,0)
  let inside=0,covered=0
  for(let v=t+.167;v<d;v+=.313)for(let u=l+.143;u<r;u+=.313){
    if(!within(layer.path,u,v))continue
    inside++
    if(within(a.path,u,v))covered++
  }
  assert(inside>0&&covered/inside>.93,[x,z,covered,inside])
  let soffit=0
  towerSoffit({face(id,c,p,q,r){
    assert.equal(id,'paint')
    assert([p,q,r].every(v=>v[1]===y+layer.start-.047))
    const cross=(q[0]-p[0])*(r[2]-p[2])-(q[2]-p[2])*(r[0]-p[0])
    assert(cross>0,'underside wound towards the street')
    soffit+=cross*.5
  }},layer,y)
  assert(Math.abs(soffit-area(layer.path))<.001)
  return {inside,covered}
}

// Inspect actual downward triangles in each generated mesh.
function underside(p,i,y){
  let size=0
  for(let k=0;k<i.length;k+=3){
    const a=i[k]*3,c=i[k+1]*3,d=i[k+2]*3
    if(Math.abs(p[a+1]-y)>.0001||Math.abs(p[c+1]-y)>.0001||Math.abs(p[d+1]-y)>.0001)continue
    size+=Math.max(0,(p[c]-p[a])*(p[d+2]-p[a+2])-(p[d]-p[a])*(p[c+2]-p[a+2]))*.5
  }
  return size
}

const required=new Set([3972570,3972692,3973044,3922323,3920977,-1574041797,-965510333,-814022332])
const {area:load,world}=district(),all=process.argv.includes('--all')
const skyline=JSON.parse(gunzipSync(Buffer.from(readFileSync(
  'Auckland-data/skyline.js','utf8').split('"')[3],'base64'))).skyline
let plans=0,cuts=0,covered=0,sampled=0,walking=0,prior=0,remaining=0
for(const [i,j,list]of skyline)for(const r of surveyBuildings(i,j,list)){
  if(!(r[10]?.length>1)||Array.isArray(r[9]))continue
  const id=r[0],s={i,j,x:i*1200,z:j*1200},base=r[2]*.1
  const p=profile({id,r,s,...pathBounds(r[1],.1,s.x,s.z)})
  const record=supportedEnvelope(plateEnvelope(r)),h=podiumHeight(p,record[3]*.1)
  const stock=upperFloors(s,{...p,height:0},h,record[10])
  const tiers=upperFloors(s,p,h,record[10])
  assert.equal(tiers.length,stock.length)
  const changed=[]
  for(const [k,layer]of tiers.entries()){
    const old=stock[k]
    assert.deepEqual(layer.path,old.path)
    assert.equal(layer.h,old.h)
    if(!layer.shared){
      assert.equal(layer.start,old.start)
      continue
    }
    assert(p.height>22&&layer.start>old.start&&layer.rows>=1&&old.rows>=layer.rows)
    const q=check(layer,tiers.slice(0,k),base)
    sampled+=q.inside
    covered+=q.covered
    changed.push(layer)
  }
  if(!changed.length)continue
  const before=coincident(stock),after=coincident(tiers)
  assert(after<before)
  prior+=before
  remaining+=after
  plans++
  cuts+=changed.length
  const selected=required.delete(id)
  const {position,index}=blocks([[i,j,[r]]])
  assert(position.every(Number.isFinite))
  for(const layer of changed)assert(underside(position,index,base+layer.start-.047)>=area(layer.path)-.11,id)
  // The Elliott Hotel has its own detailed street frontage.
  if(!(all||selected)||id===3972682)continue
  const a=r[1][0]*.1+s.x,b=r[1][1]*.1+s.z
  load(a,b,210)
  const m=[...world.houses(a,b,350,true)].find(m=>m.id===id)
  assert(m)
  for(let level=0;level<=2;level++){
    const district=new District(world,m.x-.015,m.z-.015,.03,level,1)
    homes(district)
    const trim=district.batches.get('paint')
    for(const layer of changed){
      const y=base+layer.start-.047
      assert(underside(trim.p,trim.i,y)>=area(layer.path)-.001,id)
      walking++
    }
  }
}
assert(!required.size&&plans>=23&&cuts>=26)
assert(remaining<prior*.05)
console.log({plans,cuts,sampled,covered,walking,prior,remaining})
