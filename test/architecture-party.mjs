// Every registered terrace in the walking meshes, survey and packed outlook.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {footprint} from '../src/survey/geometry.js'
import {withSeed} from '../src/mesh.js'
import {pathBounds,hash,nearSegment} from '../src/auckland/world.js'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {residence} from '../src/auckland/architecture-residence.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {wingRoof} from '../src/auckland/architecture-wing-roof.js'
import {applyStoreys,storeySurvey} from '../src/auckland/architecture-stepped-plan.js'
import {straightPages} from '../src/auckland/architecture-straight-roof-data.js'
import {linkedPages} from '../src/auckland/architecture-link-roof-data.js'
import {partyPages} from '../src/auckland/architecture-party-data.js'
import {oldEnvelopes} from '../src/auckland/architecture-recovery-far.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'

const {get,area,world}=district()
const totals={rows:0,sections:0,meshes:0,stacks:0,transitions:0,links:0,straight:0}
const key=v=>v.map(Math.fround).join(',')
const face=points=>points.map(key).sort().join('|')

function entrance(m){
  const f=frontage({region:world},m),s=stepPlan(world,m,f)
  const door=q=>q&&[q.x,q.y,q.z,q.w,q.nx,q.nz]
  return [f.period,f.front.x,f.front.z,door(f.door),door(f.garage||f.wing?.garage),door(f.service),
    s&&[s.count,s.width,s.depth,s.run,s.rise,s.turn,s.y,s.l,s.r,s.canopy]]
}

function walking(m,plan,expected,roof){
  const {x,z,r,s,id}=m
  for(const level of [0,1,2]){
    const b=new District(world,x-.01,z-.01,.02,level,1)
    const missing=new Set(expected.map(t=>face(t.map(([x,y,z])=>[x-b.ox,y,z-b.oz]))))
    withSeed(hash(x,z,id),()=>residence(b,m,plan,edges(plan),r[2]*.1,null,r[5]))
    const {parts}=b.finish()
    for(const a of parts){
      for(const buf of [a.p,a.n,a.u,a.c])assert(buf.every(Number.isFinite))
      assert(a.i.every(k=>k*3<a.p.length))
      if(a.id!=='archIron'&&a.id!=='panTiles')continue
      for(let k=0;k<a.i.length;k+=3){
        const point=j=>Array.from(a.p.subarray(j*3,j*3+3))
        missing.delete(face([point(a.i[k]),point(a.i[k+1]),point(a.i[k+2])]))
      }
    }
    assert.equal(missing.size,0,'missing measured roof '+id+' level '+level)
    const {sections}=storeySurvey(r)
    if(level<2&&sections.splits&&!sections.storeys){
      const panes=parts.filter(a=>a.id==='housePane')
      for(const e of roof.sides){
        const {index}=e.tier
        const grade=r[2]*.1+sections.grade[index]
        let count=0
        for(const {p} of panes)for(let k=0;k<p.length;k+=3){
          const dx=p[k]+b.ox-e.cx,dz=p[k+2]+b.oz-e.cz
          const t=dx*e.nz-dz*e.nx
          if(Math.abs(t)>e.w*.5-.1||Math.abs(dx*e.nx+dz*e.nz)>.36)continue
          const head=e.tier(e.cx+e.nz*t,e.cz-e.nx*t)
          assert(p[k+1]<head,'window above roof '+id)
          if(p[k+1]>grade+3.28)count++
        }
        assert(count,'upper windows '+id+' part '+index+' level '+level)
      }
    }
    if(r[13]?.length){
      const [,u,v,,,h]=r[13],a=s.x+u*.1,c=s.z+v*.1,y=roof(a,c)
      let cap=false,flashing=0
      for(const {p} of parts)for(let k=0;k<p.length;k+=3){
        const x=b.ox+p[k],z=b.oz+p[k+2]
        if(Math.hypot(x-a,z-c)>.78)continue
        if(Math.abs(p[k+1]-y-h*.1)<.022)cap=true
        if(Math.abs(p[k+1]-roof(x,z)-.008)<.0001)flashing++
      }
      assert(cap&&(level===2||flashing>=4),'stack '+id+' level '+level)
    }
    totals.meshes++
  }
}

function check(m,group){
  const {s,r,id}=m
  const plan=corners(r[1],s),lines=edges(plan),caliper=openingHeight(m,lines)
  const surface=[]
  let covered=0,peak=-Infinity
  const roof=wingRoof({level:3,face(_,colour,a,b,c){
    const area=((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]))*.5
    assert(area>0,'backwards facet '+id)
    covered+=area
    peak=Math.max(peak,a[1],b[1],c[1])
    surface.push([a,b,c])
  }},group,lines,r[5])
  const footprintArea=lines.reduce((sum,e)=>sum+e.z*e.u-e.x*e.v,0)*.5
  assert(Math.abs(covered-footprintArea)<.0001,'roof area '+id)
  assert(Math.abs(footprint(r,s).height-peak+r[2]*.1)<.001)
  for(const [a,b,c] of surface){
    const [x,y,z]=a.map((u,k)=>(u+b[k]+c[k])/3)
    assert(Math.abs(roof(x,z)-y)<.001)
    assert(Math.abs(caliper(x,z)+r[2]*.1-y)<.001)
  }
  let span=0
  roof.join({face(_,colour,a,b,c,d){
    assert(d[1]-a[1]>=.0799&&c[1]-b[1]>=.0799)
    span+=Math.hypot(a[0]-b[0],a[2]-b[2])
  }},0)
  const {joints,grade}=group.sections
  const expected=joints.reduce((sum,[,,x,z,u,v])=>sum+Math.hypot(x-u,z-v)*.5,0)
  assert(Math.abs(span-expected)<.001,'step closure '+id)
  totals.transitions+=joints.length/2
  const {storeys,splits}=group.sections
  if(storeys){
    assert(storeys.every((count,k)=>count===2-k%2))
    totals.links+=storeys.filter(n=>n===1).length
  }
  if(splits&&!storeys){
    assert.equal(lines.length,4)
    const sides=Object.keys(splits).map(Number)
    assert.equal(sides.length,2)
    assert.equal(sides[1]-sides[0],2)
    const a=splits[sides[0]],b=splits[sides[1]].slice().reverse()
    for(const [j,[l,r,k]] of a.entries()){
      const [p,q,m]=b[j]
      assert(Math.abs(l+q-1)<1e-5&&Math.abs(r+p-1)<1e-5)
      assert.equal(k,m)
    }
    totals.straight+=grade.length
  }
  assert.equal(group.edge.length,lines.length)
  for(const [i,line] of lines.entries()){
    const parts=line.pieces
    assert.equal(parts.length,splits?.[i]?grade.length:1)
    assert(Math.abs(parts.reduce((w,e)=>w+e.w,0)-line.w)<1e-6)
    let u=line.x,v=line.z
    for(const e of parts){
      assert(e.w>0&&Math.hypot(e.x-u,e.z-v)<1e-6)
      u=e.u;v=e.v
      const h=e.tier,low=storeys?.[h.index]===1
      for(const t of [.043,.5,.914]){
        const x=e.x+t*(e.u-e.x),z=e.z+t*(e.v-e.z)
        assert(Math.abs(h(x,z)-roof(x,z))<.001)
        assert(h(x,z)-world.terrain(x,z)>(low?2.04:3.84))
        assert(h(x,z)-r[2]*.1-grade[h.index]>(low?2.11:4.44))
      }
    }
    assert(Math.hypot(line.u-u,line.v-v)<1e-6)
  }
  if(r[13]?.length){
    const [,u,v]=r[13],x=s.x+u*.1,z=s.z+v*.1
    const [ox,oz]=group.sections.base
    for(let j=0;j<24;j++){
      const a=j*Math.PI/12
      const [l,t]=roof.trimApron(x,z,x+.76*Math.cos(a),z+.76*Math.sin(a))
      for(const [,,A,B,C,D] of joints)if(nearSegment(x-ox,oz-z,A,B,C,D)<.8){
        const side=(x,z)=>(x-ox-A)*(D-B)-(oz-z-B)*(C-A)
        assert(side(l,t)*side(x,z)>0,'apron crosses party wall')
      }
    }
    totals.stacks++
  }
  walking(m,plan,surface,roof)
}

for(const table of [partyPages,linkedPages,straightPages])for(const [key,records] of Object.entries(table)){
  const s=get(key),{i,j}=s
  const raw=gunzipSync(Buffer.from(readFileSync('Auckland-data/outlook/'+key+'.js','utf8').split('"')[3],'base64'))
  const off=16+14*raw.readUInt32LE(8),n=raw.readUInt32LE(off),p=raw.subarray(off+8)
  const city=outlook(raw).city,used=new Uint8Array(city.position.length/3)
  for(const k of city.index)used[k]=1
  const spans=oldEnvelopes(i,j,p,n)
  for(const [id,,,,,plates] of records){
    const r=s.b.find(row=>row[0]===id),m={id,r,s,...pathBounds(r[1],.1,s.x,s.z)}
    const group=storeySurvey(r),span=spans.find(a=>a.r?.[0]===id)
    assert(group&&span)
    area(m.x,m.z,158)
    assert.deepEqual(entrance(m),entrance({...m,r:r.slice()}),'access changed '+id)
    check(m,group)
    assert.deepEqual(storeySurvey(span.r).sections,group.sections)
    const model=blocks([[i,j,[span.r]]])
    const xyz=Array.from(model.position,(v,k)=>Math.round((v-(k%3===0?s.x+600:k%3===2?s.z+600:0))*32))
    let hits=0
    scan:for(let k=city.position.indexOf(xyz[0],n*3);k>=0;k=city.position.indexOf(xyz[0],k+1)){
      if(k%3)continue
      for(let t=0;t<xyz.length;t++)if(xyz[t]!==city.position[k+t])continue scan
      for(const v of model.index)assert(used[k/3+v])
      hits++
    }
    assert.equal(hits,1,'packed replacement '+id)
    assert(!used.subarray(span.first,span.end).includes(1))
    p[span.first]^=1
    assert(!oldEnvelopes(i,j,p,n)?.some(a=>a.r?.[0]===id))
    p[span.first]^=1
    const stale=[1,2,3,4,6,7,8,9,10,11,12,13,14].map(k=>{
      const copy=r.slice()
      if(k===1){copy[k]=r[k].slice();copy[k][0]++}
      else if(k<=8)copy[k]++
      else copy[k]=[124]
      return copy
    })
    applyStoreys(i,j,stale)
    assert(!stale.some(storeySurvey))
    totals.rows++
    totals.sections+=plates.length
  }
}
assert(totals.sections&&totals.stacks&&totals.links&&totals.straight)
console.log(totals)
