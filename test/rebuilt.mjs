// node test/rebuilt.mjs [DSM-CHECK.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {dwelling,housePeriod} from '../src/auckland/architecture-front.js'
import {rebuiltPages} from '../src/auckland/architecture-rebuilt-data.js'
import {installRebuilt,newDevelopment,rebuiltOutlook,formerSites} from '../src/auckland/architecture-renewed.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {pathBounds,within} from '../src/auckland/world.js'
import {nearSegment} from '../src/auckland/world-math.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {district} from './district.mjs'
import {raw} from './terrace-rays.mjs'

const {get,area,world}=district()
const samples=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):null
const errors={shared:0,old:0,current:0,all:0,sum:0}
const stats={sites:0,mapped:0,inferred:0,homes:0,before:0,after:0,crossings:0,open:0,packed:0,probes:0}
const incoming=new Set(),checked=new Set()
const inferred=new Set([-708699813603,-708699806428,
  -709215321840,-709215330238,-709215339834,-709215348232,-709215357829])
// Both public paths and service lanes used to run into solid houses.
// Check the portion actually occupied by each historical footprint.
const restored=new Map([
  [4173995,[1567833441]],[4173996,[1567833441]],
  [4040224,[1452998585]],
  [3728931,[1424760524]],
  [3748916,[1464575436,1464575437,1464575438]]
])
let clearWays=0,clearMetres=0
for(const page of Object.values(rebuiltPages))for(const [,rows] of page.slice(2)){
  for(const r of rows){
    assert(r[0]<0&&!incoming.has(r[0]))
    if(r[0]<=-1e11)assert(inferred.delete(r[0]))
    incoming.add(r[0])
  }
}
assert.equal(inferred.size,0)
function access(x,z){
  const b=new District(world,x-60,z-60,120,0,1)
  for(const m of world.houses(x,z,48)){
    if(checked.has(m.id)||!dwelling(m.r))continue
    checked.add(m.id)
    for(const {ax,az,bx,bz} of frontagePlan(b,m)?.paths||[]){
      const len=Math.hypot(bx-ax,bz-az)
      for(let n=.15;n<len;n+=.25){
        assert(!world.blocked(ax+(bx-ax)*n/len,az+(bz-az)*n/len,.1,
          v=>v.id!==m.id&&incoming.has(v.id)),'Blocked approach '+m.id)
        stats.crossings++
      }
    }
  }
}
// Check the entire measured width of streets, alleys and private
// vehicle links. Sampling the outside walls at 20 cm intervals leaves
// a further 10 cm tolerance beyond the 50 cm clearance requirement.
function routes(s,r){
  const path=r[1],box=pathBounds(path,.1)
  for(const [id,kind,width,,flags,,,line] of s.r){
    if(kind>17&&kind!==21||flags&6)continue
    const radius=width*.005+.60
    for(let i=2;i<line.length;i+=2){
      const x=line[i-2]*.05,z=line[i-1]*.05,u=line[i]*.05,v=line[i+1]*.05
      if(Math.max(x,u)+radius<box.a||Math.min(x,u)-radius>box.c||
        Math.max(z,v)+radius<box.b||Math.min(z,v)-radius>box.d)continue
      assert(!within(path,x,z,.1)&&!within(path,u,v,.1))
      for(let j=0,k=path.length-2;j<path.length;k=j,j+=2){
        const a=path[k]*.1,b=path[k+1]*.1,dx=path[j]*.1-a,dz=path[j+1]*.1-b
        const samples=Math.ceil(Math.hypot(dx,dz)*5)
        for(let h=0;h<samples;h++){
          const d=nearSegment(a+dx*h/samples,b+dz*h/samples,x,z,u,v)
          assert(d>radius*radius,'Mapped route '+id+' near '+r[0])
        }
      }
    }
  }
}
function surface(r,s){
  const m={...pathBounds(r[1],.1,s.x,s.z),id:r[0],s,r}
  const height=openingHeight(m,edges(corners(r[1],s)))
  return (x,z)=>r[2]*.1+height(x+s.x,z+s.z)
}
for(const [key,page] of Object.entries(rebuiltPages)){
  const [i,j]=key.split('_').map(Number)
  const sheet=raw('sheets',key),roof=raw('roofs',key)
  delete rebuiltPages[key]
  const old=unpackSheet(sheet,false,roof)
  rebuiltPages[key]=page
  const s=get(key),bare=unpackSheet(sheet,false)
  const packed=raw('outlook',key),base=16+14*packed.readUInt32LE(8)
  const n=packed.readUInt32LE(base),size=packed.readUInt32LE(base+4),p=packed.subarray(base+8)
  assert.deepEqual([n,size],page.slice(0,2))
  const {city,trees}=outlook(packed)
  const present=new Set()
  for(const t of city.index)if(t>=n)present.add([city.owner[t*2],city.owner[t*2+1],
    city.position[t*3],city.position[t*3+1],city.position[t*3+2]].join())
  const replaced=new Set(page.slice(2).flatMap(q=>q[0].map(r=>r[0])))
  assert.deepEqual(old.b.filter(r=>!replaced.has(r[0])).map(r=>r[0]),
    s.b.filter(r=>!incoming.has(r[0])).map(r=>r[0]))
  assert.deepEqual(old.d,s.d)
  assert.deepEqual(old.r,s.r)
  const retired=formerSites(i,j)
  for(const [members,houses] of page.slice(2)){
    for(const [id,stamp] of members)assert.equal(retired.filter(q=>q[0]===id&&q[1]===stamp).length,1)
    const original=members.map(([id])=>old.b.find(r=>r[0]===id))
    const addresses=new Set(),active=houses.map(([id])=>s.b.find(r=>r[0]===id))
    const before=original.map(r=>surface(r,old))
    const contains=(r,x,z)=>within(r[1],x,z,.1)
    const start={...errors}
    stats.sites++
    for(const [x,z] of s.d){
      const prior=original.some(r=>contains(r,x,z))
      const hit=active.filter(r=>contains(r,x,z))
      if(prior){stats.before++;assert.equal(hit.length,1)}
      if(hit.length){
        assert.equal(hit.length,1)
        addresses.add(hit[0][0])
        stats.after++
      }
    }
    assert.equal(addresses.size,active.length)
    const range=first=>registeredBuildings(i,j,p,n,size)?.find(q=>q.first===first)
    const block=range(members[0][2])
    const rows=[block.r,...block.parts||[]]
    assert.deepEqual(rows.map(r=>r[0]),active.map(r=>r[0]))
    for(const [index,[id,,first,count]] of members.entries()){
      if(id>0)stats.mapped++
      else {assert(id< -1e11);stats.inferred++}
      const slot=old.b.indexOf(original[index])
      assert(slot>=0&&!s.b.some(r=>r[0]===id))
      assert.equal(s.b[slot],active[index])
      const r=range(first)
      assert.equal(r.end,first+count)
      if(index)assert.equal(r.r,null)
      assert(!city.index.some(k=>k>=first&&k<first+count))
      stats.packed+=count
      // Damage one old slot at a time. No other part of this site may apply.
      p[first]^=1
      const failed=rebuiltOutlook(i,j,p,n,size,[])||[]
      p[first]^=1
      assert(!members.some(([,,offset])=>failed.some(q=>q.first===offset)))
      const prior={first,end:first+count,r:[-1]}
      const reserved=rebuiltOutlook(i,j,p,n,size,[prior])
      assert(reserved.includes(prior))
      assert(!members.some(([,,offset])=>reserved.some(q=>q!==prior&&q.first===offset)))
      const unmoved=site=>{
        installRebuilt(i,j,site,true)
        for(const [oldId] of members)assert(site.b.some(r=>r[0]===oldId))
      }
      for(const edit of [q=>q[1][0]++,q=>q[2]++,q=>q[4]++,q=>q[5]++,
        q=>q[9]='Named',q=>q[12]=[0,13,16,11,99,4],q=>q[13]=[0,15,15,12,15,2]]){
        const b=old.b.slice()
        b[slot]=structuredClone(original[index])
        edit(b[slot])
        unmoved({...old,b})
      }
      unmoved({...old,b:[...old.b,houses[index]]})
      const box=pathBounds(original[index][1],.1)
      unmoved({...old,b:old.b.slice(),d:[...old.d,[box.x,box.z,'7','New street']]})
      const x=Math.round(box.x*20),z=Math.round(box.z*20)
      unmoved({...old,b:old.b.slice(),r:[...old.r,[1,11,160,0,0,0,'',[x,z,x+40,z]]]})
      area(s.x+box.x,s.z+box.z,90)
      for(const way of restored.get(id)||[]){
        const lane=s.r.find(r=>r[0]===way)
        let length=0
        const q=lane[7]
        for(let t=2;t<q.length;t+=2){
          const x=q[t-2]*.05,z=q[t-1]*.05
          const dx=q[t]*.05-x,dz=q[t+1]*.05-z
          const distance=Math.hypot(dx,dz),count=Math.ceil(distance/.125)
          for(let k=0;k<count;k++){
            const u=x+dx*(k+.5)/count,v=z+dz*(k+.5)/count
            if(!contains(original[index],u,v))continue
            assert(!world.blocked(s.x+u,s.z+v,lane[2]*.005))
            length+=distance/count
          }
        }
        assert(length>2)
        clearWays++
        clearMetres+=length
      }
      for(let x=box.a+.1;x<box.c;x+=1.2)for(let z=box.b+.3;z<box.d;z+=1.2){
        const px=s.x+x-s.x,pz=s.z+z-s.z
        if(!contains(original[index],px,pz)||active.some(q=>contains(q,px,pz)))continue
        assert(!world.blocked(s.x+x,s.z+z,0,m=>incoming.has(m.id)))
        stats.open++
      }
    }
    const direct=blocks([[i,j,rows]])
    assert(direct.position.every(Number.isFinite))
    for(const t of direct.index){
      assert(present.has([direct.owner[t*2],direct.owner[t*2+1],
        Math.round((direct.position[t*3]-s.x-600)*32),
        Math.round(direct.position[t*3+1]*32),
        Math.round((direct.position[t*3+2]-s.z-600)*32)].join()))
    }
    for(const [k,r] of active.entries()){
      const id=r[0]
      routes(s,r)
      assert.deepEqual(bare.b.find(v=>v[0]===id),r)
      for(const t of [1,2,3,4,6,7,8,12])assert.deepEqual(rows[k][t],r[t])
      assert(newDevelopment(r)&&dwelling(r))
      const {x,z}=pathBounds(r[1],.1,s.x,s.z)
      area(x,z,90)
      access(x,z)
      const m=[...world.houses(x,z,.05)].find(q=>q.id===id)
      assert(m&&m.r===r)
      assert.equal(housePeriod(world,m),r[6]===2?'terrace':'modern')
      const inside=(u,v)=>contains(r,u-s.x,v-s.z)
      for(const t of world.trees(x,z,50))assert(!inside(t.x,t.z),'Stem '+id)
      const stems=trees?.stem||[]
      for(let t=0;t<stems.length;t+=4)assert(!inside(stems[t],stems[t+2]),'Packed stem '+id)
      const height=surface(r,s)
      let probes=0
      for(let u=m.a+.274;u<m.c;u+=1.45)for(let v=m.b+.672;v<m.d;v+=1.45){
        if(!inside(u,v))continue
        assert(world.blocked(u,v,0,q=>q.id===id))
        assert(!world.blocked(u,v,0,q=>q.id!==id))
        assert(Number.isFinite(height(u-s.x,v-s.z)))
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
      if(samples)for(const [u,v,h] of samples[id]){
        const error=Math.abs(height(u,v)-h)
        errors.sum+=error
        errors.all++
        const at=original.findIndex(q=>contains(q,u,v))
        if(at<0)continue
        errors.shared++
        errors.current+=error
        errors.old+=Math.abs(before[at](u,v)-h)
      }
      stats.homes++
    }
    if(samples){
      assert(errors.shared-start.shared>=12)
      assert(errors.current-start.current<errors.old-start.old)
      assert(errors.sum-start.sum<.25*(errors.all-start.all))
    }
  }
}
assert.deepEqual([stats.sites,stats.mapped,stats.inferred,stats.homes],[79,106,57,292])
assert.deepEqual([stats.before,stats.after],[242,382])
assert(stats.packed>=14600&&stats.crossings>39000&&stats.probes>10800&&stats.open>6000)
assert(clearWays===7&&clearMetres>52)
console.log({...stats,clearWays,clearMetres})
if(samples){
  const {shared,all,old,current,sum}=errors
  assert.equal(shared,2148)
  assert.equal(all,3537)
  assert(current<.45*old&&sum/all<.135)
  console.log({shared,all,before:old/shared,after:current/shared,total:sum/all})
}
