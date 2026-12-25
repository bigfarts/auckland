// node test/architecture-stepped.mjs [--all | --mesh]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {footprint} from '../src/survey/geometry.js'
import {withSeed} from '../src/mesh.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {pathBounds,hash,nearSegment} from '../src/auckland/world.js'
import {corners,edges,edgeLevel} from '../src/auckland/roofs.js'
import {gradedPages} from '../src/auckland/architecture-graded-data.js'
import {asymmetricPages} from '../src/auckland/architecture-asymmetric-data.js'
import {offsetPage} from '../src/auckland/architecture-infill.js'
import {elevatedPages} from '../src/auckland/architecture-upper-data.js'
import {steppedPages} from '../src/auckland/architecture-stepped-data.js'
import {steppedRows,storeySurvey,applyStoreys} from '../src/auckland/architecture-stepped-plan.js'
import {pitchStamp} from '../src/auckland/architecture-hips.js'
import {volumeSurvey} from '../src/auckland/architecture-band-plan.js'
import {dripMask} from '../src/auckland/architecture-dripline.js'
import {steppedWalls} from '../src/auckland/architecture-stepped-wall.js'
import {wingRoof} from '../src/auckland/architecture-wing-roof.js'
import {finishes,residence} from '../src/auckland/architecture-residence.js'
import {appearanceFor} from '../src/auckland/architecture-appearance.js'
import {frontage,housePeriod} from '../src/auckland/architecture-front.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {oldEnvelopes} from '../src/auckland/architecture-recovery-far.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'

const mesh=process.argv.includes('--mesh')
const all=mesh||process.argv.includes('--all')
const live=district()
const ids=new Set()
const stats={shortRooms:0,shortFronts:0,stacks:0,shortSteps:0,pages:0,houses:0,restored:0,joints:0,triangles:0,walls:0,doors:0,bays:0,meshes:0,metal:0,tiles:0,lights:0,lit:0}
const raw=key=>gunzipSync(Buffer.from(readFileSync('Auckland-data/outlook/'+key+'.js','utf8').split('"')[3],'base64'))
const covering={sheetOnly:0,mixed:0}
const match=(x,y,z)=>[x,y,z].map(Math.fround).join(',')

// An oblique wall with a different break on each side of the room.
// No glass on a blind return. Clipped board faces must cover exactly
// the area between the lower and upper pitches at both walking levels.
function clippedWall(){
  const row=[[-3,2.81,6.03],[-1.3,3.32,6.37],[1,3.021,6.83],[3,2.761,5.91]]
  const p={id:15,material:'siding',body:0xaca092,trim:0x563e3a,salt:4}
  const roof={join(b,col,visit){
    const at=(q,k)=>[q[0]*.8,q[k],q[0]*.6]
    for(let k=1;k<row.length;k++){
      const a=row[k-1],d=row[k]
      visit(at(a,1),at(d,1),at(a,2),at(d,2),d[0]-a[0],p.trim)
    }
  }}
  let area=0
  for(let k=1;k<row.length;k++){
    const [x,a,c]=row[k-1],[u,d,g]=row[k]
    area+=(u-x)*((c-a)+(g-d))*.5
  }
  for(const level of [0,1]){
    const b=new District(live.world,0,0,.2,level,1)
    steppedWalls(b,p,0,roof,{nx:.6,nz:-.8},.3)
    const {i,p:v}=b.batches.get('siding')
    assert(!b.batches.has('housePane'))
    assert.equal(v.some((x,k)=>k%3===0&&v[k+2]*.8-x*.6>.01),level===0)
    let sum=0
    for(let k=0;k<i.length;k+=3){
      const [a,d,g]=i.slice(k,k+3).map(t=>t*3)
      const dx=t=>.8*(v[t]-v[a])+.6*(v[t+2]-v[a+2])
      sum+=.5*(dx(d)*(v[g+1]-v[a+1])-dx(g)*(v[d+1]-v[a+1]))
    }
    assert(Math.abs(sum-area)<1e-5,'cladding coverage')
  }
}
clippedWall()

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
  const walls=[]
  roof.join({level:3,face(_,colour,a,b,c,d){
    assert(d[1]-a[1]>.16&&c[1]-b[1]>.16,'inverted roof joint '+r[0])
    walls.push([a,b,c,d])
  }},0)
  assert(walls.length>=group.sections.joints.length&&walls.length>0,'missing step '+r[0])
  stats.joints+=group.sections.joints.length
  const fronts=[]
  for(const e of lines){
    const low=Math.min(...e.pieces.map(d=>edgeLevel(d,d.tier)))
    assert(Math.abs(e.pieces.reduce((v,q)=>v+q.w,0)-e.w)<.001)
    for(const side of e.pieces){
      const top=edgeLevel(side,side.tier)
      if(group.graded){
        const n=Math.ceil(side.w/.5)
        const positions=Array.from({length:n+1},(_,k)=>k/n)
        for(const t of [...positions,...side.tier.bends(side)]){
          const x=side.x+(side.u-side.x)*t,z=side.z+(side.v-side.z)*t
          assert(side.tier(x,z)-live.world.terrain(x,z)>=2.03,'grade clearance '+r[0])
        }
      }else assert(top-r[2]*.1>2.306)
      if(top-low>1.61&&top-low<=2)fronts.push([
        [side.x,low,side.z],[side.u,low,side.v],[side.u,top,side.v],[side.x,top,side.z]
      ])
      for(const f of [.113,.535,.844]){
        const x=side.x+(side.u-side.x)*f,z=side.z+(side.v-side.z)*f
        assert(Math.abs(side.tier(x,z)-roof(x,z))<.003,'open fascia '+r[0])
      }
      stats.walls++
    }
  }
  if(r[13]?.length){
    const x=s.x+.1*r[13][1],z=s.z+.1*r[13][2]
    const {base:[ox,oz,c,a],joints}=group.sections
    const u=c*(x-ox)+a*(z-oz),v=a*(x-ox)-c*(z-oz)
    for(const [,,l,p,h,q] of joints)assert(nearSegment(u,v,l,p,h,q)>=.94)
    for(const e of lines)assert(nearSegment(x,z,e.x,e.z,e.u,e.v)>=.94)
    stats.stacks++
  }
  return {surfaces,walls,roof,fronts}
}

function checkAccess(m){
  const {world}=live
  live.area(m.x,m.z,138)
  function access(house){
    const f=frontage({region:world},house)
    const step=stepPlan(world,house,f)
    const door=q=>q&&[q.x,q.y,q.z,q.nx,q.nz,q.w]
    return [f.period,f.front.x,f.front.z,door(f.door),door(f.garage||f.wing?.garage),door(f.service),
      step&&[step.count,step.width,step.depth,step.run,step.rise,step.turn,step.y,step.l,step.r,step.canopy]]
  }
  // An unbound copy is exactly the old survey, including its original ridges.
  const before={...m,r:m.r.slice()}
  assert(!storeySurvey(before.r))
  const after=access(m)
  assert.deepEqual(after,access(before),'access changed '+m.id)
  if(after[3])stats.doors++
  if(after[4])stats.bays++
}

// Inspect actual glass in the measured step plane. Window cutouts must
// survive the coarser walking mesh as well as the detailed weatherboards.
function upperRooms(b,walls,id){
  const pane=b.batches.get('housePane'),rooms=new Set()
  if(!pane)return []
  for(let k=0;k<pane.p.length;k+=12){
    const {p,n,u}=pane
    const x=b.ox+(p[k]+p[k+6])*.5,y=(p[k+1]+p[k+7])*.5,z=b.oz+(p[k+2]+p[k+8])*.5
    for(const [a,d,r,l] of walls){
      const w=Math.hypot(d[0]-a[0],d[2]-a[2]),nx=(a[2]-d[2])/w,nz=(d[0]-a[0])/w
      const depth=(x-a[0])*nx+(z-a[2])*nz
      const t=((x-a[0])*nz-(z-a[2])*nx)/w
      if(depth>-.022||depth<-.32||t<0||t>1||n[k]*nx+n[k+2]*nz<.97)continue
      const foot=a[1]+(d[1]-a[1])*t,head=l[1]+(r[1]-l[1])*t
      if(y<=foot||y>=head)continue
      assert(Math.min(y-foot,head-y)>.21,'glass intersects cap '+id)
      rooms.add(Math.floor(u[k*2/3]/2)%16384)
      for(const material of ['homeBrick','siding','archBlock','batten','rock','plaster']){
        const face=b.batches.get(material)
        if(!face)continue
        const project=i=>{
          const j=3*face.i[i],X=face.p[j]+b.ox-x,Z=face.p[j+2]+b.oz-z
          return [X*nz-Z*nx,face.p[j+1]-y,X*nx+Z*nz+depth]
        }
        const turn=(u,v)=>u[0]*v[1]-u[1]*v[0]
        for(let j=0;j<face.i.length;j+=3){
          const a=project(j)
          if(Math.abs(a[2])>.038)continue
          const d=project(j+1),h=project(j+2)
          if(Math.max(Math.abs(d[2]),Math.abs(h[2]))>.038)continue
          const cut=[turn(a,d),turn(d,h),turn(h,a)]
          assert(Math.min(...cut)<-1e-7||Math.max(...cut)<1e-7,'sealed opening '+[id,material])
        }
      }
      break
    }
  }
  return [...rooms].sort()
}

// Verify the shaft and the central point of the folded flashing on
// the actual roof plane, including when the shaft sits on a lower part.
function inspectStack(m,b,parts,roof){
  const [,i,j,,,height]=m.r[13]
  const x=m.s.x+i*.1,z=m.s.z+j*.1,y=roof(x,z)
  let cap=false,boot=false
  for(const {p} of parts)for(let k=0;k<p.length;k+=3){
    const dx=p[k]+b.ox-x,dz=p[k+2]+b.oz-z
    if(Math.abs(dx)>.56||Math.abs(dz)>.56)continue
    const h=p[k+1]-y
    if(Math.abs(h-height*.1)<.023)cap=true
    if(Math.hypot(dx,dz)<.001&&Math.abs(h-.027)<.001)boot=true
  }
  assert(cap,'missing stack '+[m.id,b.level])
  if(b.level<2)assert(boot,'missing flashing '+[m.id,b.level])
}

function geometry(m,shape,{surfaces,walls,roof,fronts}){
  let rooms,lights
  const {r,x,z,id}=m
  const finish=withSeed(hash(x,z,id),()=>finishes(m,housePeriod(null,m),r[5]))
  const skin=finish.skin==='panTiles'?'panTiles':'archIron'
  // Recover the rise/run from the final clipped faces and verify all
  // three actual worker batches, including UV pitch on the low parts.
  const expected=surfaces.map(([a,d,t])=>{
    const [u,v,w]=d.map((n,k)=>n-a[k]),[l,h,r]=t.map((n,k)=>n-a[k])
    const fall=Math.hypot(v*r-w*h,u*h-l*v)/Math.abs(u*r-w*l)
    if(skin==='panTiles'&&fall<.17-1e-7&&!appearanceFor(id,fall)?.cover)return 'archIron'
    return skin
  })
  if(skin==='panTiles'&&expected.includes('archIron')){
    if(expected.includes('panTiles'))covering.mixed++
    else covering.sheetOnly++
  }
  for(const level of [0,1,2]){
    const b=new District(live.world,x-.01,z-.01,.02,level,1)
    const missing=new Map(surfaces.map((face,i)=>[
      face.map(([x,y,z])=>match(x-b.ox,y,z-b.oz)).sort().join('|'),expected[i]
    ]))
    withSeed(hash(x,z,id),()=>residence(b,m,shape,edges(shape),r[2]*.1,null,r[5]))
    if(level===0){
      rooms=upperRooms(b,walls,id)
      lights=upperRooms(b,fronts,id)
      stats.shortRooms+=lights.length
      if(lights.length)stats.shortFronts++
      if(id===4105704)assert(lights.length,'blank short upper wall')
      if(id===4018350)assert(rooms.length,'blank corner overlooking side street')
      if(rooms.length)stats.lit++
      stats.lights+=rooms.length
      if(id===3720826)assert(rooms.length,'blank upper wall over garage')
    }else if(level===1){
      assert.deepEqual(upperRooms(b,walls,id),rooms,'missing upper room '+id)
      assert.deepEqual(upperRooms(b,fronts,id),lights,'missing short light '+id)
    }
    let metal=0,tile=0
    const {parts}=b.finish()
    if(r[13]?.length)inspectStack(m,b,parts,roof)
    for(const part of parts){
      for(const a of [part.p,part.n,part.u,part.c])assert(a.every(Number.isFinite),'nonfinite '+id)
      assert(part.i.every(k=>k*3<part.p.length))
      if(part.id!=='panTiles'&&part.id!=='archIron')continue
      const {p,i,u}=part
      for(let k=0;k<i.length;k+=3){
        const [a,d,t]=[i[k],i[k+1],i[k+2]]
        const key=[a,d,t].map(j=>match(p[3*j],p[3*j+1],p[3*j+2])).sort().join('|')
        if(!missing.has(key))continue
        assert.equal(part.id,missing.get(key),'roof finish '+id)
        const base=Math.hypot(...[0,1,2].map(j=>p[3*a+j]-p[3*d+j]))
        const uv=Math.hypot(u[2*a]-u[2*d],u[2*a+1]-u[2*d+1])
        assert(Math.abs(base-uv*(part.id==='panTiles'?1:.615))<.00004,'roof scale '+id)
        missing.delete(key)
        if(part.id==='panTiles')tile++
        else metal++
      }
    }
    assert(!missing.size,'missing roof vertices '+[m.id,level,missing.size,metal,tile])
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

for(const [idx,key] of Object.keys({...steppedPages,...elevatedPages,...asymmetricPages,...gradedPages}).entries()){
  if(!all&&idx%23)continue
  const s=live.get(key),{i,j}=s
  const table=steppedRows(i,j),rows=new Map(s.b.map(q=>[q[0],q]))
  const count=page=>page?steppedRows(i,j,page).size:0
  assert.equal(table.size,count(steppedPages[key])+count(elevatedPages[key])+count(asymmetricPages[key])+count(gradedPages[key]))
  const source=raw(key),offset=16+14*source.readUInt32LE(8)
  const n=source.readUInt32LE(offset),p=source.subarray(offset+8)
  const spans=new Map(oldEnvelopes(i,j,p,n).map(q=>[q.r[0],q]))
  const city=outlook(source).city,used=new Uint8Array(city.position.length/3)
  for(const k of city.index){assert(k<used.length);used[k]=1}
  let first=true
  for(const [id,q] of table){
    assert(id>0&&!ids.has(id))
    assert(!offsetPage(i,j)?.byId.has(id))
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
    if(group.graded)live.area(...shape[0],138)
    const surfaces=checkCover(s,r,group,shape)
    const crest=Math.max(...surfaces.surfaces.flat().map(p=>p[1]))-r[2]*.1
    assert(Math.abs(footprint(r,s).height-crest)<.001,'atlas height '+id)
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
    if(group.shortStep)stats.shortSteps++
    if(r[7]===1)stats.restored++
    stats.houses++
  }
  stats.pages++
  if(process.env.VERBOSE&&!(stats.pages%50))console.error({...stats})
}
assert(stats.houses>0)
if(mesh)console.log(covering)
console.log(stats)
