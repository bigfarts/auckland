// node test/architecture-cross.mjs [cross-checks.json [baseline]]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {height,skyline,prior,raw} from './terrace-rays.mjs'
import {district} from './district.mjs'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {bandSurvey,applyBands} from '../src/auckland/architecture-band-plan.js'
import {bandPages,bandSpans} from '../src/auckland/architecture-cross-data.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontage} from '../src/auckland/architecture-front.js'

const checks=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):[]
const {world,area}=district()
const metrics={walls:0,windows:0,estimatedDoors:0,doors:0,probes:0}
const example=JSON.parse(readFileSync(new URL('../scripts/auckland/terrace-frontages.json',import.meta.url)))
const errors={old:[],walk:[],direct:[],packed:[],shared:[]}

for(const [key,page] of Object.entries(bandPages)){
  const [i,j]=key.split('_').map(Number)
  const city=outlook(raw('outlook',key)).city
  const direct=blocks([[i,j,bandSpans[key].slice(2).map(span=>span[3])]])
  const priorRoofs=[],walk=[],archive=[],live=[]
  const address=new Set()
  for(const p of page.plans){
    const [ox,oz,c,s]=p.cross.base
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
      assert(!f.garage&&f.units?.length===1,'Spurious garage or lost entrance '+p.id)
      homes(b)
      const data=b.finish()
      for(const part of data.parts){
        for(const q of [part.p,part.c,part.n,part.u])assert(q.every(Number.isFinite))
        assert(part.i.every(k=>k>=0&&k*3<part.p.length))
      }
      const roofs=data.parts.filter(q=>q.id==='archIron')
      assert(roofs.length)
      const pane=data.parts.find(q=>q.id==='housePane')
      assert(pane)
      if(level===0){
        walk.push((a,d)=>height(roofs,a-b.ox,d-b.oz))
        metrics.walls+=p.observed.length
      }
      for(const [index,row] of p.trace){
        const e=lines[index]
        for(const o of row){
          if(level===0){
            metrics.windows+=o.windows.length
            if(o.door)metrics.doors++
            if(o.inferred)metrics.estimatedDoors++
          }
          if(o.door){
            const [l,r]=o.door,t=(o.x+(l+r)/2)*.01
            const {door}=f.units[0]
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
      for(const [k,l,r,a,d] of p.cross.bands){
        // Cross the ridges and both sides of every valley. These probes
        // include the overhang, where the occupancy mask has no wall.
        for(let u=l+.067;u<r-.03;u+=.337)for(let v=a+.074;v<d-.03;v+=.493){
          const X=ox+c*u-s*v,Z=oz+s*u+c*v,y=height(roofs,X-b.ox,Z-b.oz)
          const [left,centre,right]=p.cross.planes
          const g=centre.slice(5)
          let expected=k===0?left[0]+left[1]*u:k===2?right[0]+right[1]*u:
            Math.min(centre[0]+centre[1]*v,centre[2]+centre[3]*v)
          if(k===1)for(let t=0;t<g.length;t+=2)
            expected=Math.max(expected,g[t+1]-centre[4]*Math.abs(u-g[t]))
          assert(Math.abs(y-expected)<.006,'Street gap '+[p.id,k,u,v,y,expected])
          if(!p.cross.span||Math.abs(u-p.cross.span[0])>.245)
            assert(Math.abs(h(X,Z)+m.r[2]*.1-y)<.01,'Threshold surface drift')
          assert(Math.abs(height(now,X,Z)-expected)<.012,'Skyline gap '+[p.id,k,u,v])
          if(Math.min(u-l,r-u,v-a,d-v)>.034)
            assert(Math.abs(height(pack,X,Z)-expected)<.041,'Packed gap '+[p.id,k,u,v])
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
  const intact=structuredClone(original)
  applyBands(i,j,intact)
  assert.deepEqual(intact,page.plans.map(q=>q.r))
  for(const k of original.keys())for(const field of ['shape','height','roof']){
    const before=structuredClone(original)
    if(field==='shape')before[k][1][0]++
    if(field==='height')before[k][3]++
    if(field==='roof')before[k][12]=[100,0,13]
    const expected=structuredClone(before)
    applyBands(i,j,before)
    assert.deepEqual(before,expected)
  }
  for(const [x,z,target,fitted] of checks){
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
  assert.deepEqual(new Set(example.ids),address)
}
assert.equal(metrics.walls,10)
assert.equal(metrics.windows,14)
assert.equal(metrics.doors,5)
assert.equal(metrics.estimatedDoors,2)
console.log('Crossing roofs',metrics)
for(const [source,v] of Object.entries(errors))if(v.length){
  const hits=v.filter(Number.isFinite).sort((a,b)=>a-b),at=f=>hits[Math.floor(hits.length*f)]
  console.log(source,{count:v.length,hits:hits.length,median:at(.5),
    mean:hits.reduce((a,b)=>a+b)/hits.length,p90:at(.9)})
  if(source!=='old'&&source!=='shared'){
    assert.equal(hits.length,v.length)
    assert(at(.5)<.04&&at(.9)<.12)
  }
}
