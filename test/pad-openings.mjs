// Check every released opening in each of the three mesh tiers.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {accessFinish,finishFor} from '../src/auckland/access-surface.js'
import {boundaryRuns,frontageFixtures} from '../src/auckland/streetscape-fronts.js'
import {hedgerows} from '../src/auckland/streetscape-lots.js'
import {originalLayout,driveClearance} from './pad-clearance.mjs'
import {padOpening} from '../src/auckland/architecture-pad-openings.js'
import {edges,corners} from '../src/auckland/roofs.js'
import entries from '../src/auckland/architecture-entry-bays.js'
import widths from '../src/auckland/architecture-width-data.js'

const read=k=>JSON.parse(readFileSync(new URL(k,import.meta.url)))
const pages=read('./pad-pages.json')
const review=new Map(read('../scripts/auckland/pad-review.json').map(q=>[q.id,q]))
const {world,get}=district(),seen=new Set()
const totals={house:0,shed:0,narrow:0,wide:0,move:0,checks:0}
const residuals=[0,0,0,0]

function guard(m,f,record){
  const lines=edges(corners(m.r[1],m.s))
  function retained(shell=m,change={},w=world){
    const trial={...f,...change}
    const g=trial.garage
    padOpening(w,shell,trial,lines)
    assert.equal(trial.garage,g,'superseded opening')
  }
  const r=m.r.slice()
  r[1]=m.r[1].slice()
  r[1][0]++
  retained({...m,r})
  retained(m,{garage:{...f.garage,t:f.garage.t+.06}})
  retained(m,{garage:{...f.garage,w:f.garage.w+.08}})
  retained(m,{approach:{drive:true}})
  retained(m,{}, {roadAt:()=>({road:{k:21}})})
  if(f.door){
    retained(m,{garage:{...f.garage,inferred:false}})
    retained(m,{door:{...f.door,t:f.door.t+.12}})
  }
  assert(!entries.has(m.id))
  try{
    entries.set(m.id,[record[0]])
    retained()
  }finally{entries.delete(m.id)}
}

function neighbours(p){
  const b=new District(world,p.ax-15,p.az-15,30,0,1)
  const hedges=hedgerows(b,10),materials=new Set()
  for(const panel of boundaryRuns(b,10))materials.add(panel.kind+' '+panel.height)
  return {hedges,materials,fixtures:frontageFixtures(b,10)}
}

function pavement(initial,p,q){
  assert.deepEqual(p.priorPad,initial)
  const finish=finishFor(p)
  assert.equal(finish.seed,finishFor(initial).seed)
  assert.equal(finish.kind,q.sealed?4:0)
  assert.equal(finish.strips,!!q.grass)
  assert.equal(p.padInk,q.sealed?0:Math.min(22,Math.max(0,Math.round(.3*(187-q.light)))))
  for(const close of [true,false]){
    const fills=[],strokes=[]
    accessFinish({
      save(){},restore(){},transform(){},setLineDash(){},beginPath(){},
      moveTo(){},lineTo(){},bezierCurveTo(){},
      fillRect(...args){fills.push([this.fillStyle,...args])},
      stroke(){strokes.push(this.strokeStyle)}
    },p,close)
    const blue=q.sealed?48:8
    assert.equal(fills[0][0],'rgb('+p.padInk+',219,'+blue+')')
    assert.equal(fills.length,q.grass?2:1)
    if(q.grass){
      const [a,b,w,t]=q.grass
      assert.equal(fills[1][0],'#002000')
      ;[t-w*.5,a,w,b-a].forEach((v,k)=>assert(Math.abs(v-fills[1][k+1])<.001))
      assert(Math.abs(t)+w*.5<p.half-.6)
    }
    assert.equal(strokes.includes('rgb(44,219,'+blue+')'),close&&!q.grass&&!q.sealed)
  }
}

function error(old,p,edge){
  const [d,l,r]=edge
  const {x,z,nx,nz}=old
  const a=(p.ax-x)*nz-(p.az-z)*nx,b=(p.bx-x)*nz-(p.bz-z)*nx
  const c=(p.ax-x)*nx+(p.az-z)*nz,e=(p.bx-x)*nx+(p.bz-z)*nz
  assert(e>d&&d>c)
  const s=a+(b-a)*(d-c)/(e-c),h=p.half*Math.hypot(b-a,e-c)/(e-c)
  return [Math.abs((l+r)*.5-s),(Math.abs(l-s+h)+Math.abs(r-s-h))*.5]
}

for(const [key,ids]of Object.entries(pages)){
  const active=new Map()
  for(const id of ids){
    const stamp=review.get(id)
    assert(stamp&&stamp.key===key&&stamp.stamp===widths.get(id)?.[0])
    assert(!seen.has(id))
    active.set(id,widths.get(id))
    widths.delete(id)
  }
  const s=get(key)
  world.tiles.clear()
  world.tiles.set(key,s)
  const houses=()=>world.houses(s.x+600,s.z+600,600)
  const before=new Map()
  for(const m of houses()){
    if(!active.has(m.id))continue
    const snap=originalLayout(world,m)
    if(typeof snap==='string')assert.fail(m.id+' old '+snap)
    assert.equal(snap.stamp,active.get(m.id)[0])
    before.set(m.id,{snap,m,scene:neighbours(snap.q.drive)})
  }
  for(const [id,q]of active)widths.set(id,q)
  for(const {snap,m}of before.values())guard(m,snap.f,active.get(m.id))
  world.tiles.set(key,{...s,houses:undefined,houseMasks:undefined,lots:undefined})
  for(const m of houses()){
    if(!active.has(m.id))continue
    const {snap,scene}=before.get(m.id)
    const after=driveClearance(world,m,snap,active.get(m.id))
    if(typeof after==='string')assert.fail(m.id+' revised '+after)
    const a=snap.f.garage,g=after.f.garage
    const q=review.get(m.id)
    pavement(snap.q.drive,after.q.drive,q)
    assert.deepEqual(neighbours(snap.q.drive),scene,'boundary change '+m.id)
    assert(Math.abs(g.t-a.t-(q.edge[1]+q.edge[2])*.5)<.24)
    assert.equal(g.w>4,q.edge[2]-q.edge[1]>4)
    if(q.check){
      const errors=[...error(a,snap.q.drive,q.check),...error(a,after.q.drive,q.check)]
      errors.forEach((v,k)=>residuals[k]+=v)
      totals.checks++
    }
    totals[g.w<a.w-.1?'narrow':g.w>a.w+.1?'wide':'move']++
    totals[m.r[6]===1?'house':'shed']++
    seen.add(m.id)
  }
}
assert.equal(seen.size,widths.size)
assert.equal(seen.size,review.size)
assert(totals.house&&totals.shed&&totals.narrow&&totals.wide&&totals.move)
const mean=residuals.map(v=>v/totals.checks)
assert(mean[2]<mean[0]*.32&&mean[3]<mean[1]*.33)
console.log({...totals,pages:Object.keys(pages).length,meanCentreAndEdgeError:mean})
