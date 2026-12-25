// node test/lane-entries.mjs
// The reservation and the visible doorway must agree even when a
// neighbouring 60 m job cached the path before this façade was built.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontage,addresses} from '../src/auckland/architecture-front.js'
import {dripRecord} from '../src/auckland/architecture-dripline.js'
import {shelter} from '../src/auckland/architecture-overhang.js'
import {clearSpans} from '../src/auckland/architecture-balcony-survey.js'
import {frontagePlan,accessPaths} from '../src/auckland/streetscape-access.js'
import {accessFinish} from '../src/auckland/access-surface.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {laneEntry,laneEntryStamp} from '../src/auckland/architecture-lane-entries.js'
import entries from '../src/auckland/architecture-lane-entry-data.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {hash,pathBounds,within} from '../src/auckland/world.js'
import {homes} from '../src/auckland/homes.js'

const pages=JSON.parse(readFileSync(new URL('lane-entry-pages.json',import.meta.url)))
const planned=new Map(entries)
assert.deepEqual(Object.values(pages).flat().sort(),[...entries.keys()].sort())
const rows=Object.entries(pages).flatMap(([key,ids])=>ids.map(id=>[key,id]))
const same=new Map()
let triangles=0,shutters=0,parcels=0,shoulders=0
function checkWidth(f,row,world){
  const {laneWalk:p,door:d,near:{road:r}}=f
  if(row.length===6){
    assert(!p.slab&&p.half===.548)
    return
  }
  const left=row[6]*.01||.548,right=row[7]*.01||.548
  assert.equal(p.half*2,left+right)
  const across=([x,z])=>(x-d.x)*d.nz-(z-d.z)*d.nx
  const along=([x,z])=>(x-d.x)*d.nx+(z-d.z)*d.nz
  for(const [i,point] of p.slab.entries()){
    assert(Math.abs(across(point)-([0,3].includes(i)?-left:right))<.0001)
    if(i>=2){
      assert(Math.abs(along(point)+.14)<.0001)
      continue
    }
    const near=world.roadAt(...point,.01,q=>q.id===r.id)
    assert(near)
    assert(along(point)>1)
  }
  // The canvas mask should cover the surveyed trapezoid. Its two
  // softened outer corners land just inside the existing drive.
  let clips=0,edge=0,corners=0
  const g={save(){},restore(){},transform(){},beginPath(){},closePath(){},
    moveTo(){},lineTo(){},clip(){clips++},
    quadraticCurveTo(x,z){
      assert.deepEqual([x,z],p.slab[corners++])
    },
    fillRect(x,z,w,h){
      assert.equal(this.fillStyle,'rgb(0,255,8)')
      assert.equal(w,p.half*2)
      assert.equal(x,-p.half)
      edge=z+h
    }}
  accessFinish(g,p,false)
  assert(clips===1&&corners===2&&edge>=Math.max(...p.slab.map(along)))
  shoulders++
}

function checkGlass(b,d,level,id){
  // Ignore the glazing of the door itself, including villa privacy glass.
  const privacy=8192+(hash(0,1.47,id+364)&1023)
  homes(b)
  let seen=0
  for(const part of b.finish().parts){
    if(part.id!=='housePane')continue
    const {i,p,u}=part
    for(let k=0;k<i.length;k+=3){
      if(u[2*i[k]+1]<2)continue
      const v=[]
      for(const index of i.subarray(k,k+3)){
        const x=p[3*index]+b.ox-d.x,z=p[3*index+2]+b.oz-d.z
        v.push([x*d.nz-z*d.nx,p[3*index+1]-level,x*d.nx+z*d.nz])
      }
      assert(v.every(a=>a.every(Number.isFinite)))
      if(((Math.floor(u[2*i[k]]/2)-1)&(8192+1023))===privacy&&v.every(a=>Math.abs(a[0])<.66))continue
      seen++
      if(v.some(a=>Math.abs(a[2])>.28))continue
      assert(v.every(a=>a[0]<-.55)||v.every(a=>a[0]>.55)||
        v.every(a=>a[1]<0)||v.every(a=>a[1]>1.94),'Room glass crosses entrance '+id)
    }
  }
  assert(seen>0,'Missing room glass '+id)
  triangles+=seen
}
function checkPrior(b,m,f,lines,a,row){
  const {s,id,r}=m,[stamp,way,street,prior]=row
  assert(f?.door&&!f.door.observed&&!f.laneWalk&&f.front===lines[prior],id)
  assert(!f.garage||f.garage.inferred,id)
  if(row[3]===row[4])same.set(id,structuredClone(f.door))
  if(f.garage)shutters++
  assert(!frontagePlan(b,m)?.paths?.length,id)
  const lane=s.r.find(q=>q[0]===way),road=s.r.find(q=>q[0]===street)
  const sign=(sheet=s,link=lane,original=f)=>laneEntryStamp({...m,s:sheet},original,link,road)
  assert.equal(sign(),stamp)
  assert.equal(sign({...s,b:s.b.slice().reverse()}),stamp)
  assert.notEqual(sign({...s,d:[]}),stamp)
  assert.notEqual(sign({...s,b:s.b.filter(q=>q[0]!==id)}),stamp)
  const changed=structuredClone(r)
  changed[1][0]++
  assert.notEqual(sign({...s,b:s.b.map(q=>q[0]===id?changed:q)}),stamp)
  const shifted=structuredClone(lane)
  shifted[7][0]++
  assert.notEqual(sign(s,shifted),stamp)
  assert.notEqual(sign(s,lane,{...f,door:{...f.door,t:f.door.t+.02}}),stamp)
  if(s.parcels){
    assert.notEqual(sign({...s,parcels:null}),stamp)
    parcels++
  }
  entries.set(id,row)
  for(const change of [{slab:{}},{door:{...f.door,observed:true}},
    {garage:{...f.garage,inferred:false}},{approach:{}}]){
    const probe={...f,...change}
    laneEntry(b.region,m,probe,lines,a)
    assert(!probe.laneWalk)
  }
  entries.delete(id)
}
for(const active of [false,true]){
  if(active)for(const [id,row] of planned)entries.set(id,row)
  else entries.clear()
  let api,n=0
  for(const [key,id] of rows){
    if(n++%16===0)api=district()
    const {world,get,area}=api
    const s=get(key),r=s.b.find(q=>q[0]===id)
    const {x,z}=pathBounds(r[1],.1,s.x,s.z)
    area(x,z,155)
    const m=[...world.houses(x,z,.1)].find(q=>q.id===id)
    const lines=edges(corners(r[1],s)),row=planned.get(id)
    const points=[...addresses(world,x,z,23)].filter(a=>a.street&&a.number&&within(r[1],a.x-s.x,a.z-s.z,.1))
    assert.equal(points.length,1)
    const b=new District(world,x-.01,z-.01,.02,0,1)
    const f=frontage(b,m,lines)
    assert(!dripRecord(m)&&!clearSpans(m)&&!shelter(m,world,lines,f),id)
    if(!active){
      checkPrior(b,m,f,lines,points[0],row)
      continue
    }
    const [,way,,old,face,cm]=row
    assert(f?.door&&!f.garage&&!f.door.observed&&f.front===lines[face],id)
    if(old===face)assert.deepEqual(f.door,same.get(id))
    assert.equal(f.number,points[0].number)
    assert.equal(f.street,points[0].street)
    assert.equal(f.near.road.id,way)
    assert.equal(f.near.road.k,21)
    assert(Math.abs(f.door.t-.01*cm)<.0051)
    const walk=f.laneWalk,lot=frontagePlan(b,m)
    assert(walk&&!walk.drive&&lot.shared&&lot.lane&&!lot.drive&&lot.paths.length===1,id)
    for(const k of ['ax','az','bx','bz','half'])assert.equal(lot.foot[k],walk[k])
    assert(world.roadAt(walk.bx,walk.bz,.01,a=>a.id===way))
    assert(accessPaths(b,18).some(a=>a.courtHouse===id&&!a.drive),id)
    checkWidth(f,row,world)
    const step=stepPlan(world,m,f)
    assert(step&&!step.turn&&!step.flush&&step.room>2.18&&step.depth+step.count*step.run<lot.depth-.21,id)
    checkGlass(b,f.door,step.base+step.y,id)
  }
}
console.log({doors:entries.size,shutters,triangles,parcels,shoulders,unchanged:same.size})
