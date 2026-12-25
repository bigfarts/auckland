// Exercise the same active inventory as the walkers, light volumes and AKV2.
import {beforeHockeyCentre} from './hockey-source.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {walkingProbe,verifyRanges} from './open-paving-probes.mjs'
import {within,pathBounds} from '../src/auckland/world.js'
import {isHockeyCentre} from '../src/auckland/architecture-hockey-centre-plan.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {infieldPlans,infieldRanges} from '../src/auckland/architecture-infield-data.js'
import clusters from '../scripts/auckland/open-infields.json' with {type:'json'}
import {commonsPlans,commonsRanges} from '../src/auckland/architecture-commons-data.js'
import {venuePlans,venueRanges} from '../src/auckland/architecture-venue-data.js'
import venues from '../scripts/auckland/open-venues.json' with {type:'json'}
import commons from '../scripts/auckland/open-commons.json' with {type:'json'}
import {fieldPlans,fieldRanges} from '../src/auckland/architecture-field-data.js'
import {laneFallback,laneStamp,structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {openFields,surfaceStamp} from '../src/auckland/architecture-paving.js'
import {District} from '../src/auckland/batch.js'
import {frontageFixtures,boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {foundationRuns} from '../src/auckland/boundary-light.js'
import {lightGrid} from '../src/auckland/light-grid.js'
import data from '../scripts/auckland/open-fields.json' with {type:'json'}

const {world,get,area}=district(),seen=new Set()
const read=name=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
let spans=0,interior=0,paths=0,probes=0,metres=0,step=0

function surroundings(s,r,box){
  const inside=(x,z)=>within(r[1],x-s.x,z-s.z,.1)
  const b=new District(world,box.x-24,box.z-24,48,0,1)
  const crosses=({ax,az,bx,bz})=>{
    const length=Math.ceil(Math.hypot(bx-ax,bz-az)*4)
    for(let i=0;i<=length;i++)if(inside(ax+(bx-ax)*i/length,az+(bz-az)*i/length))return true
    return false
  }
  const failures=[foundationRuns(b,0).filter(crosses),boundaryRuns(b,0).filter(crosses),
    frontageFixtures(b).filter(p=>inside(p.x,p.z)),accessPaths(b).filter(crosses)]
  assert(failures.every(q=>!q.length),'Footprint shadows or paths '+r[0])
  // Reinsert just this old outline to check for false negatives in the
  // collision and indirect-light tests. Keep the actual world untouched.
  const prior=Object.assign(Object.create(world),{tiles:new Map(world.tiles)})
  prior.tiles.set(s.i+'_'+s.j,{...s,b:[...s.b,r],houses:null,houseMasks:null,lots:null})
  const n=32,h=12,N=n*n,grid=new Uint32Array(h*N),control=new Uint32Array(h*N)
  const scan=(region,cells)=>lightGrid(region,cells,{n,h,below:4,spacing:1,ratio:1,quality:1},false,
    {x:box.x,z:box.z,y:r[2]*.1})
  const {x0,z0}=scan(world,grid)
  scan(prior,control)
  let closed=0,lost=0
  for(let i=0;i<N;i++){
    const x=x0+i%n+.5,z=z0+Math.floor(i/n)+.5
    if(!inside(x,z))continue
    if(prior.blocked(x,z,0))closed++
    for(let j=i;j<grid.length;j+=N)if(control[j]&&!grid[j])lost++
  }
  assert(closed>0&&lost>0,'Standing control must obstruct walking and light '+r[0])
}

for(const [key,page] of Object.entries(fieldPlans)){
  const s=get(key),raw=read('sheets/'+key)
  const originals=JSON.parse(raw.subarray(-raw.readUInt32LE(16))).b
  for(const entry of page){
    const [id,stamp,kind,way,digest,source,,witness,proof]=entry
    assert(id>0&&!seen.has(id))
    seen.add(id)
    const r=originals.find(q=>q[0]===id),building=s.b.find(q=>q[0]===witness)
    const row=data.find(q=>q[1]===id)
    assert.deepEqual(row.slice(0,6),[key,...entry.slice(0,5)])
    assert(row[7]<=75&&row[10]>=15&&row[11]>=5&&row[12]>=2&&row[14]<=350)
    assert(row[16]===source&&row[17]<=490&&row[13]>=.90*row[20]&&row[21]<=6000&&row[22]<=row[14])
    assert.deepEqual([witness,proof],row.slice(18,20))
    assert(building&&structureStamp(building)===proof&&id!==witness)
    assert(laneFallback(r,kind)&&structureStamp(r)===stamp)
    const use=way?s.r.find(q=>q[0]===way&&laneStamp(q)===digest):s.a.find(q=>surfaceStamp(q,source)===digest)
    assert(use)
    const check=(q=r,p=use,w=building,d)=>{
      const bag={b:w?[q,w]:[q],[way?'r':'a']:p?[p]:[],d}
      openFields(s.i,s.j,bag)
      if(w)assert(bag.b.includes(w))
      return bag.b.includes(q)
    }
    assert(!check()&&check(r,null)&&check(r,use,null))
    const moved=structuredClone(building)
    moved[1][0]++
    assert(check(r,use,moved))
    const changed=structuredClone(use)
    changed[way?7:2][0]++
    assert(check(r,changed))
    for(const k of [0,1,2,3,4,5,6,7,8,9,10,11,12,13]){
      const q=structuredClone(r)
      if(k===1)q[1][0]++
      else q[k]=k===9?'survey':k>9?[2]:q[k]+1
      assert(check(q))
    }
    const box=pathBounds(r[1],.1,s.x,s.z)
    area(box.x,box.z,220)
    assert(!s.b.some(q=>q[0]===id)&&![...world.houses(box.x,box.z,36,true)].some(q=>q.id===id))
    let count=0
    for(let x=box.a+.4;x<box.c;x+=.72)for(let z=box.b+.4;z<box.d;z+=.72){
      if(!within(r[1],x-s.x,z-s.z,.1))continue
      if(!count)assert(check(r,use,building,[[x-s.x,z-s.z]]))
      assert(!world.blocked(x,z,.19),'Retained overlap '+id)
      count++
    }
    assert(count)
    interior+=count
    surroundings(s,r,box)
    if(way){
      const probe=walkingProbe(world,area)
      probe.walk(s,r,use,1.6,.5)
      const t=probe.stats()
      // The 38 cm side sample can meet the kerb on a curved footway.
      assert(t.maxStep<(use[1]===12?.14:.06))
      paths++
      probes+=t.probes
      metres+=t.metres
      step=Math.max(step,t.maxStep)
    }
  }
  spans+=verifyRanges(read('outlook/'+key),key,s.i,s.j,fieldRanges[key],page.length)
}
assert.equal(seen.size,data.length)
assert.equal(spans,data.length)
// Flat returns alone do not remove an occupied roof. Preserve these
// previously reviewed homes and the ambiguous rows in the new screen.
for(const [key,id] of [['10_27',4171406],['10_28',4171409],['13_21',4231603],['3_8',4121646]])
  assert(get(key).b.some(r=>r[0]===id))
assert(metres>=80&&probes>3500&&interior>9000)
console.log({plans:data.length,spans,paths,probes,metres,step,interior})

function batchGuards(s,raw,group){
  const ids=new Set(group.map(q=>q[0]))
  const source=raw.b.filter(q=>ids.has(q[0]))
  const d=structuredClone(s.d)
  // Reinsert the old rows in archive order, keeping earlier nearby
  // passage changes and the active road geometry intact.
  const order=new Map(raw.b.map((r,i)=>[r[0],i]))
  const rank=r=>order.get(r[0])??raw.b.length
  // Reconstruct the inventory before later reviews. Later removals can
  // also lie inside the original group's signed rectangle.
  const key=s.i+'_'+s.j
  const later=new Set([...(commonsPlans[key]||[]),...(venuePlans[key]||[])].map(q=>q[0]))
  const prior=[...s.b,...source,...raw.b.filter(r=>later.has(r[0]))].sort((a,b)=>rank(a)-rank(b))
  const test=(edit=()=>{},expect=ids.size)=>{
    const bag={b:structuredClone(prior),d:structuredClone(s.d),r:s.r,a:s.a}
    edit(bag)
    openFields(s.i,s.j,bag)
    assert.equal(bag.b.filter(q=>ids.has(q[0])).length,expect,'partial cluster '+s.i+' '+s.j)
  }
  test(undefined,0)
  test(bag=>bag.a=[])
  test(bag=>bag.b.find(r=>r[0]===group[0][6])[1][0]++)
  if(s.d.some(([x,z])=>source.some(q=>within(q[1],x,z,.1))))test(bag=>bag.d=[])
  for(const q of source){
    const [x,z]=q[1]
    test(bag=>bag.d.push([x*.1,z*.1,'1','Control']))
    test(bag=>bag.r=[...bag.r,[1,7,600,1,0,30,'Control',[x*2,z*2,x*2+300,z*2]]])
    test(bag=>bag.b.push([-1,q[1],q[2],32,50,0,1,1,1]))
    test(bag=>bag.b.find(r=>r[0]===q[0])[1][0]++)
    test(bag=>bag.b.find(r=>r[0]===q[0]).push('Verified'))
  }
  assert.deepEqual(s.d,d)
}

let historic=0,fieldProbes=0,fieldMetres=0,fieldSteps=0
const beforeCount=interior
for(const [key,page] of Object.entries(infieldPlans)){
  const s=get(key),raw=read('sheets/'+key)
  const original=JSON.parse(raw.subarray(-raw.readUInt32LE(16)))
  assert.deepEqual(s.d,original.d)
  batchGuards(s,original,page)
  for(const [id,stamp,kind,way,digest,use,owner,proof] of page){
    const r=original.b.find(q=>q[0]===id),row=clusters.find(q=>q[1]===id)
    assert(id>0&&!seen.has(id)&&!way&&[3,4].includes(use))
    seen.add(id)
    assert(s.a.some(a=>surfaceStamp(a,use)===digest))
    assert(laneFallback(r,kind)&&structureStamp(r)===stamp)
    assert(s.b.some(q=>q[0]===owner&&structureStamp(q)===proof))
    assert(row[10]>=15&&row[12]>=2&&row[14]<=row[17]&&row[17]<=75)
    assert(row[13]>=row[20]*.9&&row[21]<=12000&&row[22]<=row[14])
    assert(row[23]>=.9*row[24]&&row[25]<=75&&row[26]<=14)
    const box=pathBounds(r[1],.1,s.x,s.z)
    area(box.x,box.z,220)
    assert(!s.b.some(q=>q[0]===id))
    historic+=s.d.filter(([x,z])=>within(r[1],x,z,.1)).length
    for(let x=box.a+.4;x<box.c;x+=.72)for(let z=box.b+.4;z<box.d;z+=.72){
      if(!within(r[1],x-s.x,z-s.z,.1))continue
      assert(!world.blocked(x,z,.19),'Group interior obstruction '+id)
      interior++
    }
    surroundings(s,r,box)
    const probe=walkingProbe(world,area)
    const chord=box.c-box.a>box.d-box.b?
      [box.a-2,box.z,box.c+2,box.z]:[box.x,box.b-2,box.x,box.d+2]
    const route=[0,12,160,1,0,0,'',chord.map((v,j)=>Math.round(20*(v-(j%2?s.z:s.x))))]
    // No mapped path crossed these roofs. Walk each longer centre
    // chord, including lateral clearance, against the real worker.
    probe.walk(s,r,route,.72,.15)
    const t=probe.stats()
    fieldProbes+=t.probes
    fieldMetres+=t.metres
    fieldSteps=Math.max(fieldSteps,t.maxStep)
  }
  const far=read('outlook/'+key),ranges=infieldRanges[key]
  spans+=verifyRanges(far,key,s.i,s.j,ranges,page.length)
  // A change to one historical span must keep all siblings.
  const p=far.subarray(16+14*far.readUInt32LE(8)+8)
  p[ranges[2][0]]^=1
  const after=registeredBuildings(s.i,s.j,p,ranges[0],ranges[1])||[]
  assert(!after.some(q=>ranges.slice(2).some(([first])=>q.first===first)))
}
assert.equal(historic,5)
assert.equal(spans,data.length+clusters.length)
assert.equal(seen.size,spans)
assert(interior-beforeCount>4700&&fieldProbes>13000&&fieldMetres>320&&fieldSteps<.04)
console.log({historic,fieldProbes,fieldMetres,fieldSteps,cells:interior-beforeCount})

// Individually signed open spaces. A new address, entrance or measured
// neighbour invalidates only the site it affects.
function signedSpaces(plans,ranges,records,venue){
  let recovered=0,openArea=0,walks=0,run=0,climb=0,addressCount=0
  for(const [key,page] of Object.entries(plans)){
    const s=get(key),raw=read('sheets/'+key)
    const original=JSON.parse(raw.subarray(-raw.readUInt32LE(16)))
    assert.deepEqual(s.d,original.d)
    const later=venue?[]:venuePlans[key]||[]
    const added=original.b.filter(r=>page.some(q=>q[0]===r[0])||later.some(q=>q[0]===r[0]))
    const order=new Map(original.b.map((r,i)=>[r[0],i]))
    const rank=r=>order.get(r[0])??original.b.length
    const context=s.b.some(isHockeyCentre)?beforeHockeyCentre(raw,read('roofs/'+key)):s
    const prior=[...context.b,...added].sort((a,b)=>rank(a)-rank(b))
    for(const [id,stamp,kind,way,digest,use,,owner,proof] of page){
      const r=original.b.find(q=>q[0]===id),row=records.find(q=>q[1]===id)
      assert(id>0&&!seen.has(id)&&structureStamp(r)===stamp)
      if(venue&&kind===3)assert.deepEqual(r.slice(3),[32,50,0,3,1,1])
      else assert(laneFallback(r,kind))
      seen.add(id)
      assert.deepEqual(row.slice(0,6),[key,id,stamp,kind,way,digest])
      assert(row[7]<=75&&row[10]>=15&&row[12]>=2&&row[14]<=row[17])
      assert(row[13]>=row[20]*.9&&row[21]<=(venue?75000:13000)&&row[22]<=row[14])
      assert(row[16]===use&&row[18]===owner&&row[19]===proof)
      if(venue){
        const parking=row[26]==='parking'
        assert(row[17]<=5000&&row[14]<=4500)
        assert(row[23]===way?row[26]==='footway'&&row[27]>200:
          row[27]>=7500&&['park','pitch','parking'].includes(row[26]))
        assert(row[28]>=row[10]*(parking?.65:.88)&&row[29]>=(row[11]+row[12])*(parking?.63:.88))
        assert(row[30]>=row[12]*(parking?.58:.8)&&row[31]<=Math.min(2,Math.ceil(row[10]/250)))
      }else{
        assert(row[17]<=(row[26]==='tertiary'?1800:100))
        assert(way?row[23]===way&&['service','cycleway','tertiary'].includes(row[26])&&row[27]>200:row[27]>=9600)
      }
      const witness=context.b.find(q=>q[0]===owner)
      assert(witness&&structureStamp(witness)===proof)
      const route=way&&s.r.find(q=>q[0]===way&&laneStamp(q)===digest)
      assert(way?route:s.a.some(a=>surfaceStamp(a,use)===digest))
      const [u,v]=r[1]
      const guard=(edit=()=>{},expect=true)=>{
        const q=structuredClone(r),b={b:prior.map(t=>t===r?q:t),a:context.a,d:context.d.slice(),r:context.r}
        edit(b,q)
        openFields(s.i,s.j,b)
        assert.equal(b.b.includes(q),expect,'Changed site '+id)
      }
      guard(undefined,false)
      guard(b=>b.b=b.b.filter(t=>t!==witness))
      guard(b=>b[way?'r':'a']=[])
      guard(b=>b.b.push([-1,r[1],r[2],32,50,0,1,1,1]))
      guard(b=>b.d.push([u*.1,v*.1,'1','Control']))
      guard(b=>b.r=[...b.r,[1,7,600,1,0,30,'Control',[u*2,v*2,u*2+100,v*2]]])
      guard((b,q)=>q[1][0]++)
      guard((b,q)=>q[4]++)
      guard((b,q)=>q.push('Surveyed'))
      const box=pathBounds(r[1],.1,s.x,s.z)
      area(box.x,box.z,220)
      assert(!s.b.some(q=>q[0]===id))
      addressCount+=s.d.filter(([x,z])=>within(r[1],x,z,.1)).length
      for(let x=box.a+.36;x<box.c;x+=.72)for(let z=box.b+.36;z<box.d;z+=.72){
        if(!within(r[1],x-s.x,z-s.z,.1))continue
        assert(!world.blocked(x,z,.19),'Obstructed interior '+id)
        openArea++
      }
      surroundings(s,r,box)
      // Keep real planting, water, parking and sports fixtures out of
      // the pedestrian controls. Sample the actual mapped routes here.
      if(venue&&!route)continue
      const chord=box.c-box.a>box.d-box.b?
        [box.a-2,box.z,box.c+2,box.z]:[box.x,box.b-2,box.x,box.d+2]
      const line=route||[0,12,160,1,0,0,'',chord.map((v,j)=>Math.round(20*(v-(j%2?s.z:s.x))))]
      const probe=walkingProbe(world,area)
      probe.walk(s,r,line,.72,.15)
      const t=probe.stats()
      walks+=t.probes
      run+=t.metres
      climb=Math.max(climb,t.maxStep)
    }
    recovered+=verifyRanges(read('outlook/'+key),key,s.i,s.j,ranges[key],page.length)
  }
  assert.equal(recovered,records.length)
  assert.equal(addressCount,venue?0:2)
  if(venue)assert(openArea>=15000&&walks>5200&&run>130&&climb<.025)
  else assert(openArea>=4200&&walks>8800&&run>219&&climb<.04)
  console.log({recovered,openArea,walks,run,climb,addressCount})
}
signedSpaces(commonsPlans,commonsRanges,commons,false)
signedSpaces(venuePlans,venueRanges,venues,true)
// The blue object beside the athletics track and occupied roof at
// Drury survive. Low returns alone do not establish an open site.
assert(get('4_5').b.some(r=>r[0]===3994810))
assert(get('15_25').b.some(r=>r[0]===4200342))
