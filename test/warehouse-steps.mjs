// Keep the survey, three walking levels and both skyline encodings in sync.
// Optional fourth group of cells is withheld from fitting and all gates.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {warehouseRanges} from '../src/auckland/architecture-warehouse-data.js'
import {applyRoofLevels,roofIdentity,splitLevel} from '../src/auckland/roof-levels.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'
import {within,pathBounds} from '../src/auckland/world.js'
import {outlookLayer} from '../scripts/auckland/outlook-layer.mjs'

const {area,get,world}=district()
const probes=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):null
const read=(key,name)=>gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/'+name+'/'+key+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const stats={plans:0,upper:0,area:0,walk:0,samples:0,before:0,after:0}
const ids=new Set()

// Project the upward-facing triangles. A podium continues underneath
// the high roof, so the uppermost of the ordinates is the one to score.
function surface(p,index,ox=0,oz=0,scale=1,use=()=>true){
  const triangles=[]
  let area=0
  const point=i=>[ox+p[3*i]*scale,p[3*i+1]*scale,oz+p[3*i+2]*scale]
  for(let k=0;k<index.length;k+=3){
    if(!use(index[k]))continue
    const [x,y,z]=point(index[k]),b=point(index[k+1]),c=point(index[k+2])
    const dx=b[0]-x,dz=b[2]-z,ex=c[0]-x,ez=c[2]-z
    const d=dx*ez-dz*ex
    if(d>=-1e-9)continue
    area-=d*.5
    triangles.push((u,v)=>{
      const r=((u-x)*ez-(v-z)*ex)/d,t=((v-z)*dx-(u-x)*dz)/d
      if(r>=-1e-6&&t>=-1e-6&&r+t<=1.000001)return y+r*(b[1]-y)+t*(c[1]-y)
      return -Infinity
    })
  }
  return {area,at:(x,z)=>Math.max(...triangles.map(f=>f(x,z)))}
}
const sky=q=>surface(q.position,q.index,0,0,1,k=>q.colour[k*4+3]===19)

for(const [key,[n,size,...rows]] of Object.entries(warehouseRanges)){
  const s=get(key),{i,j}=s
  const sheet=read(key,'sheets'),raw=read(key,'outlook')
  const src=JSON.parse(sheet.subarray(-sheet.readUInt32LE(16))).b
  const offset=16+14*raw.readUInt32LE(8)
  assert.equal(raw.readUInt32LE(offset),n)
  assert.equal(raw.readUInt32LE(offset+4),size)
  const p=raw.subarray(offset+8)
  const packed=outlook(raw,false).city
  const active=new Set(packed.index)
  for(const [start,count,,replacement,mark] of rows){
    const id=replacement[0],r=s.b.find(q=>q[0]===id)
    const old=src.find(q=>q[0]===id)
    assert(!ids.has(id)&&id>0&&[4,6].includes(r[6]))
    ids.add(id)
    assert.equal(roofIdentity(old),mark)
    assert(splitLevel(s,r)&&r[10].length)
    assert.deepEqual(r.slice(0,3),old.slice(0,3))
    assert.deepEqual(r.slice(5,8),old.slice(5,8))
    assert.deepEqual(r.slice(8),replacement.slice(8))
    assert.equal(r[3],r[4])
    assert.equal(r[8],0)
    const fresh=structuredClone(old)
    applyRoofLevels(i,j,[fresh])
    applyRoofLevels(i,j,[fresh])
    assert.deepEqual(fresh,r)
    for(const [k,value] of [[1,[...r[1],3,4]],[3,old[3]+1],[5,0x297a5a],[10,[[93,[]]]],[12,[1]],[13,[1]]]){
      const stale=old.slice()
      stale[k]=value
      const before=structuredClone(stale)
      applyRoofLevels(i,j,[stale])
      assert.deepEqual(stale,before)
    }
    const findSpan=prior=>registeredBuildings(i,j,p,n,size,prior)?.find(q=>q.first===start)
    assert.deepEqual(findSpan().r,replacement)
    const earlier={first:start,end:start+count,r:null}
    assert.equal(findSpan([earlier]),earlier)
    p[start]^=1
    assert.equal(findSpan(),undefined)
    p[start]^=1
    for(let k=start;k<start+count;k++)assert(!active.has(k))
    const m={s,id,r,...pathBounds(r[1],.1,s.x,s.z)}, {x,z}=m
    assert.equal(outlookLayer(m),'town')
    area(x,z,200)
    let total=0
    for(const ring of [r[1],...r[10].map(q=>q[1])]){
      const wall=edges(corners(ring,s))
      const measure=wall.reduce((sum,e)=>sum+(e.z-z)*(e.u-x)-(e.x-x)*(e.v-z),0)*.5
      assert(measure>53&&wall.length*2===ring.length)
      total+=measure
      if(ring===r[1])stats.area+=measure
      else for(const e of wall)assert(within(r[1],e.x-s.x,e.z-s.z,.1))
    }
    for(const level of [0,1,2]){
      const b=new District(world,x-.01,z-.01,.02,level,1)
      homes(b)
      const parts=b.finish().parts
      for(const q of parts)assert(q.p.every(Number.isFinite)&&q.u.every(Number.isFinite))
      const real=parts.filter(q=>q.id==='archIron').map(q=>surface(q.p,q.i,b.ox,b.oz))
      const coverage=real.reduce((a,b)=>a+b.area,0)
      assert(Math.abs(coverage-total)<.05,'Walking roof area '+[id,level,total,coverage])
      stats.walk++
    }
    const original=sky(blocks([[i,j,[old]]]))
    const current=sky(blocks([[i,j,[replacement]]]))
    const compatible=surface(packed.position,packed.index,s.x+600,s.z+600,1/32,
      k=>k>=n&&packed.colour[k*4+3]===19&&packed.owner[2*k]===Math.floor(x/60)&&packed.owner[2*k+1]===Math.floor(z/60))
    assert(Math.abs(current.area-total)<.28,'Fresh skyline '+[id,current.area,total])
    assert(Math.abs(compatible.area-total)<total*.008,'Registered skyline '+[id,compatible.area,total])
    stats.plans++
    stats.upper+=r[10].length
    if(!probes)continue
    const cells=probes[id]
    let before=0,after=0
    for(let k=0;k<cells.length;k+=3){
      const u=cells[k],v=cells[k+1],x=s.x+u+.5,z=s.z+v+.5,y=cells[k+2]/100+r[2]*.1
      assert((u+3*v)%5===4)
      const a=original.at(x,z),b=current.at(x,z)
      assert(Number.isFinite(a)&&Number.isFinite(b))
      before+=Math.abs(a-y)
      after+=Math.abs(b-y)
    }
    console.log(key,id,'samples',cells.length/3,'mean',before*3/cells.length,after*3/cells.length)
    assert(after<before,id)
    stats.samples+=cells.length/3
    stats.before+=before
    stats.after+=after
  }
}
if(probes){
  stats.before/=stats.samples
  stats.after/=stats.samples
  assert(stats.after<.5*stats.before)
}
assert(stats.plans>=20)
console.log(stats)
