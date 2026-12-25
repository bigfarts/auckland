// node test/ostend-store.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {footprint} from '../src/survey/geometry.js'
import {blocks,outlook} from '../src/auckland/outlook-build.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {compactTerraces,previousTerrace} from '../src/auckland/architecture-compact-terraces.js'
import {clubPages,ostendStore} from '../src/auckland/architecture-ostend-plan.js'
import {insideArcade} from '../src/auckland/architecture-walk.js'
import {archived,indices,owner} from '../scripts/auckland/roof-halls-mesh.mjs'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'

const {world,area,get}=district()
const key='21_-6',s=get(key),{raw,n,size,p}=archived(key)
area(26043,-6086,125)
const city=outlook(raw).city
const registration=()=>registeredBuildings(s.i,s.j,p,n,size)
const prior=[]
let i=0
for(const k of new Int8Array(p.buffer,p.byteOffset+16*n,size))prior.push(i+=k)
const xyz=i=>[s.x+600+city.position[i*3]/32,city.position[i*3+1]/32,s.z+600+city.position[i*3+2]/32]
const walls=(x,z,r=.22)=>world.blocked(x,z,r,m=>!insideArcade(m,x,z,r,world))
let panels
function walk(m,level=0,before=false){
  const rows=before?Object.assign(Object.create(world),{*houses(){yield m}}):world
  const b=new District(rows,m.x-.08,m.z-.08,.16,level,1)
  homes(b)
  const {parts}=b.finish()
  assert(parts.length&&parts.every(q=>q.p.every(Number.isFinite)&&q.n.every(Number.isFinite)))
  if(!before&&level===0&&m.id===4265025){
    const red=parts.find(q=>q.id==='roof').c.filter((v,i)=>i%3===0)
    // Seven by eight cells on each end and four white sheets between.
    const strip=7*8*4
    assert.equal(red.length,strip*2+16)
    panels=[red.slice(0,strip),red.slice(-strip)].map(face=>{
      const row=Array(72)
      for(const [i,c] of face.entries()){
        const k=8*Math.floor(i/28)+Math.floor(i/4)%7+[0,8,9,1][i%4]
        if(row[k])assert.equal(row[k],c)
        row[k]=c
      }
      assert(new Set(row).size>24)
      return row
    })
  }
  return parts.flatMap(q=>Array.from(q.i,i=>[q.p[i*3]+b.ox,q.p[i*3+1],q.p[i*3+2]+b.oz]))
}

const report={}
for(const site of clubPages[key].sites){
  const {source,span:[first,count]}=site,id=source[0]
  if(id!==4265022&&id!==4265025)continue
  const m=[...world.houses(26043,-6086,28)].find(q=>q.id===id)
  assert.deepEqual(previousTerrace(key,m.r),source)
  assert.equal(ostendStore(m.r),site)
  const plan=footprint(m.r,s)
  assert(plan&&plan.stamp!==footprint(source,s).stamp&&plan.kind===6)
  const base=plan.base,peak=base+plan.height
  for(const change of [q=>q[1][2]++,q=>q[2]++,q=>q[4]++,q=>q[5]++,q=>q[6]++,q=>q[9]='new']){
    const a=structuredClone(source),b=structuredClone(m.r)
    change(a)
    change(b)
    const keep=[a]
    compactTerraces(s.i,s.j,keep)
    assert.equal(keep[0],a)
    assert(!ostendStore(b))
  }
  const find=()=>registration()?.find(q=>q.first<first+count&&q.end>first)
  const row=find()
  assert(row&&row.first===first&&row.end===first+count&&ostendStore(row.r)===site)
  p[first]^=1
  try{assert(!find())}
  finally{p[first]^=1}
  assert(!indices(city,first,first+count).length)
  const far=blocks([[s.i,s.j,[row.r]]])
  const farIdx=Array.from(city.index).filter(j=>j>=n&&city.owner[2*j]===Math.floor(m.x/60)&&
    city.owner[2*j+1]===Math.floor(m.z/60))
  // A club wing shares the same 60 m cell. Match the complete sequence
  // of quantised vertices instead of relying on the cell ID alone.
  const firstVertex=Array.from(far.position.slice(0,3))
  const offset=farIdx.findIndex(k=>xyz(k).every((v,j)=>Math.abs(v-firstVertex[j])<.017))
  assert(offset>=0)
  const packed=farIdx.slice(offset,offset+far.index.length).map(xyz)
  for(const [j,i] of far.index.entries())for(let a=0;a<3;a++)
    assert(Math.abs(packed[j][a]-far.position[3*i+a])<.017)
  const levels=[0,1,2].map(level=>walk(m,level))
  for(const points of [...levels,packed]){
    assert(points.length)
    const top=Math.max(...points.map(p=>p[1]))
    assert(Math.abs(top-peak)<.051)
  }
  const old=owner(s,source)
  const packedBefore=prior.filter(i=>i>=first&&i<first+count).map(xyz)
  assert(packedBefore.length&&packedBefore.length%3===0)
  report[id]={walk:levels[0],packed,walkBefore:walk(old,0,true),packedBefore}
  if(site.tanks){
    const [a,b]=site.tanks
    const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz)
    const u=dx/length,v=dz/length
    for(let j=-100;j<=100;j++){
      const t=j*.02
      assert(!walls((a.x+b.x)/2+t*v,(a.z+b.z)/2-t*u))
    }
    for(const tank of site.tanks){
      assert(walls(tank.x,tank.z))
      for(let j=0;j<48;j++){
        const x=tank.x+Math.cos(Math.PI*j/24)*tank.r,z=tank.z+Math.sin(Math.PI*j/24)*tank.r
        assert(walls(x,z))
        assert(!world.blocked(x,z,.15,q=>q.id!==id))
        assert(world.terrain(x,z)>tank.base-.89)
      }
    }
  }else{
    const [x,z,angle]=site.axis
    assert(walls(x,z))
    for(const u of [-3.87,3.87])for(const v of [-1.42,1.42]){
      const a=x+Math.cos(angle)*u-Math.sin(angle)*v
      const t=z+Math.sin(angle)*u+Math.cos(angle)*v
      assert(walls(a,t))
      assert(!world.blocked(a,t,.15,q=>q.id!==id))
      assert(world.terrain(a,t)>1.64)
    }
  }
}
for(const t of correctedTrees(new District(world,26031,-6092,19,0,1)))
  assert(!world.blocked(t.x,t.z,.09,q=>!!ostendStore(q.r)))
assert.equal(Object.keys(report).length,2)
if(process.argv.includes('--surfaces'))console.log(JSON.stringify({...report,panels}))
else console.log('Ostend service tanks, roof panels, clearances and packed geometry match.')
