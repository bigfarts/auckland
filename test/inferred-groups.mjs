// node test/inferred-groups.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {dwelling} from '../src/auckland/architecture-front.js'
import {inferredGroups} from '../src/auckland/architecture-inferred-groups-data.js'
import {resolveInferred} from '../src/auckland/architecture-inferred-groups.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {pathBounds,within} from '../src/auckland/world.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {district} from './district.mjs'
import {raw} from './terrace-rays.mjs'

const {get,area,world}=district()
const ids=new Set(),incoming=new Set(),neighbours=new Set()
for(const page of Object.values(inferredGroups))for(const [,,,r,others] of page.slice(2)){
  for(const q of [r,...others])incoming.add(q[0])
}
const samples=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):null
const errors={shared:0,old:0,current:0,all:0,sum:0}
function compare(sample,active,previous,s){
  const surface=r=>{
    const m={...pathBounds(r[1],.1,s.x,s.z),id:r[0],s,r}
    return openingHeight(m,edges(corners(r[1],s)))
  }
  const after=surface(active),before=surface(previous)
  for(const [x,z,y] of sample){
    const error=Math.abs(y-active[2]*.1-after(x+s.x,z+s.z))
    errors.sum+=error
    errors.all++
    if(!within(previous[1],x,z,.1))continue
    errors.shared++
    errors.current+=error
    errors.old+=Math.abs(y-previous[2]*.1-before(x+s.x,z+s.z))
  }
}
function access(x,z){
  const b=new District(world,x-60,z-60,120,0,1)
  for(const m of world.houses(x,z,48)){
    if(neighbours.has(m.id)||!dwelling(m.r))continue
    neighbours.add(m.id)
    const q=frontagePlan(b,m)
    for(const p of q?.paths||[]){
      const {ax,az,bx,bz}=p
      const len=Math.hypot(bx-ax,bz-az)
      for(let n=.15;n<len;n+=.25){
        assert(!world.blocked(ax+(bx-ax)*n/len,az+(bz-az)*n/len,.1,
          v=>v.id!==m.id&&incoming.has(v.id)),'Blocked approach '+m.id)
        stats.crossings++
      }
    }
  }
}
// Where every new house can be checked against the street index, require
// unique address ownership and preserve every previously covered address.
// A terrace or duplex can legitimately contain several street numbers.
const dense=new Map([
  [-175290273515,31],[-148241506935,24],[-148241373604,20],[-148241718244,21],
  [-148241295201,7],[-148240909036,11],[-175290339347,11],[-175290211835,14],
  [-178290859987,18],[-178290701774,10],[-178290582697,9],[-178290871325,8],
  [-178290990264,8],[-178290615169,7],[-178290624769,7],[-178290693566,9],
  [-178290631906,8],[-177291543058,34],[-177291676138,29],
  [-148241400527,19],[-148240799838,10],[-148240580371,7],
  [-175279140032,12],[-175279160780,8],[-175281563981,10],[-176280569978,10],
  [-176280536408,10],[-176279345576,6],[-176279557014,6],[-177276737418,6],
  [-177279103994,20],[-178296923776,11],[-176291674931,10]
])
const stats={pages:0,former:0,homes:0,crossings:0,open:0,packed:0,probes:0}
for(const [key,page] of Object.entries(inferredGroups)){
  const [i,j]=key.split('_').map(Number)
  const sheet=raw('sheets',key),roof=raw('roofs',key)
  const groups=page.slice(2)
  delete inferredGroups[key]
  const old=unpackSheet(sheet,false,roof)
  inferredGroups[key]=page
  const s=get(key),bare=unpackSheet(sheet,false)
  const packed=raw('outlook',key),base=16+14*packed.readUInt32LE(8)
  const n=packed.readUInt32LE(base),size=packed.readUInt32LE(base+4),p=packed.subarray(base+8)
  assert.deepEqual([n,size],page.slice(0,2))
  assert.deepEqual(s.b.slice(0,old.b.length).map(r=>r[0]),old.b.map(r=>r[0]))
  assert.deepEqual(s.b.slice(old.b.length).map(r=>r[0]),groups.flatMap(q=>q[4].map(r=>r[0])))
  const {city,trees}=outlook(packed)
  const present=new Set()
  for(const t of city.index)if(t>=n)present.add([city.owner[t*2],city.owner[t*2+1],
    city.position[t*3],city.position[t*3+1],city.position[t*3+2]].join())
  stats.pages++
  for(const [first,count,,parent,extra] of groups){
    const id=parent[0],slot=old.b.findIndex(r=>r[0]===id),r=old.b[slot]
    const rows=[parent,...extra],end=first+count
    assert(id< -1e11&&r)
    assert.equal(s.b[slot][0],id)
    assert.notDeepEqual(s.b[slot][1],r[1])
    stats.former++
    if(dense.has(id)){
      const visited=new Set()
      let addresses=0
      for(const [x,z] of s.d){
        const match=rows.filter(q=>within(q[1],x,z,.1))
        assert(match.length<=1)
        if(within(r[1],x,z,.1))assert.equal(match.length,1)
        if(match.length){
          addresses++
          visited.add(match[0][0])
        }
      }
      assert.equal(addresses,dense.get(id))
      assert.equal(visited.size,rows.length)
      dense.delete(id)
    }
    for(const change of [
      q=>q[1][0]++,q=>q[2]++,q=>q[3]++,q=>q[4]++,q=>q[5]++,q=>q[6]++,
      q=>q[9]='Changed',q=>q[12]=[30,40,20,0,85,80],q=>q[13]=[0,15,15,12,15,2]
    ]){
      const plans=old.b.slice()
      const modified=plans[slot]=structuredClone(r)
      change(modified)
      resolveInferred(i,j,{...old,b:plans},true)
      assert.equal(plans[slot],modified)
    }
    const newer=old.b.slice()
    const a=[r[1][0]*.1,r[1][1]*.1,'changed']
    resolveInferred(i,j,{...old,b:newer,d:[...old.d,a]},true)
    assert.equal(newer[slot],r)
    if(extra.length){
      const duplicate=[...old.b,extra[0]]
      resolveInferred(i,j,{...old,b:duplicate},true)
      assert.equal(duplicate[slot],r)
    }
    const range=()=>registeredBuildings(i,j,p,n,size)?.find(q=>q.first===first)
    const block=range()
    assert.deepEqual([block.r,...block.parts||[]],rows)
    assert.equal(block.end,end)
    p[first]^=1
    assert(!range())
    p[first]^=1
    const other={first,end,r:[1]}
    assert(registeredBuildings(i,j,p,n,size,[other]).includes(other))
    assert(!city.index.some(k=>k>=first&&k<end))
    stats.packed+=count
    const direct=blocks([[i,j,rows]])
    assert(direct.position.every(Number.isFinite))
    for(const t of direct.index){
      assert(present.has([direct.owner[t*2],direct.owner[t*2+1],
        Math.round((direct.position[t*3]-s.x-600)*32),
        Math.round(direct.position[t*3+1]*32),
        Math.round((direct.position[t*3+2]-s.z-600)*32)].join()),'Changed owner or missing roof '+id)
    }
    const previous=pathBounds(r[1],.1)
    area(s.x+previous.x,s.z+previous.z,Math.max(previous.c-previous.a,previous.d-previous.b)+5)
    for(let x=previous.a+.1;x<previous.c;x+=1.3)for(let z=previous.b+.3;z<previous.d;z+=1.3){
      // Both sides of the edge test must round through world space.
      const px=s.x+x-s.x,pz=s.z+z-s.z
      if(!within(r[1],px,pz,.1)||rows.some(q=>within(q[1],px,pz,.1)))continue
      assert(!world.blocked(s.x+x,s.z+z,0,m=>incoming.has(m.id)))
      stats.open++
    }
    for(const [k,row] of rows.entries()){
      const fid=row[0]
      assert.equal(fid,id-k*1e12)
      assert(!ids.has(fid))
      ids.add(fid)
      const active=s.b.find(v=>v[0]===fid)
      assert.deepEqual(bare.b.find(v=>v[0]===fid),active)
      for(const q of [1,2,3,4,6,7,8,12])assert.deepEqual(active[q],row[q])
      const bounds=pathBounds(row[1],.1,s.x,s.z)
      const {x,z}=bounds
      area(x,z,90)
      access(x,z)
      if(samples)compare(samples[fid],active,r,s)
      const m=[...world.houses(x,z,.05)].find(v=>v.id===fid)
      assert(m&&m.r===active)
      const inside=(x,z)=>within(row[1],x-s.x,z-s.z,.1)
      for(const t of world.trees(x,z,50))assert(!inside(t.x,t.z),'Stem '+fid)
      const stems=trees?.stem||[]
      for(let t=0;t<stems.length;t+=4)assert(!inside(stems[t],stems[t+2]),'Far stem '+fid)
      const lines=edges(corners(row[1],s)),limit=openingHeight(m,lines)
      let probes=0
      for(let u=m.a+.274;u<m.c;u+=1.6)for(let v=m.b+.672;v<m.d;v+=1.6){
        if(!inside(u,v))continue
        assert(world.blocked(u,v,0,q=>q.id===fid))
        assert(!world.blocked(u,v,0,q=>q.id!==fid))
        assert(Number.isFinite(limit(u,v)))
        probes++
      }
      assert(probes>9)
      stats.probes+=probes
      for(const level of [0,1,2]){
        const b=new District(world,x-.01,z-.01,.02,level,1)
        homes(b)
        const data=b.finish()
        assert(data.parts.length>0)
        for(const part of data.parts)for(const array of [part.p,part.n,part.c,part.u])assert(array.every(Number.isFinite))
      }
      stats.homes++
    }
  }
}
assert.equal(dense.size,0)
assert.equal(stats.former,68)
assert.equal(stats.homes,490)
assert(stats.open>18000&&stats.crossings>37000&&stats.probes>33000)
console.log(stats)
if(samples){
  const {shared,all,current,old,sum}=errors
  console.log({shared,all,before:old/shared,after:current/shared,total:sum/all})
  assert(shared>12800&&current<.6*old&&sum/all<.30)
}
