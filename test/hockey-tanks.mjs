// node test/hockey-tanks.mjs
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {serviceTanks,tankSurvey} from '../src/auckland/architecture-tank-plan.js'
import {hockeyTanks,originalTank} from '../src/auckland/architecture-hockey-tanks.js'
import {tankYards} from '../src/auckland/architecture-tank-yards.js'
import {fieldTurfs} from '../src/auckland/streetscape-field-turfs.js'
import {homes} from '../src/auckland/homes.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {streetParking} from '../src/auckland/parking.js'
import {treesIn} from '../src/auckland/forest.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {within} from '../src/auckland/world.js'
import {footprint} from '../src/survey/geometry.js'
import {owner} from '../scripts/auckland/roof-halls-mesh.mjs'
import {outlookLayer} from '../scripts/auckland/outlook-layer.mjs'

const {world,get,area}=district()
area(-3630,-12520,180)
const key='-4_-11',s=get(key)
const file=new URL('../Auckland-data/sheets/'+key+'.js',import.meta.url)
const coarse=unpackSheet(gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64')))
const added=hockeyTanks.filter(q=>!q[1]).map(q=>q[0])
assert.equal(added.length,2)
const prior=s.b.filter(r=>!added.includes(r[0])).map(r=>originalTank(r)??r)
const plain={...s,b:prior}
const restored={...plain,b:prior.slice()}
assert(serviceTanks(restored))
assert.deepEqual(restored.b,s.b)
assert(!serviceTanks(restored))
const yard=tankYards(s,[])
assert(yard.length===1&&yard[0][1]===1)
assert.deepEqual(tankYards(coarse,[]),yard)
assert(!tankYards(plain,[]).length)
const old=prior.find(r=>r[0]===-1093265755)
for(const change of [r=>r[1][1]++,r=>r[3]++,r=>r[5]++,r=>r[6]++,r=>r[9]='new']){
  const record=structuredClone(old)
  change(record)
  const b=prior.map(r=>r===old?record:r),before=b.slice()
  assert(!serviceTanks({...plain,b}))
  assert.deepEqual(b,before)
}
for(const q of [
  {...plain,b:[...prior,[added[0],old[1],300,23,25,0,9,1,0]]},
  {...plain,b:[...prior,[1,old[1],300,23,25,0,9,1,0]]},
  {...plain,b:prior.slice(),d:[...s.d,[1170,677,'New address']]}
]){
  const before=q.b.slice()
  assert(!serviceTanks(q))
  assert.deepEqual(q.b,before)
}

const grid=new District(world,-3690,-12580,120,0,1)
for(const build of [streetscape,streetParking])build(grid)
treesIn(grid,true)
function solids(x,z){
  return Math.min(...grid.obstacles.map(([a,b,w,d,r])=>{
    const u=x-a,v=z-b,c=Math.cos(r),s=Math.sin(r)
    return Math.hypot(Math.max(0,Math.abs(c*u-s*v)-w),Math.max(0,Math.abs(c*v+s*u)-d))
  }))
}

function model(r,level){
  const m=owner(s,r)
  assert.equal(outlookLayer(m),'small')
  const one=Object.assign(Object.create(world),{*houses(){yield m}})
  const b=new District(one,m.x-.05,m.z-.05,.1,level,1)
  homes(b)
  const {parts}=b.finish()
  assert(parts.length&&parts.every(q=>q.p.every(Number.isFinite)))
  return parts.flatMap(q=>Array.from(q.i,i=>[q.p[3*i]+b.ox,q.p[3*i+1],q.p[3*i+2]+b.oz]))
}

const rows=[],triangles=[0,0,0]
let probes=0,bosses=0
for(const [id] of hockeyTanks){
  const plan=s.b.find(r=>r[0]===id),old=originalTank(plan)
  assert.equal(!old,added.includes(id))
  assert.deepEqual(coarse.b.find(r=>r[0]===id),plan)
  const {x,z,r,base,lip,peak,tint,cover}=tankSurvey(plan)
  const [access,phase,...pips]=cover
  bosses+=pips.length
  const chart=footprint(plan,s)
  assert(Math.abs(chart.base+chart.height-peak)<.051&&chart.kind===6)
  if(old)assert.notEqual(chart.stamp,footprint(old,s).stamp)
  assert(within(yard[0][2],x-s.x,z-s.z,.1))
  assert(world.blocked(x,z,.1))
  assert(solids(x,z)>r+.12)
  for(let i=0;i<96;i++){
    const u=x+r*Math.cos(i*Math.PI/48),v=z+r*Math.sin(i*Math.PI/48)
    assert(!world.blocked(u,v,.052,q=>q.id!==id))
    assert(!world.roadAt(u,v,.13,q=>!(q.flags&6)))
    assert(groundAt(grid,u,v)>base-.79)
    probes++
  }
  for(const level of [0,1,2]){
    const points=model(plan,level)
    assert(Math.abs(Math.max(...points.map(q=>q[1]))-peak)<.003)
    triangles[level]+=points.length/3
    if(level<2){
      // Fit the outer rim to the measured cylinder and keep the panel
      // fittings attached. Check the actual mesh after quantisation.
      for(const [angle,d,h,w] of [[access,1.36,.137,.255],...pips.map(a=>[a,1.252,.088,.093])]){
        const cap=peak-(peak-lip)*(d/r)**2
        const near=points.filter(([u,,v])=>Math.hypot(u-x-d*Math.cos(angle),v-z-d*Math.sin(angle))<w+.002)
        assert(near.some(q=>Math.abs(q[1]-cap-h)<.002))
        assert(near.some(q=>q[1]<cap-.5*w))
      }
      for(let j=0;j<12;j++){
        const a=phase+j*Math.PI/6,d=r*.75
        assert(points.some(([u,t,v])=>Math.hypot(u-x-d*Math.cos(a),v-z-d*Math.sin(a))<.002&&
          Math.abs(t-(peak-(peak-lip)*.75**2-.023))<.002))
      }
    }
    if(!level)rows.push({id,x,z,r,base,lip,peak,tint,cover,points,before:old&&model(old,0)})
  }
}
assert.equal(rows.length,10)
assert.equal(bosses,34)
assert(Math.max(...triangles)<=6400)
if(process.argv.includes('--model')){
  const pitch=fieldTurfs.find(row=>row[0]===999818137)
  console.log(JSON.stringify({rows,pitch}))
}else console.log('Hockey service tanks',probes,'clear perimeter samples',triangles)
