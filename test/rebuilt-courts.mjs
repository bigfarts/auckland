// The registered surface is an underlay. Missing context must reject a
// whole development, while reordering the archived records must be harmless.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {raw} from './terrace-rays.mjs'
import {District} from '../src/auckland/batch.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {pathBounds} from '../src/auckland/world.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {vergeLanes} from '../src/auckland/streetscape-verge.js'
import {nearSegment,within} from '../src/auckland/world-math.js'
import {newDevelopment} from '../src/auckland/architecture-renewed.js'
import {rebuiltCourts,courtMargins} from '../src/auckland/streetscape-house-courts.js'
import {rebuiltCourtStamp} from '../src/auckland/streetscape-rebuilt-courts.js'
import pages from '../src/auckland/streetscape-rebuilt-court-data.js'

const {area,get,world}=district()
const plans=JSON.parse(readFileSync(new URL('../scripts/auckland/rebuilt-courts.json',import.meta.url)))
let checked=0,parts=0,houses=0
for(const [key,page] of Object.entries(pages)){
  const s=get(key),list=rebuiltCourts(s)
  assert.equal(list,rebuiltCourts(s))
  assert.deepEqual(list,rebuiltCourts(unpackSheet(raw('sheets',key))),key)
  const reversed={...s}
  for(const k of ['b','r','l','d'])reversed[k]=s[k].slice().reverse()
  assert.deepEqual(rebuiltCourts(reversed),list,key)
  assert.equal(list.length,page.reduce((n,[,,shapes])=>n+shapes.length,0),key)
  for(const [ids,stamp,quads] of page){
    const id=ids[0]
    const source=plans.find(row=>row.owners[0]===id)
    assert.equal(source.sheet,key)
    assert.deepEqual(source.owners,ids)
    assert.deepEqual(source.paving,quads)
    assert.equal(rebuiltCourtStamp(s,ids,quads),stamp)
    for(const owner of ids)assert(newDevelopment(s.b.find(r=>r[0]===owner)),owner)
    checked++
    houses+=ids.length
    const active=list.filter(q=>q.id===id)
    assert.equal(active.length,quads.length)
    for(const [j,{p,x,z}] of active.entries()){
      assert.deepEqual(p,quads[j].map(v=>v*.1))
      const u=s.x+x,v=s.z+z
      area(u,v,134)
      const b=new District(world,u-30,v-30,60,0,1)
      assert(courtMargins(b,2).some(q=>q.length===8&&
        q.every((t,k)=>t===p[k]+(k%2?s.z:s.x))),id)
      for(let a=0;a<=6;a++)for(let c=0;c<=6;c++){
        const i=a/6,j=c/6
        const axis=k=>(1-i)*((1-j)*p[k]+j*p[k+2])+i*((1-j)*p[k+6]+j*p[k+4])
        const X=s.x+axis(0),Z=s.z+axis(1)
        assert(!world.blocked(X,Z,.1)&&sealDistance(world,X,Z)>.28,id)
        assert.equal(world.zone(X,Z),16,id)
        if(a*c&&a<6&&c<6)assert(within(p,X-s.x,Z-s.z),id)
      }
      parts++
    }
  }
}
assert.deepEqual([checked,plans.length,houses,parts],[32,32,128,69])

// At a join the entire gap must disappear while the original road,
// private walk or sidewalk still supplies its own geometry and finish.
for(const [key,id,type,x,z] of [
  ['-10_2',-1458043508,'lane',1158.746,44.798],
  ['9_16',-1365454930,'private',956.735,276.088],
  ['10_16',-1124028450,'sidewalk',871.322,419.238]
]){
  const s=get(key),u=x+s.x,v=z+s.z
  area(u,v,188)
  const block=new District(world,u-30,v-30,60,0,1)
  const lines=[]
  for(const r of world.segments(u,v,20)){
    if(type==='lane'&&r.id===1458043512&&r.k===21)lines.push(r)
    if(type==='sidewalk')lines.push(...vergeLanes(r))
  }
  if(type==='private')for(const p of accessPaths(block,2))if(!p.drive&&!p.maskOnly)lines.push(p)
  assert(lines.some(p=>nearSegment(u,v,p.ax,p.az,p.bx,p.bz)<p.half**2),type)
  assert(rebuiltCourts(s).some(q=>q.id===id&&within(q.p,x,z)),type)
}

// Both sides of the Sylvan Crescent drive have independently observed
// shoulders. Leave the mapped route at its surveyed width and test the
// join over the middle 35 m, allowing the original lane to retain priority.
const sylvan=get('-8_0'),way=1424760524
const lane=sylvan.r.find(r=>r[0]===way)
assert.deepEqual(lane.slice(1,3),[21,287])
const pair=rebuiltCourts(sylvan)
assert.equal(pair.length,2)
const [a,b,c,d]=lane[7].map(t=>t*.05),len=Math.hypot(c-a,d-b)
const tx=(c-a)/len,tz=(d-b)/len
for(let station=1.4;station<=36.4;station+=.25){
  const painted=side=>pair.some(q=>within(q.p,a+tx*station+tz*side,b+tz*station-tx*side))
  for(const side of [-1,1]){
    assert(painted(1.4*side))
    assert(!painted(.96*side))
    assert(!painted(3.18*side))
  }
}
const widened=sylvan.r.map(r=>r===lane?[r[0],21,322,...r.slice(3)]:r)
assert.deepEqual(rebuiltCourts({...sylvan,r:widened}),[])

// Check both mapped and inferred replacement plans on the shared walk.
const ayr=get('9_5')
for(const id of [-1149286845,-708699813603,-708699806428]){
  const changed={...ayr,b:ayr.b.filter(r=>r[0]!==id)}
  assert(!rebuiltCourts(changed).some(q=>q.id===-1149286844),id)
}

// The five Rogers Road stair landings must reach the lane without
// crossing lawn. Retain the observed notch before the first doorway.
const rogers=get('10_15')
const row=plans.find(q=>q.street==='Rogers Road')
assert.deepEqual(plans.filter(q=>q.pulses),[row])
const {pulses:{source,grid,checks,stamp:receipt}}=row
const identity=JSON.stringify([row.sheet,row.owners,row.paving,source,grid,checks])
assert.equal(createHash('sha256').update(identity).digest('hex'),receipt)
assert.equal(checks.length,row.paving.length)
const paving=rebuiltCourts(rogers).filter(q=>q.id===row.owners[0])
assert.equal(paving.length,row.paving.length)
const driveway=rogers.r.find(r=>r[0]===1567833441)
assert.deepEqual(driveway.slice(1,3),[21,287])
const covered=(x,z)=>paving.some(q=>within(q.p,x,z))
const leg=driveway[7].map(t=>t*.05)
assert.equal(leg.length,4)
const movedLane=rogers.r.map(r=>r===driveway?[r[0],21,302,...r.slice(3)]:r)
assert(!rebuiltCourts({...rogers,r:movedLane}).some(q=>q.id===row.owners[0]))
for(const id of row.owners){
  const absent={...rogers,b:rogers.b.filter(r=>r[0]!==id)}
  assert(!rebuiltCourts(absent).some(q=>q.id===row.owners[0]))
  const plan=rogers.b.find(r=>r[0]===id)
  const {x,z}=pathBounds(plan[1],.1,rogers.x,rogers.z)
  area(x,z,140)
  const b=new District(world,x-.01,z-.01,.02,0,1)
  const house=[...world.houses(x,z,.1)].find(m=>m.id===id)
  const st=stepPlan(world,house,frontage(b,house))
  const {cx,cz,nx,nz}=st.e,toe=st.depth+st.count*st.run
  for(const shift of [-.25,0,.25]){
    for(let i=0;i<29;i++){
      const u=cx+nz*(st.x+shift)+nx*(toe+.1*i)-rogers.x
      const v=cz-nx*(st.x+shift)+nz*(toe+.1*i)-rogers.z
      const inLane=nearSegment(u,v,...leg)<1.435**2
      if(!i)assert(!inLane)
      assert(covered(u,v)||inLane,id)
    }
  }
}
const notch=(u,v)=>covered(731.75+.924795*u-.380465*v,1053-.380465*u-.924795*v)
assert(notch(-44,23.05)&&!notch(-44,23.7))
assert(notch(-41.4,24.3)&&!notch(-45.7,23.05))

// The two Alexander Avenue registrations are independent. A change on
// the first site must suppress both pieces there and preserve the second.
const key='8_11',s=get(key),[[ids,stamp,quads],[[other]]]=pages[key]
const mismatch=fields=>{
  const list=rebuiltCourts({...s,...fields})
  assert(!list.some(q=>q.id===ids[0]))
  assert(list.some(q=>q.id===other))
}
for(const id of ids){
  const row=s.b.find(r=>r[0]===id)
  const keep=s.b.filter(r=>r!==row)
  mismatch({b:keep})
  mismatch({b:[...keep,row,row]})
  for(const k of [1,2,6]){
    const copy=structuredClone(row)
    if(k===1)copy[1][0]++
    else copy[k]++
    mismatch({b:[...keep,copy]})
  }
}
assert.deepEqual(rebuiltCourts({...s,d:null}),[])
const moved=structuredClone(quads)
moved[1][0]++
assert.notEqual(rebuiltCourtStamp(s,ids,moved),stamp)
const line=quads[0].slice(0,4)
mismatch({d:[...s.d,[line[0]*.1,line[1]*.1,'9','new address']]})
mismatch({l:[...s.l,[4,0,'',line]]})
mismatch({r:[...s.r,[9,21,248,1,0,0,'',line.map(v=>v*2)]]})
mismatch({b:[...s.b,[2,quads[0],0,30,30,0,9,1,0]]})
console.log({sites:checked,houses,parts,sheets:Object.keys(pages).length})
