// node test/podium-wings.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {measureSheet} from '../scripts/auckland/mesh-heights.mjs'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'
import {unpackSheet} from '../src/auckland/archive.js'
import {surveyBuildings} from '../src/auckland/architecture-registration.js'
import {lowerWings,wellesleyPlan,wingFinish} from '../src/auckland/architecture-lower-wings.js'
import {eaveLimit,limitPitch} from '../src/auckland/architecture-roof-limit.js'
import {measuredHeight} from '../src/auckland/architecture-ridges.js'
import {profile} from '../src/auckland/architecture-elevation.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {blocks} from '../src/auckland/outlook-build.js'
import {within} from '../src/auckland/world.js'

const file=name=>gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const sky=JSON.parse(file('skyline')).skyline
const atlas=district(),{world,area,get}=atlas
const wing=3972612,tower=3972626,nelson=3922709,gore=3973177
const first='0_-1',second='1_-1'
const record=(rows,id)=>rows.find(r=>r[0]===id)
const direct=(i,id)=>record(sky.find(([a,b])=>a===i&&b===-1)[2],id)

// All four plans have direct skyline owners. Fitted roof controls in
// NZVD2016 millimetres at the centres of Auckland 2024 DSM cells.
function check(key,id,stamp,expected,probes){
  const i=key===first?0:1
  const sheet=get(key)
  const map=unpackSheet(file('sheets/'+key),false)
  const raw=direct(i,id)
  const nearby=id===gore?[id,-810172303]:id===nelson?[id]:[wing,tower]
  const source=nearby.map(k=>direct(i,k))
  const updated=record(surveyBuildings(i,-1,structuredClone(source)),id)
  const actual=record(sheet.b,id)
  assert.deepEqual(actual,record(map.b,id))
  assert.deepEqual(actual.map((v,k)=>k===5?raw[k]:v),updated)
  assert.equal(structureStamp(actual),stamp)
  assert.deepEqual(actual.slice(3,5).concat(actual.slice(6,9)),expected)
  if(id!==tower)assert.deepEqual(actual[1],raw[1])
  assert.equal(actual[2],raw[2])
  if(id===wing||id===tower){
    assert(wellesleyPlan(actual))
    assert.equal(actual[9],'Wellesley Centre')
  }else{
    assert.equal(actual[9],'')
    assert(actual[12].length>=6)
    assert(wingFinish(actual))
    for(const k of [1,12]){
      const revised=structuredClone(actual)
      revised[k][0]++
      assert(!wingFinish(revised))
    }
    for(const q of [actual,updated,record(map.b,id)]){
      const path=corners(q[1],sheet)
      assert.equal(!!eaveLimit(q[12],path),id===nelson)
    }
  }
  const change=edit=>{
    const rows=structuredClone(source)
    edit(record(rows,id),rows)
    const before=structuredClone(rows)
    lowerWings(i,-1,rows,true)
    assert.deepEqual(rows,before)
  }
  change(q=>q[1][0]++)
  change(q=>q[7]++)
  change(q=>q[9]='Revised survey')
  change(q=>q[12]=[1])
  if(nearby.length>1)change((q,rows)=>rows.splice(rows.indexOf(q)^1,1))
  if(id===gore)change((q,rows)=>rows[1][1][3]++)

  const [sample]=measureSheet(atlas,[{key,id,stamp,probes,interior:probes.length}])
  assert(!sample.crowd&&!sample.excluded.length)
  assert.equal(sample.wide,probes.length)
  assert(sample.faces.every(n=>n>0&&n<8500))
  for(const [k,hits] of sample.levels.entries()){
    const target=probes[k][2]
    assert(hits.every(h=>Number.isFinite(h)&&Math.abs(h-target)<110),id+' #'+k+' '+hits)
    assert(Math.max(...hits)-Math.min(...hits)<110)
  }
  return actual
}

const west=check(first,wing,2915302123,[62,62,5,2,0],[
  [1094,542,49500],[1096,544,37206],[1099,536,32394]
])
const north=check(first,tower,1427004476,[51,51,5,12,0],[
  [1106,518,33050],[1113,522,35409],[1117,524,32115],[1120,525,31790],
  [1126,525,31342],[1128,527,30819],[1132,528,30340],[1103,538,65300],
  [1111,533,71580],[1131,532,37588]
])
check(first,nelson,3514699068,[59,88,5,2,1],[
  [738,849,50895],[735,839,52082],[739,832,52705],[738,839,53493],
  [715,821,51781],[714,824,51930],[713,826,51714],[712,829,51848]
])
check(second,gore,901181878,[117,153,5,3,1],[
  [477,39,15667],[468,41,15990],[463,37,17314],[471,38,18325],[468,36,18863]
])

// A change in either footway or a missing companion prevents the
// paired ground adjustment. Do not move the active LINZ address.
const northRoad=1444393597,eastRoad=1444393598
const sheet=get(first)
for(const id of [northRoad,eastRoad]){
  const raw=file('sheets/'+first)
  const n=raw.readUInt32LE(16),old=JSON.parse(raw.subarray(-n))
  record(old.r,id)[7][0]++
  const tail=Buffer.from(JSON.stringify(old))
  const copy=Buffer.concat([raw.subarray(0,raw.length-n),tail])
  copy.writeUInt32LE(tail.length,16)
  const revised=unpackSheet(copy).b
  assert.equal(structureStamp(record(revised,tower)),2837769278)
  assert.equal(record(revised,wing)[7],12)
}
assert(sheet.d.some(([x,z,n,name])=>x===1114.5&&z===531&&n==='44'&&name==='Wellesley Street West'))
area(1118,-667,170)
assert(world.blocked(1114.5,-669))

// The awning follows both sides of the intersection. The recovered
// walk must be unobstructed including both shoulders. Cast upwards at
// the path centre to check the first overhead surface in every mesh.
const samples=[],prior=direct(0,tower)
let released=0
for(const r of world.segments(1118,-667,106)){
  const front=r.id===northRoad
  if(!front&&r.id!==eastRoad)continue
  assert.equal(r.k,12)
  for(let t=.05;t<r.len;t+=.2){
    const x=r.ax+r.tx*t,z=r.az+r.tz*t
    if(within(prior[1],x,z+1200,.1))released++
    const u=.93675154*(x-1102.7)+.34999508*(z+679.9)
    const v=.93675154*(z+679.9)-.34999508*(x-1102.7)
    if(front?u<1.36||u>32.49:v< -1.41||v>24.62)continue
    for(const d of [-r.half,0,r.half])assert(!world.blocked(x-d*r.tz,z+d*r.tx,.21))
    samples.push([x,z])
  }
}
assert.equal(released,157)
assert(samples.length>276)
const ground=samples.map(([x,z])=>world.terrain(x,z))
const heights=[]
for(const level of [0,1,2,3]){
  const beam=rays(samples,'levels')
  function cast(p,i,x,z){
    const inv=p.slice()
    for(let j=1;j<inv.length;j+=3)inv[j]*=-1
    beam.mesh(inv,i,x,z)
  }
  if(level===3){
    const {position,index}=blocks([[0,-1,[west,north]]])
    cast(position,index,0,0)
  }else{
    const labels=[]
    for(const m of world.houses(1118,-667,58,true)){
      if(!wellesleyPlan(m.r))continue
      const b=new District(world,m.x-.01,m.z-.01,.02,level,2)
      homes(b)
      for(const q of b.finish().parts){
        assert(q.p.every(Number.isFinite)&&q.u.every(Number.isFinite))
        cast(q.p,q.i,b.ox,b.oz)
      }
      for(const [name] of b.labels)labels.push(name)
    }
    if(level===0){
      assert.equal(labels.filter(s=>s==='WELLESLEY CENTRE').length,1)
      assert(labels.includes('77 Convenience Store')&&labels.includes('Western Union & NZ Post'))
    }
  }
  const gaps=beam.error().map((q,i)=>-q-ground[i])
  const min=Math.min(...gaps)
  assert(min>2.71&&Math.max(...gaps)<5.58,level+' clearance '+min+'..'+Math.max(...gaps))
  heights.push(min.toFixed(2))
}
// An optional apron changes only its own registered pitch. A concave
// return is unsuitable if the edge would clip a different wing as well.
const rectangle=[[0,0],[0,10],[10,10],[10,0]]
const flat=[0,20,20,0,100,50]
assert.equal(measuredHeight(flat,rectangle,0)(.5,5),2)
const clipped=flat.slice()
limitPitch(clipped,0,1.14)
assert(Math.abs(measuredHeight(clipped,rectangle,0)(.5,5)-.57)<.001)
assert.equal(measuredHeight(clipped,rectangle,0)(5,5),2)
assert.equal(measuredHeight(flat,rectangle,0)(.5,5),2)
assert(!eaveLimit(clipped,[[0,0],[0,5],[-2,5],[-2,10],[10,10],[10,0]]))

// Check the emitted treads rather than just the nominal doorway height.
// Look down through the opening with the upper storeys cropped off.
function entrance(id,x,z,edge,doors,walk){
  area(x,z,166)
  const m=[...world.houses(x,z,60,true)].find(q=>q.id===id)
  const walls=edges(corners(m.r[1],m.s)),e=walls[edge]
  assert.equal(profile(m).frontage,id===gore?'gore':'nelson')
  for(const level of [0,2]){
    const b=new District(world,m.x-.01,m.z-.01,.02,level,2)
    homes(b)
    const parts=b.finish().parts
    if(level===0)assert(b.labels.some(l=>l[0]===(id===gore?'9  GORE STREET':'118–122')))
    for(const [u,sill] of doors){
      const at=d=>[e.x+u*e.nz-d*e.nx,e.z-u*e.nx-d*e.nz]
      const [x,z]=at(-.3)
      assert(!world.blocked(x,z,.15)&&world.roadAt(x,z,7,r=>r.id===walk))
      const y=world.terrain(x,z)
      const probes=Array.from({length:id===gore?4:8},(_,j)=>at(.11+j*.279))
      const beam=rays(probes,'levels')
      for(const {p,i} of parts){
        const below=[]
        for(let k=0;k<i.length;k+=3){
          const tri=[i[k],i[k+1],i[k+2]]
          if(tri.every(k=>p[3*k+1]<sill+.032))below.push(...tri)
        }
        beam.mesh(p,below,b.ox,b.oz)
      }
      const levels=beam.error()
      assert(levels[0]>y-.06&&levels[0]<y+.24)
      assert(levels.every((h,k)=>!k||h-levels[k-1]>.08&&h-levels[k-1]<.22))
      assert(levels.at(-1)<=sill+.003&&levels.at(-1)>sill-.43)
    }
    if(id!==nelson)continue
    // Upper-only at both long returns of the Warimu Place forecourt.
    for(const j of [1,7]){
      const e=walls[j],glass=[]
      for(const {id,p} of parts)if(id==='urbanGlass'){
        for(let k=0;k<p.length;k+=3){
          const x=p[k]+b.ox-e.x,z=p[k+2]+b.oz-e.z
          const d=x*e.nx+z*e.nz,u=x*e.nz-z*e.nx
          if(u>.15&&u<e.w-.15&&Math.abs(d+.114)<.003)glass.push(p[k+1])
        }
      }
      assert(glass.length>=8&&Math.min(...glass)>48.61)
    }
  }
}
entrance(gore,1666,-1164,3,[[1.94,4.106],[10.29,4.106]],1191569423)
entrance(nelson,733,-358,12,[[17.32,45]],1189382231)
console.log({released,samples:samples.length,heights})
