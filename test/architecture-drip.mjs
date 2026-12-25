// node test/architecture-drip.mjs [--mesh] [--all] [--focus registrations.json]
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {insideArcade} from '../src/auckland/architecture-walk.js'
import {windowRuns} from '../src/auckland/architecture-openings.js'
import {wallBlocked} from '../src/auckland/architecture-opening-clearance.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {dripStrips} from '../src/auckland/architecture-drip-strips.js'
import {rimPoint} from '../src/auckland/architecture-lintels.js'
import {dripPages} from '../src/auckland/architecture-drip-data.js'
import {dripMask,dripRecord,joinReturns,innerWalls,serviceFree,dripInset} from '../src/auckland/architecture-dripline.js'
import {wallReturn,overhangWalk} from '../src/auckland/architecture-overhang.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {residence} from '../src/auckland/architecture-residence.js'
import {hash,pathBounds,within} from '../src/auckland/world.js'
import {withSeed} from '../src/mesh.js'
import {corners,edges,eaveCorners,openingHeight,eaveDrop,roof} from '../src/auckland/roofs.js'

const square=[[0,0],[0,6],[12,6],[12,0]],sides=edges(square)
const front=sides[2]
assert.equal(serviceFree(sides,{front},15),1)
assert.equal(serviceFree(sides,{front,wing:{front:sides[0]}},15),0)
assert.equal(serviceFree(sides,{front,court:true},15),0)
assert.equal(serviceFree(sides,{front,units:[1,2]},15),0)
assert.equal(innerWalls(sides,32),undefined)
assert.equal(innerWalls(edges([[0,0],[0,8],[3,12],[7,0]]),1),undefined)
assert.deepEqual(innerWalls(sides,1).outline,[[dripInset,0],[dripInset,6],[12,6],[12,0]])
assert.deepEqual(square,[[0,0],[0,6],[12,6],[12,0]])

// Fittings may use the gap under their own eave, but stop at the
// inner wall, a short return or any neighbouring property.
const site={id:1,path:innerWalls(sides,1).path}
const fence={blocked:(x,z,r,include)=>!include||include({id:1})||z<1&&include({id:2})}
const wall={wallSite:site}
assert(wallBlocked(fence,{},.09,1.2,.055))
assert(!wallBlocked(fence,wall,.09,1.2,.055))
assert(wallBlocked(fence,wall,.09,.9,.055))
assert(wallBlocked(fence,wall,.205,1.2,.055))
assert(wallBlocked(fence,wall,2,1.2,.055))

const all=process.argv.includes('--all'),mesh=process.argv.includes('--mesh')
const focus=process.argv.indexOf('--focus')
const targeted=focus<0?null:JSON.parse(readFileSync(process.argv[focus+1]))
const measured=targeted?.filter(q=>q[5])
// By default focus on explicitly measured projections. Supplementary
// runs can request every selected face, including lip-only estimates.
const complete=process.argv.includes('--complete-focus')
if(complete)assert(targeted,'--complete-focus needs --focus registrations.json')
const selected=complete?targeted:measured
const examples=new Set(selected?.map(q=>q[1]))
const selectedFaces=new Map()
if(complete)for(const [key,id,j,,depth,cover] of selected){
  if(!selectedFaces.has(id))selectedFaces.set(id,[])
  selectedFaces.get(id).push({key,j,depth,cover})
}
const pages=[...new Set(selected?selected.map(q=>q[0]):[...Object.keys(dripPages),...Object.keys(dripStrips)])]
const stats={pages:0,plans:0,lines:0,meshes:0,thresholds:0,garages:0,walk:0,footings:0,pipes:0,measured:0,priorGrid:0}
const {area,get,world}=district()
const same=(a,b)=>a.x===b.x&&a.z===b.z&&a.u===b.u&&a.v===b.v

// Require a real worker triangle where the translated wall meets
// the grade, including foundations on steep and piled sites.
function supports(b,parts,e){
  const x=e.cx+.083*e.nz,z=e.cz-.083*e.nx
  const p=new Vector3(x+.41*e.nx-b.ox,b.ground(x,z)+.153,z+.41*e.nz-b.oz)
  const ray=new Ray(p,new Vector3(-e.nx,0,-e.nz))
  const a=new Vector3(),d=new Vector3(),c=new Vector3(),hit=new Vector3()
  for(const {p,i} of parts)for(let j=0;j<i.length;j+=3){
    a.fromArray(p,i[j]*3)
    d.fromArray(p,i[j+1]*3)
    c.fromArray(p,i[j+2]*3)
    if(ray.intersectTriangle(a,d,c,false,hit)&&Math.abs(ray.origin.distanceTo(hit)-.41)<.19)return true
  }
  return false
}

function building(m,detail,moved=[]){
  const {s,r}=m
  const path=corners(r[1],s),lines=edges(path)
  const b=new District(world,m.x-.02,m.z-.02,.04,detail,1)
  const layout=frontage(b,m,lines)
  const boundary=[layout.front,layout.wing?.front].filter(Boolean)
  const threshold=new Map()
  const hits=new Set()
  const at=b.at
  b.at=function(x,y,z,yaw,fn,...extra){
    const shifted=moved.find(e=>e.cx===x&&e.cz===z&&e.yaw===yaw&&y===r[2]*.1)
    if(shifted){
      if(hits.has(shifted))stats.pipes++
      hits.add(shifted)
    }
    const side=boundary.findIndex(e=>e.cx===x&&e.cz===z&&e.yaw===yaw&&y===r[2]*.1)
    // finishSpouting can reuse the transform later for a downpipe
    // whose position depends on which neighbouring run gets the corner.
    if(side<0||threshold.has(side))return at.call(this,x,y,z,yaw,fn,...extra)
    // Capture all emitted surfaces inside the locked entrance and
    // garage transforms. Compare in world space, offset-free.
    const starts=new Map([...this.batches].map(([id,q])=>[id,q.p.length/3]))
    at.call(this,x,y,z,yaw,fn,...extra)
    const samples=new Map()
    for(const [id,q] of this.batches){
      const i=starts.get(id)||0
      if(q.p.length>3*i)samples.set(id,[q.p.slice(i*3),q.n.slice(i*3),q.u.slice(i*2),q.c.slice(i*3)])
    }
    threshold.set(side,samples)
  }
  withSeed(hash(m.x,m.z,m.id),()=>residence(b,m,path,lines,r[2]*.1,null,r[5]))
  const built=b.finish()
  for(const {p,n,u,c,i} of built.parts){
    assert(p.every(Number.isFinite)&&n.every(Number.isFinite)&&u.every(Number.isFinite)&&c.every(Number.isFinite))
    assert(i.every(k=>k<p.length/3))
  }
  assert.equal(hits.size,moved.length)
  for(const e of moved){
    assert(supports(b,built.parts,e),'foundation '+m.id+' level '+detail)
    stats.footings++
  }
  assert.equal(threshold.size,boundary.length)
  stats.meshes++
  return threshold
}

function compare(m,lines,mask){
  const {s,r,id}=m
  const f=frontage({region:world},m,lines)
  const plan=wallReturn(m,world,lines,f)
  assert(plan,'protected '+id)
  assert.equal(serviceFree(lines,f,mask),mask)
  const stale=r.slice()
  stale[1]=r[1].slice()
  stale[1][0]++
  assert.equal(dripMask({...m,r:stale}),0)
  for(const key of [3,4,6,7,8,9,10,11,12,13,14]){
    const changed=r.slice()
    changed[key]=key>9?[1]:key===9?'different use':r[key]+1
    assert.equal(dripMask({...m,r:changed}),0)
  }
  const active=plan.sides,detail=dripRecord(m).detail
  if(complete){
    // An earlier grid estimate can coexist with a new observation
    // elsewhere on the same house. Check the old mask independently.
    const key=s.i+'_'+s.j,strip=dripStrips[key]
    let grid
    try{
      delete dripStrips[key]
      grid=dripMask({...m,s:{...s}})
    }finally{if(strip)dripStrips[key]=strip}
    const requested=selectedFaces.get(id).reduce((bits,q)=>bits|1<<q.j,0)
    assert.equal(mask,grid|requested,'active edges '+id)
    for(const [j] of lines.entries())if((grid&~requested)&1<<j){
      assert.equal(detail[j],undefined,'unexpected revision '+id+' '+j)
      stats.priorGrid++
    }
  }
  if(complete)for(const q of selectedFaces.get(id)){
    assert.equal(s.i+'_'+s.j,q.key)
    assert(mask&1<<q.j,'registered wall '+id+' '+q.j)
    assert(Math.abs(detail[q.j].depth-q.depth)<1e-7)
    assert(Math.abs((detail[q.j].cover??0)-(q.cover??0))<1e-7)
  }
  const first=lines.findIndex((_,i)=>mask&1<<i)
  assert.equal(serviceFree(lines,{front:lines[first]},1<<first),0)
  for(const e of [f.front,f.wing?.front])if(e)assert(active.some(q=>same(e,q)))
  if(f.door){
    const steps=stepPlan(world,m,f)
    if(steps)stats.thresholds++
  }
  if(f.garage||f.wing?.garage)stats.garages++
  const prior=openingHeight(m,lines)
  const outline=lines.map(e=>[e.x,e.z])
  const low=r[2]*.1
  let covered=0
  const section=(a,b,c)=>Math.abs((b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]))
  const stub={level:3,face(kind,tint,a,b,c,d){
    covered+=section(a,b,c)+(d?section(a,c,d):0)
    for(const p of d?[a,b,c,d]:[a,b,c])assert(Math.abs(p[1]-prior(p[0],p[2]))<.001)
  }}
  const skin=roof(stub,plan.outline,[],active,r[3]*.1,r[4]*.1,r[8],r[5],false,'roof',
    r[12],outline,eaveDrop(r),null,lines)
  if(detail?.some(q=>q?.cover)){
    for(const standard of [.209,.366,.508,.576]){
      eaveCorners(active)
      joinReturns(active,standard)
      for(let i=0;i<active.length;i++){
        const a=active[i],e=active[(i+1)%active.length]
        if(!a.coverDepth&&!e.coverDepth)continue
        const p=rimPoint(a,skin,a.coverDepth??standard,1,true)
        const q=rimPoint(e,skin,e.coverDepth??standard,0,true)
        assert(Math.hypot(p.u-q.u,p.v-q.v,p.outer-q.outer)<1e-6,'open fascia '+id)
      }
    }
  }
  const expected=Math.abs(active.reduce((total,e)=>total+e.x*e.v-e.u*e.z,0))
  assert(Math.abs(covered-expected)<.035,'open surface '+id)
  for(let j=0;j<lines.length;j++){
    const a=lines[j],e=active[j],moved=mask&1<<j
    const distance=(e.cx-a.cx)*a.nx+(e.cz-a.cz)*a.nz
    const depth=detail?.[j]?.depth??dripInset
    if(e.coverDepth)stats.measured++
    assert(Math.abs(distance+(moved?depth:0))<.0001)
    if(!moved)continue
    stats.lines++
    // Shrinking a return can change the usable width. All other
    // window choices should match the same span at the original wall.
    const runs=wall=>windowRuns(id,'modern',wall,null,null,false)
    // The original coordinates of translated plans are already on
    // the edge. Build an independent reference without nested seeds.
    const {cx,cz}=a.seedEdge??a
    const source={cx,cz,w:e.w}
    assert.deepEqual(runs({...e,surveyEdge:a}),runs(source),'room pattern '+id)
    if(complete){
      const origin={cx:a.cx+2.3,cz:a.cz-1.2}
      assert.deepEqual(runs({...e,surveyEdge:{...a,seedEdge:origin}}),runs({...origin,w:e.w}))
      for(const band of runs({...e,surveyEdge:a}))for(const win of band.windows)
        assert(Math.abs(win.t)+win.w*.5<e.w*.5,'opening at corner '+id)
    }
    assert(within(r[1],e.cx-s.x,e.cz-s.z,.1))
    for(const t of [0,.25,.5,.75,1,...skin.bends(e)]){
      const x=e.x+t*(e.u-e.x),z=e.z+t*(e.v-e.z)
      assert(Math.abs(skin(x,z)-prior(x,z))<.00001)
      assert(low+skin(x,z)-world.terrain(x,z)>2.32,'air gap '+id)
    }
    const test=d=>overhangWalk(m,a.cx+d*a.nx,a.cz+d*a.nz,.22,world)
    for(const offset of [-.014,.221,.364,.432]){
      const d=offset-depth,x=a.cx+d*a.nx,z=a.cz+d*a.nz
      assert.equal(test(d),offset>.389,'wall clearance '+id)
      if(mesh){
        const hit=world.blocked(x,z,.22,q=>!insideArcade(q,x,z,.22,world))
        assert.equal(hit,offset<.389,'walk path '+id+' '+d)
      }
      stats.walk++
    }
  }
  if(mesh){
    const baseline={...m,s:{...s}}
    const key=s.i+'_'+s.j,saved=dripPages[key]
    const supplement=dripStrips[key]
    try{
      delete dripPages[key]
      delete dripStrips[key]
      assert.equal(dripMask(baseline),0)
    }finally{
      if(saved)dripPages[key]=saved
      if(supplement)dripStrips[key]=supplement
    }
    for(const level of [0,1,2]){
      const previous=building(baseline,level)
      const current=building(m,level,active.filter((_,j)=>mask&1<<j))
      assert.equal(current.size,previous.size)
      for(const [edge,before] of previous){
        const after=current.get(edge)
        assert.equal(after.size,before.size,'entrance material '+id)
        for(const [material,columns] of before){
          const now=after.get(material)
          assert(now,material+' '+id)
          for(const [index,samples] of columns.entries()){
            const column=now[index]
            assert.equal(column.length,samples.length,'entrance samples '+id+' level '+level)
            assert(samples.every((v,k)=>Math.abs(v-column[k])<1e-6),'entrance geometry '+id+' level '+level)
          }
        }
      }
    }
  }
  stats.plans++
}

for(const [i,key] of pages.entries()){
  if(!all&&!measured&&i%Math.max(1,Math.floor(pages.length/21)))continue
  const s=get(key)
  area(s.x+600,s.z+600,750)
  let count=0
  for(const r of s.b){
    if(measured&&!examples.has(r[0]))continue
    const m={s,r,id:r[0],...pathBounds(r[1],.1,s.x,s.z)}
    const mask=dripMask(m)
    if(!mask)continue
    compare(m,edges(corners(r[1],s)),mask)
    if(++count>=6&&!all&&!measured)break
  }
  assert(count>0,'missing page '+key)
  stats.pages++
}
assert(stats.plans&&stats.lines>=stats.plans&&stats.walk===4*stats.lines)
if(mesh)assert(stats.pipes&&stats.footings===3*stats.lines)
if(measured)assert.equal(stats.measured,measured.length)
if(complete){
  assert.equal(stats.plans,examples.size)
  assert.equal(stats.lines,targeted.length+stats.priorGrid)
}
console.log(stats)
