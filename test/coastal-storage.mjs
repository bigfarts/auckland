import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {archived,owner} from '../scripts/auckland/roof-halls-mesh.mjs'
import {District} from '../src/auckland/batch.js'
import {footprint} from '../src/survey/geometry.js'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {civic} from '../src/auckland/architecture-civic.js'
import {storageRanges} from '../src/auckland/coastal-storage-data.js'
import {storagePlan,applyStorage} from '../src/auckland/coastal-storage-plan.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {frontage,dwelling} from '../src/auckland/architecture-front.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {blocks,outlook} from '../src/auckland/outlook-build.js'

const {get,area,world}=district()
let count=0,sheets=0,checks=0
for(const [key,page] of Object.entries(storageRanges)){
  const s=get(key),{i,j}=s,{n,size,p,raw}=archived(key)
  const rows=registeredBuildings(i,j,p,n,size)
  const city=outlook(raw).city,live=new Uint8Array(city.position.length/3)
  for(const v of city.index)live[v]=1
  for(const [first,length,,row,mm,faces] of page.slice(2)){
    const id=row[0],r=s.b.find(a=>a[0]===id),m=owner(s,r)
    const orig=[id,row[1],row[2],32,50,0,1,1,1]
    const copy=structuredClone(orig)
    assert(applyStorage(copy))
    assert.deepEqual(copy,r)
    assert.deepEqual(r,row)
    assert(!dwelling(r)&&storagePlan(r))
    for(const slot of [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14]){
      for(const record of [orig,row]){
        const old=structuredClone(record)
        if(slot===1)old[1][0]++
        else if(slot>8)old[slot]=[2]
        else old[slot]++
        const saved=structuredClone(old)
        assert(!applyStorage(old)&&!storagePlan(old))
        assert.deepEqual(old,saved)
      }
    }
    area(m.x,m.z,80)
    assert(!frontage({region:world},m)&&!frontagePlan({region:world},m))
    const ring=corners(r[1],s),lines=edges(ring),height=openingHeight(m,lines)
    const survey=footprint(r,s)
    assert.deepEqual(survey.path,footprint(orig,s).path)
    assert(Math.abs(survey.height-Math.max(...mm)*.001)<1e-6)
    for(const e of lines)for(let t=.4;t<e.w-.4;t+=.4){
      const x=e.x+e.nz*t,z=e.z-e.nx*t
      assert(world.blocked(x-.32*e.nx,z-.32*e.nz))
      assert(!world.blocked(x+.32*e.nx,z+.32*e.nz))
      checks++
    }
    for(const level of [0,1,2]){
      const b=new District(world,m.x-30,m.z-30,60,level,1)
      const draw=b.face.bind(b)
      let top=0,walls=0
      b.face=(name,colour,a,u,v,w,...rest)=>{
        if(name==='archIron'){
          for(const [A,B,C] of [[a,u,v],[a,v,w]]){
            const area=((B[2]-A[2])*(C[0]-A[0])-(C[2]-A[2])*(B[0]-A[0]))*.5
            assert(area>0)
            top+=area
            const [x,y,z]=A.map((p,k)=>(p+B[k]+C[k])/3)
            assert(Math.abs(y-survey.base-height(x,z))<1e-6)
          }
        }
        if(name==='batten'){
          const e=lines[walls++]
          assert.deepEqual([e.x,e.z,e.u,e.v],[a[0],a[2],u[0],u[2]])
          for(let t=0;t<=1;t+=.05){
            const x=e.x+(e.u-e.x)*t,z=e.z+(e.v-e.z)*t
            const y=world.terrain(x,z),crest=w[1]*(1-t)+v[1]*t
            assert(y>a[1]&&y+.85<crest)
            assert(Math.abs(crest-survey.base-height(x,z))<1e-6)
          }
        }
        draw(name,colour,a,u,v,w,...rest)
      }
      assert(civic(b,m,ring,lines,survey.base))
      assert.equal(walls,lines.length)
      assert(Math.abs(top-survey.area)<1e-5)
      const {parts,labels,solids}=b.finish()
      assert.equal(labels.length+solids.length,0)
      for(const q of parts){
        assert(q.p.every(Number.isFinite)&&q.u.every(Number.isFinite))
        assert(q.i.every(v=>v<q.p.length/3)&&q.id!=='housePane')
      }
    }
    const end=first+length
    assert.deepEqual(rows.find(t=>t.first===first&&t.end===end)?.r,r)
    assert(!live.subarray(first,end).includes(1))
    const model=blocks([[i,j,[r]]])
    const target=Array.from(model.position,(v,k)=>Math.round((v-(k%3===0?s.x+600:k%3===2?s.z+600:0))*32))
    let copies=0
    scan:for(let k=city.position.indexOf(target[0],n*3);k>=0;k=city.position.indexOf(target[0],k+1)){
      if(k%3)continue
      for(let t=0;t<target.length;t++)if(target[t]!==city.position[k+t])continue scan
      for(const v of model.index)assert(live[k/3+v])
      copies++
    }
    assert.equal(copies,1)
    p[first]^=1
    assert(!registeredBuildings(i,j,p,n,size)?.some(t=>t.first===first))
    p[first]^=1
    const reserved={first,end,r:[id+1]}
    assert(registeredBuildings(i,j,p,n,size,[reserved]).includes(reserved))
    count++
    sheets+=faces.length
  }
}
assert.equal(count,3)
assert.equal(sheets,5)
console.log({count,sheets,checks})
