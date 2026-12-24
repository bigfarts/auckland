// node test/architecture-stepped.mjs [--all | --mesh]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {withSeed} from '../src/mesh.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {pathBounds,hash} from '../src/auckland/world.js'
import {corners,edges,edgeLevel} from '../src/auckland/roofs.js'
import {steppedPages} from '../src/auckland/architecture-stepped-data.js'
import {steppedRows,storeySurvey,applyStoreys} from '../src/auckland/architecture-stepped-plan.js'
import {pitchStamp} from '../src/auckland/architecture-hips.js'
import {volumeSurvey} from '../src/auckland/architecture-band-plan.js'
import {dripMask} from '../src/auckland/architecture-dripline.js'
import {wingRoof} from '../src/auckland/architecture-wing-roof.js'
import {residence} from '../src/auckland/architecture-residence.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {oldEnvelopes} from '../src/auckland/architecture-recovery-far.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'

const mesh=process.argv.includes('--mesh')
const all=mesh||process.argv.includes('--all')
const live=district()
const ids=new Set()
const stats={pages:0,houses:0,restored:0,joints:0,triangles:0,walls:0,doors:0,bays:0,meshes:0,metal:0,tiles:0}
const raw=key=>gunzipSync(Buffer.from(readFileSync('Auckland-data/outlook/'+key+'.js','utf8').split('"')[3],'base64'))
const match=(x,y,z)=>[x,y,z].map(Math.fround).join(',')

function checkCover(s,r,group,shape){
  const lines=edges(shape)
  const footprint=group.sections.roofs.reduce((a,[[l,h,p,q]])=>a+(h-l)*(q-p),0)
  const surfaces=[]
  let area=0
  const roof=wingRoof({level:3,face(type,colour,a,b,c){
    assert([a,b,c].every(p=>p.every(Number.isFinite)))
    area+=Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))*.5
    surfaces.push([a,b,c])
  }},group,lines,r[5])
  assert(Math.abs(area-footprint)<.002,'roof coverage '+r[0])
  for(const [a,b,c] of surfaces){
    const x=(a[0]+b[0]+c[0])/3,z=(a[2]+b[2]+c[2])/3
    assert(Math.abs(roof(x,z)-(a[1]+b[1]+c[1])/3)<.003,'crossed plane '+r[0])
  }
  stats.triangles+=surfaces.length
  let joins=0
  roof.join({level:3,face(_,colour,a,b,c,d){
    assert(d[1]-a[1]>.16&&c[1]-b[1]>.16,'inverted roof joint '+r[0])
    joins++
  }},0)
  assert(joins>=group.sections.joints.length&&joins>0,'missing step '+r[0])
  stats.joints+=group.sections.joints.length
  for(const e of lines){
    assert(Math.abs(e.pieces.reduce((v,q)=>v+q.w,0)-e.w)<.001)
    for(const side of e.pieces){
      assert(edgeLevel(side,side.tier)-r[2]*.1>2.306)
      for(const f of [.113,.535,.844]){
        const x=side.x+(side.u-side.x)*f,z=side.z+(side.v-side.z)*f
        assert(Math.abs(side.tier(x,z)-roof(x,z))<.003,'open fascia '+r[0])
      }
      stats.walls++
    }
  }
  return surfaces
}

function checkAccess(m){
  const {world}=live
  live.area(m.x,m.z,138)
  function access(house){
    const f=frontage({region:world},house)
    const step=stepPlan(world,house,f)
    const door=q=>q&&[q.x,q.y,q.z,q.nx,q.nz,q.w]
    return [f.period,f.front.x,f.front.z,door(f.door),door(f.garage||f.wing?.garage),door(f.service),
      step&&[step.count,step.width,step.depth,step.run,step.rise,step.turn,step.y]]
  }
  // An unbound copy is exactly the old survey, including its original ridges.
  const before={...m,r:m.r.slice()}
  assert(!storeySurvey(before.r))
  const after=access(m)
  assert.deepEqual(after,access(before),'access changed '+m.id)
  if(after[3])stats.doors++
  if(after[4])stats.bays++
}

function geometry(m,shape,surfaces){
  const {r,x,z,id}=m
  for(const level of [0,1,2]){
    const b=new District(live.world,x-.01,z-.01,.02,level,1)
    const missing=new Set(surfaces.flat().map(([x,y,z])=>match(x-b.ox,y,z-b.oz)))
    withSeed(hash(x,z,id),()=>residence(b,m,shape,edges(shape),r[2]*.1,null,r[5]))
    let metal=0,tile=0
    for(const part of b.finish().parts){
      for(const a of [part.p,part.n,part.u,part.c])assert(a.every(Number.isFinite),'nonfinite '+id)
      assert(part.i.every(k=>k*3<part.p.length))
      if(part.id!=='panTiles'&&part.id!=='archIron')continue
      const pos=part.p
      for(let k=0;k<pos.length;k+=3)if(missing.delete(match(pos[k],pos[k+1],pos[k+2]))){
        if(part.id==='panTiles')tile++
        else metal++
      }
    }
    assert(!missing.size,'missing roof vertices '+[m.id,level,missing.size,metal,tile])
    assert(metal===0||tile===0)
    if(tile)stats.tiles++
    if(metal)stats.metal++
    stats.meshes++
  }
}

function skyline(s,span,city,n,used){
  const model=blocks([[s.i,s.j,[span.r]]])
  const p=city.position
  const expected=Array.from(model.position,(v,k)=>Math.round((v-(k%3===0?s.x+600:k%3===2?s.z+600:0))*32))
  let hits=0
  search:for(let j=p.indexOf(expected[0],3*n);j>=0;j=p.indexOf(expected[0],j+1)){
    if(j%3)continue
    for(let t=0;t<expected.length;t++)if(p[j+t]!==expected[t])continue search
    for(const k of model.index)assert(used[j/3+k])
    hits++
  }
  assert.equal(hits,1,'missing or duplicate active envelope '+span.r[0])
  assert(!used.subarray(span.first,span.end).includes(1),'obsolete triangles '+span.r[0])
}

for(const [idx,key] of Object.keys(steppedPages).entries()){
  if(!all&&idx%23)continue
  const s=live.get(key),{i,j}=s
  const table=steppedRows(i,j),rows=new Map(s.b.map(q=>[q[0],q]))
  const source=raw(key),offset=16+14*source.readUInt32LE(8)
  const n=source.readUInt32LE(offset),p=source.subarray(offset+8)
  const spans=new Map(oldEnvelopes(i,j,p,n).map(q=>[q.r[0],q]))
  const city=outlook(source).city,used=new Uint8Array(city.position.length/3)
  for(const k of city.index){assert(k<used.length);used[k]=1}
  let first=true
  for(const [id,q] of table){
    assert(id>0&&!ids.has(id))
    ids.add(id)
    const r=rows.get(id),span=spans.get(id)
    assert(r&&span,'absent '+id)
    const group=volumeSurvey(r)
    assert(group?.volumes)
    assert.equal(pitchStamp(r),q.stamp)
    assert(!dripMask({r,s,id}))
    assert.deepEqual(volumeSurvey(span.r)?.sections,group.sections)
    const shape=corners(r[1],s)
    assert.deepEqual(corners(span.r[1],s),shape)
    const surfaces=checkCover(s,r,group,shape)
    skyline(s,span,city,n,used)
    const m={s,r,id,...pathBounds(r[1],.1,s.x,s.z)}
    checkAccess(m)
    if(mesh)geometry(m,shape,surfaces)
    if(first){
      const stale=[1,2,3,4,6,7,8,9,10,11,12,13,14].map(k=>{
        const v=r.slice()
        if(k===1){v[1]=r[1].slice();v[1][0]++}
        else if(k<=8)v[k]++
        else v[k]=[313]
        return v
      })
      applyStoreys(i,j,stale)
      assert(!stale.some(storeySurvey))
      p[span.first]^=1
      assert(!oldEnvelopes(i,j,p,n)?.some(a=>a.r?.[0]===id))
      p[span.first]^=1
      first=false
    }
    if(r[7]===1)stats.restored++
    stats.houses++
  }
  stats.pages++
  if(process.env.VERBOSE&&!(stats.pages%50))console.error({...stats})
}
assert(stats.houses>0)
console.log(stats)
