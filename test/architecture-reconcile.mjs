// node test/architecture-reconcile.mjs [--all]
// Verify sheet decoding, parcel occupancy, historical draw indices and
// new roof anchors against the same audited records at every distance.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet} from '../src/auckland/archive.js'
import {Region,nearSegment,pathBounds,within} from '../src/auckland/world.js'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {applyReconciliation} from '../src/auckland/architecture-reconcile.js'
import {addReturns} from '../src/auckland/architecture-returns.js'
import {recoverRoof} from '../src/auckland/architecture-recovery.js'
import {outlinePages} from '../src/auckland/architecture-reconcile-data.js'
import {registeredPages} from '../src/auckland/architecture-registration-data.js'
import {registeredBuildings,surveyBuildings} from '../src/auckland/architecture-registration.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'

function read(name){
  const path='Auckland-data/'+name+'.js'
  if(existsSync(path))return gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
}
const all=process.argv.includes('--all')
const checks=Object.keys(registeredPages)
const keys=all?checks:['1_1','0_-15','-2_-7','0_-8','23_-5','-6_-12',...checks.filter((_,k)=>k%Math.ceil(checks.length/8)===0)]
if(!all)keys.push(...checks.filter(k=>outlinePages[k]?.some(change=>change[3])))
const skyline=JSON.parse(read('skyline')).skyline
const tall=new Set()
for(const [i,j,rows] of skyline)for(const r of surveyBuildings(i,j,rows))tall.add(r[0])
let removed=0,refitted=0,segments=0,pages=0,guarded=0,corrected=0,heightChecks=0
const area=p=>{
  let a=0
  for(let k=0,h=p.length-2;k<p.length;h=k,k+=2)a+=p[h]*p[k+1]-p[k]*p[h+1]
  return Math.abs(a)*.005
}
function sameHeight(prior,next,s){
  if(!prior[12]?.length||!next[12]?.length)return
  const before=openingHeight({r:prior,s},edges(corners(prior[1],s)))
  const after=openingHeight({r:next,s},edges(corners(next[1],s)))
  const box=pathBounds(next[1],.1,s.x,s.z)
  for(let x=box.a+.31;x<box.c;x+=.47)for(let z=box.b+.23;z<box.d;z+=.47){
    if(!within(next[1],x-s.x,z-s.z,.1)||!within(prior[1],x-s.x,z-s.z,.1))continue
    assert(Math.abs(before(x,z)-after(x,z))<.001,'Ridge moved on '+prior[0])
    heightChecks++
  }
}

// An old ring folded back to the very same point inside this house.
// The 2024 1 m DSM/DEM on BA31_10000_0204 places all seven cell centres
// of the loop 5.3–6.0 m above grade. Verify the measured pitch above
// them in both indexed meshes, including the packed 1/32 m envelope.
function checkRoof(s,r,city){
  const {area,world}=district()
  const {x,z}=pathBounds(r[1],.1,s.x,s.z)
  area(x,z,510)
  const ox=Math.floor(x/60)*60,oz=Math.floor(z/60)*60
  const samples=[[-6122.5,-14123.5],[-6122.5,-14122.5],[-6121.5,-14122.5],[-6121.5,-14121.5],
    [-6120.5,-14121.5],[-6120.5,-14120.5],[-6119.5,-14120.5]]
  const height=openingHeight({r,s},edges(corners(r[1],s)))
  function covers(x,z,p,i,ox,oz,scale){
    const y=height(x,z)+r[2]*.1
    for(let k=0;k<i.length;k+=3){
      const a=i[k]*3,b=i[k+1]*3,c=i[k+2]*3
      const dx=(x-ox)*scale-p[a],dz=(z-oz)*scale-p[a+2]
      const u=p[b]-p[a],v=p[b+2]-p[a+2],s=p[c]-p[a],t=p[c+2]-p[a+2]
      const det=u*t-v*s
      if(Math.abs(det)<1e-7)continue
      const f=(dx*t-dz*s)/det,g=(dz*u-dx*v)/det
      if(f<-.00001||g<-.00001||f+g>1.00001)continue
      const h=p[a+1]+f*(p[b+1]-p[a+1])+g*(p[c+1]-p[a+1])
      if(Math.abs(h/scale-y)<.024)return true
    }
    return false
  }
  for(const [x,z] of samples){
    assert(world.blocked(x,z,0,m=>m.id===r[0]))
    assert(covers(x,z,city.position,city.index,s.x+600,s.z+600,32))
  }
  for(const level of [0,1,2]){
    const block=new District(world,ox,oz,60,level,1)
    homes(block)
    const {parts}=block.finish()
    for(const [x,z] of samples)assert(parts.some(({p,i})=>covers(x,z,p,i,ox,oz,1)))
  }
}
for(const key of new Set(keys)){
  const [i,j]=key.split('_').map(Number)
  const sheet=read('sheets/'+key),roofs=read('roofs/'+key)
  const s=unpackSheet(sheet,false,roofs)
  const region=new Region(new Map([[key,s]]))
  const near=new Map(s.b.map(r=>[r[0],r]))
  const source=JSON.parse(sheet.subarray(-sheet.readUInt32LE(16))).b
  const survey=roofs?JSON.parse(roofs):{}
  for(const [id,stamp,ring,profile,parts] of outlinePages[key]||[]){
    const old=source.find(r=>r[0]===id)
    assert.equal(structureStamp(old),stamp)
    const different=structuredClone(old)
    different[1][0]++
    const changed=[structuredClone(different)]
    applyReconciliation(i,j,changed)
    assert.deepEqual(changed,[different])
    if(!ring){
      assert(!near.has(id))
      removed++
      continue
    }
    const r=near.get(id)
    assert.deepEqual(r[1],ring)
    if(profile){
      assert.deepEqual([r[3],r[4],r[6],r[7],r[8]],profile)
      assert(area(ring)>8&&r[4]>=r[3]&&r[7]>0)
    }else if(id===3877452){
      assert.deepEqual(old[1].slice(34,36),old[1].slice(42,44))
      assert.deepEqual(ring,old[1].slice(0,34).concat(old[1].slice(42)))
      assert(Math.abs(area(ring)-area(old[1])-4.825)<1e-6)
      assert.deepEqual(r[12],survey[id])
    }else if(old[6]===9&&area(ring)>area(old[1])){
      // More samples of a surveyed curve can restore area lost to long
      // chords. Keep every extremum, the flat roof and the same owner.
      assert.equal(old.length,9)
      assert.deepEqual(old.slice(6),[9,1,0])
      assert.deepEqual(r.slice(2),old.slice(2))
      assert.equal(r[3],r[4])
      assert.deepEqual(pathBounds(ring),pathBounds(old[1]))
      assert(ring.length>old[1].length&&area(ring)<area(old[1])*1.08)
      for(const [a,b] of [[ring,old[1]],[old[1],ring]]){
        const lines=edges(corners(b,s))
        assert.equal(lines.length*2,b.length)
        // A chord and the restored arc remain inside one walking margin.
        for(const [x,z] of corners(a,s))
          assert(lines.some(e=>nearSegment(x,z,e.x,e.z,e.u,e.v)<.22**2))
      }
    }else assert(area(ring)<area(old[1])&&area(ring)>.51*area(old[1]))
    if(parts){
      for(const [child,path,base,wall,peak,kind,count,form] of parts){
        const wing=near.get(child)
        assert(wing&&s.b.filter(q=>q[0]===child).length===1)
        assert.deepEqual(wing,[child,path,base,wall,peak,r[5],kind,count,form,r[9]||'',[],[]])
        // A newer survey of this same OSM way must remain the sole owner.
        const existing=structuredClone(wing)
        existing[2]+=1
        const test=[structuredClone(old),existing]
        applyReconciliation(i,j,test)
        assert.equal(test.length,2)
        assert.equal(test[1],existing)
      }
    }
    const saved=structuredClone(r)
    applyReconciliation(i,j,[r])
    assert.deepEqual(r,saved)
    if(survey[id])old[12]=survey[id]
    addReturns(i,j,[old])
    sameHeight(recoverRoof(old),r,s)
    refitted++
  }
  if(key==='1_1'){
    const theatre=near.get(3926863),library=near.get(-1186692627)
    assert.equal(theatre[1].length,70)
    assert(Math.abs(area(theatre[1])-2079.38)<.021)
    assert(!region.blocked(1659,1326),'Former north-east projection')
    assert(!region.blocked(1647,1356),'Open passage between buildings')
    assert(region.blocked(1658,1360,.15,m=>m.id===library[0]))
    assert(!region.blocked(1658,1360,.15,m=>m.id===theatre[0]))
    let duplicate=0
    for(let x=1644;x<1672;x+=.2)for(let z=1348;z<1375;z+=.2){
      if(within(theatre[1],x-s.x,z-s.z,.1)&&within(library[1],x-s.x,z-s.z,.1))duplicate++
    }
    assert.equal(duplicate,0)
  }
  if(key==='-2_0'&&outlinePages[key]?.some(q=>q[3]&&q[0]===3964782)){
    const wing=near.get(3964782),link=near.get(3964778)
    assert(Math.abs(area(wing[1])-1206.205)<.02)
    assert(Math.abs(area(link[1])-38.915)<.02)
    assert(!near.has(3964780)&&!near.has(-162257658417))
    for(const [x,z] of [[-1270,691],[-1290,737],[-1300,747]])assert(region.blocked(x,z,.1,m=>m.id===wing[0]))
    assert(region.blocked(-1276.4,684.2,.1,m=>m.id===link[0]))
    assert(!region.blocked(-1345,635),'Open playing field')
    // Check the full path, stair and service-lane centre lines which
    // intersected the former plans, allowing 46 cm for the visitor.
    const paths=new Set([579040173,908232022,1560137533,1560137540,1560137541,1560137542,
      1560137543,1560137558,1565717515])
    for(const [id,,,,,,,p] of s.r)if(paths.delete(id)){
      for(let j=2;j<p.length;j+=2){
        const x=s.x+p[j-2]*.05,z=s.z+p[j-1]*.05
        const u=(p[j]-p[j-2])*.05,v=(p[j+1]-p[j-1])*.05
        const steps=Math.max(1,Math.ceil(Math.hypot(u,v)*3))
        for(let t=0;t<=steps;t++)assert(!region.blocked(x+t*u/steps,z+t*v/steps,.46),'Blocked route '+id)
      }
    }
    assert.equal(paths.size,0)
  }
  if(key==='-1_2'&&near.has(-1130577160)){
    const walk=s.r.find(q=>q[0]===307080807)[7]
    let probes=0
    for(let j=2;j<walk.length;j+=2){
      const x=s.x+walk[j-2]*.05,z=s.z+walk[j-1]*.05
      const u=(walk[j]-walk[j-2])*.05,v=(walk[j+1]-walk[j-1])*.05
      const steps=Math.max(1,Math.ceil(Math.hypot(u,v)*10))
      for(let t=0;t<steps;t++){
        const a=x+t*u/steps,b=z+t*v/steps
        if(Math.hypot(a+385,b-3113)>44)continue
        assert(!region.blocked(a,b,.49),'Blocked east path')
        probes++
      }
    }
    assert(probes>=1100)
    assert(region.blocked(-388.5,3128.3,.1,m=>m.id===-1130577160))
    assert(region.blocked(-377.6,3101.5,.1,m=>m.id===3967543))
    assert(region.blocked(-436.5,3098.6,.1,m=>m.id===3965462))
    // Sample three traverses through the former outline across the court.
    const u=32.95/34.22,v=9.25/34.22
    for(const offset of [2.5,4.2,6])for(let j=0;j<=330;j++){
      const x=-391.35+u*j*.1+v*offset,z=3087.25+v*j*.1-u*offset
      assert(!region.blocked(x,z,.42),'Blocked north court')
    }
  }
  if(key==='0_-15')assert(!region.blocked(687,-17846.5),'Inferred house under canopy')
  const raw=read('outlook/'+key),begin=16+14*raw.readUInt32LE(8)
  const n=raw.readUInt32LE(begin),size=raw.readUInt32LE(begin+4)
  const p=raw.subarray(begin+8,begin+8+n*16+size)
  const spans=registeredBuildings(i,j,p,n,size)
  assert(spans?.length,'No active historical spans on '+key)
  assert(!registeredBuildings(i,j,p,n,size+1))
  const {city}=outlook(raw,false)
  if(key==='-6_-12')checkRoof(s,near.get(3877452),city)
  assert.equal(city.index.length%3,0)
  const seen=new Uint8Array(city.position.length/3)
  for(const q of city.index){
    assert(q<seen.length,'Index outside replacement mesh')
    seen[q]=1
  }
  for(const {first,end,r,parts} of spans){
    assert(!seen.subarray(first,end).includes(1),'Stale vertices visible in '+key)
    if(r){
      const current=near.get(r[0])
      assert(current&&!tall.has(r[0]))
      for(const k of [1,2,3,4,6,7,8,12])
        assert.deepEqual(current[k]??null,r[k]??null,'Near/far drift at '+r[0]+' slot '+k)
      const children=outlinePages[key]?.find(q=>q[0]===r[0])?.[4]
      if(children){
        assert.equal(parts.length,children.length)
        for(const child of parts){
          const here=near.get(child[0])
          assert(here)
          for(const k of [1,2,3,4,6,7,8,9])assert.deepEqual(here[k],child[k])
        }
      }
      corrected++
    }
    segments++
  }
  const {first}=spans[0]
  p[first]^=1
  assert(!registeredBuildings(i,j,p,n,size)?.some(q=>q.first===first))
  guarded++
  pages++
}
console.log({pages,segments,corrected,guarded,refitted,removed,heightChecks})
