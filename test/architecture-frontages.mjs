// node test/architecture-frontages.mjs [frontage-checks.json [baseline]]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {height,skyline,prior,raw} from './terrace-rays.mjs'
import {district} from './district.mjs'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {bandSurvey,applyBands} from '../src/auckland/architecture-band-plan.js'
import {bandPages as detached,bandSpans as originalSpans} from '../src/auckland/architecture-frontage-data.js'
import {bandPages as covered,bandSpans as coveredSpans} from '../src/auckland/architecture-covered-row-data.js'
import {bandPages as veranda,bandSpans as verandaSpans} from '../src/auckland/architecture-veranda-data.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontage} from '../src/auckland/architecture-front.js'

const checks=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):[]
const {world,area}=district()
const metrics={walls:0,windows:0,estimatedDoors:0,doors:0,probes:0}
const example=['house-frontages','veranda-surveys','covered-rows'].flatMap(name=>
  JSON.parse(readFileSync(new URL('../scripts/auckland/'+name+'.json',import.meta.url))))
const bandPages={...detached,...veranda,...covered},bandSpans={...originalSpans,...verandaSpans,...coveredSpans}
const address=new Set()
const errors={old:[],walk:[],direct:[],packed:[],shared:[]}

for(const [key,page] of Object.entries(bandPages)){
  const [i,j]=key.split('_').map(Number)
  const packet=raw('outlook',key)
  const city=outlook(packet).city
  for(const [first,count,,source,earlier] of bandSpans[key].slice(2)){
    if(!earlier)continue
    const start=16+14*packet.readUInt32LE(8)
    const n=packet.readUInt32LE(start),size=packet.readUInt32LE(start+4)
    const p=packet.subarray(start+8,start+8+n*16+size)
    const old={first,end:first+count,r:earlier}
    const active=row=>registeredBuildings(i,j,p,n,size,[row]).find(q=>q.first===first)
    assert.deepEqual(active(old).r,source)
    const changed=structuredClone(old)
    changed.r[3]++
    // Even an exact old byte span and ID cannot supersede a later edit.
    for(const other of [changed,{...old,end:old.end+1},{...old,parts:[old.r]}])
      assert.equal(active(other),other)
  }
  const direct=blocks([[i,j,bandSpans[key].slice(2).map(span=>span[3]).filter(Boolean)]])
  const priorRoofs=[],walk=[],archive=[],live=[]
  for(const p of page.plans){
    const [ox,oz,c,s]=p.sections.base
    const x=(p.owner[0]+.5)*60,z=(p.owner[1]+.5)*60
    area(x,z,156)
    const m=[...world.houses(x,z,100)].find(q=>q.id===p.id)
    assert(m,p.id)
    assert.equal(bandSurvey(m.r),p)
    const changed=structuredClone(m.r)
    changed[1][0]++
    assert.equal(bandSurvey(changed),undefined)
    assert(!address.has(m.id))
    address.add(m.id)
    const path=corners(m.r[1],m.s),lines=edges(path)
    const h=openingHeight(m,lines)
    const pack=skyline(city,m.s,p.owner),now=skyline(direct,m.s,p.owner)
    if(process.argv[3])priorRoofs.push(await prior(key,m.id,world,process.argv[3]))
    archive.push(...pack)
    live.push(...now)
    for(const level of [0,1,2]){
      const b=new District(world,m.x-.01,m.z-.01,.02,level,1)
      const f=frontage(b,m)
      const doors=p.trace.flatMap(([,row])=>row.filter(o=>o.door))
      if(p.volumes){
        assert(!doors.length&&f.door&&f.near,'Expected an inferred entrance on '+p.id)
        for(const [index] of p.trace){
          const e=lines[index]
          for(const wall of [f.front,f.wing?.front])if(wall)
            assert(e.x!==wall.x||e.z!==wall.z,'Inferred entrance through measured side '+p.id)
        }
      }else assert(doors.length&&!f.garage&&f.units?.length===doors.length,'Spurious garage or lost entrance '+p.id)
      homes(b)
      const data=b.finish()
      for(const part of data.parts){
        for(const q of [part.p,part.c,part.n,part.u])assert(q.every(Number.isFinite))
        assert(part.i.every(k=>k>=0&&k*3<part.p.length))
      }
      const roofs=data.parts.filter(q=>q.id==='archIron'||q.id==='panTiles')
      for(const cover of p.sections.cover??[])assert(roofs.some(q=>q.id===cover))
      assert(roofs.length)
      const pane=data.parts.find(q=>q.id==='housePane')
      assert(pane)
      if(level===0){
        walk.push((a,d)=>height(roofs,a-b.ox,d-b.oz))
        metrics.walls+=p.surface.length
      }
      for(const [index,row] of p.trace){
        const e=lines[index]
        for(const o of row){
          if(level===0){
            metrics.windows+=o.windows.length
            if(o.door)metrics.doors++
            if(o.estimated)metrics.estimatedDoors++
          }
          if(o.door){
            const [l,r]=o.door,t=(o.x+(l+r)/2)*.01
            const {door}=f.units.find(q=>q.opening===o)
            assert(Math.hypot(e.cx+e.nz*t-door.x,e.cz-e.nx*t-door.z)<.001)
          }
          for(const [l,r,a,bottom] of o.windows){
            const u=(o.x+(l+r)*.5)*.01,y=(o.y+(a+bottom)*.5)*.01
            // Check the actual glazing, excluding the other side of the wall.
            let count=0
            for(let k=0;k<pane.p.length;k+=3){
              const q=pane.p[k]+b.ox-e.cx,d=pane.p[k+2]+b.oz-e.cz
              const inset=q*e.nx+d*e.nz,along=q*e.nz-d*e.nx
              if(inset<=.04&&inset>=-.265&&Math.abs(along-u)<=(r-l)*.005+.025&&
                Math.abs(pane.p[k+1]-y)<=(bottom-a)*.005+.05)count++
            }
            assert(count>=4,'Missing glass '+[m.id,index,l,r,a,bottom,level])
          }
        }
      }
      for(const [[l,r,a,d]] of p.sections.roofs){
        for(let u=l+.114;u<r-.035;u+=.325)for(let w=a+.115;w<d-.03;w+=.48){
          const X=ox+c*u+s*w,Z=oz+s*u-c*w,y=height(roofs,X-b.ox,Z-b.oz)
          const caps=p.sections.roofs.filter(([[L,R,A,D]])=>u>=L&&u<=R&&w>=A&&w<=D)
          const expected=m.r[2]*.1+Math.max(...caps.map(([,planes])=>
            Math.min(...planes.map(([f,x,z])=>f+u*x+w*z))))
          assert(Math.abs(y-expected)<.003,'Walking roof '+[m.id,u,w,y,expected])
          assert(Math.abs(h(X,Z)+m.r[2]*.1-y)<.01,'Threshold surface drift')
          assert(Math.abs(height(now,X,Z)-expected)<.014,'Skyline gap '+[p.id,u,w,expected,height(now,X,Z)])
          // Vertices in AKV2 are quantised at 1/32 metre. Skip only
          // the immediate boundary of a discontinuous step.
          if(p.sections.roofs.every(([[L,R,A,D]])=>
            Math.min(Math.abs(u-L),Math.abs(u-R),Math.abs(w-A),Math.abs(w-D))>.032))
            assert(Math.abs(height(pack,X,Z)-expected)<.052,'Packed gap '+[p.id,u,w])
          metrics.probes++
        }
      }
    }
  }
  // The entire connected frontage must pass registration. A changed
  // member must not leave half of a replacement connected to old walls.
  const sheet=raw('sheets',key)
  const source=JSON.parse(sheet.subarray(-sheet.readUInt32LE(16))).b
  const original=page.plans.map(p=>[p.id,source.find(q=>q[0]===p.id)[1],...p.original])
  for(const [id] of page.drop){
    original.push(source.find(q=>q[0]===id))
    const {ring}=example.find(q=>q.clear?.id===id).clear
    assert(![...world.houses(...ring[0],30)].some(q=>q.id===id))
  }
  const intact=structuredClone(original)
  applyBands(i,j,intact)
  assert.deepEqual(intact,page.plans.map(q=>q.r))
  const coarse=page.plans.map(p=>[p.id,source.find(q=>q[0]===p.id)[1],...p.coarse])
  for(const [id] of page.drop)coarse.push(source.find(q=>q[0]===id))
  applyBands(i,j,coarse)
  assert.deepEqual(coarse,intact)
  for(const k of original.keys())for(const field of ['shape','height','roof']){
    const before=structuredClone(original)
    if(field==='shape')before[k][1][0]++
    if(field==='height')before[k][3]++
    if(field==='roof')before[k][12]=[100,0,13]
    const expected=structuredClone(before)
    applyBands(i,j,before)
    assert.deepEqual(before,expected)
  }
  for(const [x,z,target,fitted] of page.plans.flatMap(p=>checks[p.id]??[])){
    const y=Math.max(...walk.map(sample=>sample(x,z)))
    errors.walk.push(Math.abs(y-target))
    errors.direct.push(Math.abs(height(live,x,z)-target))
    errors.packed.push(Math.abs(height(archive,x,z)-target))
    if(Number.isFinite(y))assert(Math.abs(y-fitted)<.005)
    if(priorRoofs.length){
      const old=Math.max(...priorRoofs.map(sample=>sample(x,z)))
      errors.old.push(Math.abs(old-target))
      if(Number.isFinite(old)&&Number.isFinite(y))errors.shared.push(Math.abs(y-target))
    }
  }
}
assert.deepEqual(new Set(example.map(q=>q.id)),address)
assert.equal(metrics.walls,50)
assert.equal(metrics.windows,65)
assert.equal(metrics.doors,32)
assert.equal(metrics.estimatedDoors,32)
console.log('Surveyed house groups',metrics)
for(const [source,v] of Object.entries(errors))if(v.length){
  const hits=v.filter(Number.isFinite).sort((a,b)=>a-b),at=f=>hits[Math.floor(hits.length*f)]
  console.log(source,{count:v.length,hits:hits.length,median:at(.5),
    mean:hits.reduce((a,b)=>a+b)/hits.length,p90:at(.9)})
  if(source!=='old'&&source!=='shared'){
    assert.equal(hits.length,v.length)
    assert(at(.5)<.04&&at(.9)<.165)
  }
}
