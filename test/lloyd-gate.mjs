// node test/lloyd-gate.mjs
import assert from 'node:assert/strict'
import {plant} from '../src/auckland/vegetation-flora.js'
import {treePacket,stride} from '../src/auckland/vegetation-packet.js'
import {formerGate,openLloydGate,southHedge} from '../src/auckland/architecture-lloyd-gate.js'
import {isLloyd} from '../src/auckland/architecture-lloyd-plan.js'
import {teamAreas,eastPitch} from '../src/auckland/streetscape-team-areas.js'
import {toVilla,workerSheet,unpackSheet,home} from '../src/auckland/archive.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {homes} from '../src/auckland/homes.js'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {treesIn} from '../src/auckland/forest.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {streetParking} from '../src/auckland/parking.js'
import {archived,indices} from '../scripts/auckland/roof-halls-mesh.mjs'
import {district} from './district.mjs'
import {raw} from './terrace-rays.mjs'

const key='11_4',fid=formerGate[0]
const {world,area,get}=district(),s=get(key)
const [,X,Z,c,d]=eastPitch
const pt=(u,v)=>[X+u*c-v*d,Z+u*d+v*c]
area(...pt(55,55),166)
const sheet=raw('sheets',key),roofData=raw('roofs',key)
const original=JSON.parse(sheet.subarray(-sheet.readUInt32LE(16)))
const source=original.b.find(r=>r[0]===fid)
assert.deepEqual(source,formerGate)
const id=1182155692,loop=q=>q.r.find(r=>r[0]===id)
const old=loop(original)[7],now=loop(s)[7]
assert.deepEqual(now.slice(0,4),old.slice(0,4))
assert.deepEqual(now.slice(8),old.slice(6))
assert.equal(loop(s)[2],156)
for(const page of [s,unpackSheet(sheet),workerSheet({raw:sheet,roofData,gradeData:s.mesh})]){
  assert(!page.b.some(r=>r[0]===fid))
  assert(page.b.some(isLloyd))
  assert(teamAreas(page))
  assert.deepEqual(loop(page)[7],now)
}
const prior=()=>{
  const q=structuredClone({r:s.r,l:s.l,b:s.b,d:s.d})
  q.b.push(structuredClone(source))
  return q
}
const before=prior()
assert(openLloydGate(before))
assert.deepEqual(before.b,s.b)
assert(!openLloydGate(before))
const row=q=>q.b.at(-1)
for(const edit of [q=>row(q)[1][1]++,q=>row(q)[5]++,q=>row(q).push('new'),
  q=>loop(q)[7][4]++,q=>q.r.find(r=>r[0]===1182155693)[2]++,
  q=>q.l.find(r=>r[0]===4&&r[3][0]===222)[3][3]++,
  q=>q.d.push([158,1065,'new address'])]){
  const trial=prior()
  edit(trial)
  const hold=JSON.stringify(trial)
  assert(!openLloydGate(trial))
  assert.equal(JSON.stringify(trial),hold)
}

const {n,size,p,raw:bytes}=archived(key)
const city=outlook(bytes).city
const checked=()=>registeredBuildings(11,4,p,n,size)
const omitted=q=>q?.some(r=>r.first===4538&&r.end===4560&&r.r===null)
assert(omitted(checked()))
assert.equal(indices(city,4538,4560).length,0)
p[4538]^=1
try{
  const trial=checked()
  assert(!omitted(trial))
  assert(trial.some(q=>isLloyd(q.r)))
}finally{p[4538]^=1}

const eye={x:0,z:0}
const viewer=Object.assign(Object.create(Stream.prototype),{world,marina:{},obstacles:new Map(),
  traffic:{used:false},trains:{},view:{camera:{position:eye}},gardenSteps:new GardenSteps(),
  stats:{compile:0},ready:[],reindex:true,groups:new Map()})
for(let x=13260;x<=13380;x+=60)for(let z=5820;z<=5880;z+=60){
  const b=new District(world,x,z,60,0,1)
  homes(b)
  streetscape(b)
  streetParking(b)
  treesIn(b,true)
  viewer.groups.set([x,z].join(),b.finish())
}
viewer.apply(1)
let visits=0
// Advance from paved approach to the gate in both directions. Keep
// the exact width at the bends, including the fence-side margin.
for(const side of [-1,-.5,0,.5,1])for(const forward of [true,false]){
  const steps=[]
  for(let k=2;k<=10;k+=2){
    const x=s.x+now[k-2]*.05,z=s.z+now[k-1]*.05
    const dx=(now[k]-now[k-2])*.05,dz=(now[k+1]-now[k-1])*.05
    const len=Math.hypot(dx,dz),n=Math.ceil(len/.057),off=.78*side/len
    for(let j=0;j<=n;j++)steps.push([x+dx*j/n-dz*off,z+dz*j/n+dx*off])
  }
  if(!forward)steps.reverse()
  let prior=null
  for(const [X,Z] of steps){
    const [x,z]=toVilla(X,Z),next=viewer.floor(x,z,prior)
    if(prior==null){eye.x=x;eye.z=z}
    assert(!viewer.blocked(x,z,prior),[X,Z,side].join())
    assert(prior===null||Math.abs(next-prior)<.29)
    assert(Math.abs(next+home.alt-10.4)<.38)
    eye.x=x;eye.z=z;prior=next
    visits++
  }
}
// Verify the templates after instancing, including the bends around
// the 18 cm mast pedestal and the throw of their individual leaves.
const line=s.l.find(q=>q[0]===7&&q[3][0]===1516)
assert(southHedge(s,line))
assert(!southHedge({...s,b:prior().b},line))
assert(!southHedge(s,[7,31,'',line[3]]))
const uv=(x,z)=>[(x-X)*c+(z-Z)*d,(z-Z)*c-(x-X)*d]
const contact=[]
const gap=(x,z)=>{
  let best=Infinity
  for(let k=2;k<=10;k+=2){
    const a=s.x+now[k-2]*.05,b=s.z+now[k-1]*.05
    const dx=(now[k]-now[k-2])*.05,dz=(now[k+1]-now[k-1])*.05
    const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
    best=Math.min(best,Math.hypot(a+dx*t-x,b+dz*t-z))
  }
  return best
}
for(const level of [0,1]){
  const mesh=plant('hedge',level),size=level?120:60
  let count=0,first=Infinity,last=-Infinity,mast=Infinity,lane=Infinity
  for(let x=13200;x<13440;x+=size)for(let z=5760;z<6000;z+=size){
    const b=new District(world,x,z,size,level,1)
    treesIn(b)
    const tall=b.crowns.filter(t=>{
      const [u,v]=uv(x+t.x,z+t.z)
      assert.notEqual(t.key,3744256371)
      return t.form==='hedge'&&Math.abs(u-54)<1.1&&v>56&&v<105.15
    })
    if(!tall.length)continue
    const [{data}]=treePacket(tall,1)
    for(let k=0;k<data.length;k+=stride){
      let peak=-Infinity
      for(const [g] of mesh){
        const p=g.attributes.position
        for(let j=0;j<p.count;j++){
          const a=p.getX(j),c=p.getY(j),e=p.getZ(j)
          const px=x+data[k+12]+a*data[k]+c*data[k+4]+e*data[k+8]
          const pz=z+data[k+14]+a*data[k+2]+c*data[k+6]+e*data[k+10]
          const [u,v]=uv(px,pz)
          const y=data[k+13]+a*data[k+1]+c*data[k+5]+e*data[k+9]
          assert(u>52.39&&u<55.44)
          if(v<59)lane=Math.min(lane,gap(px,pz))
          mast=Math.min(mast,Math.hypot(u-52.81,v-59.2))
          peak=Math.max(y,peak)
          first=Math.min(first,v)
          last=Math.max(last,v)
        }
      }
      assert(peak>13.33&&peak<13.61)
      count++
    }
  }
  assert.equal(count,53)
  assert(first>56.96&&first<57.18&&last>105.25&&last<105.58)
  assert(mast>.29&&lane>.91)
  contact.push([level,count,mast,lane])
}
if(process.argv.includes('--source'))console.log(JSON.stringify({source,axis:eastPitch.slice(1,5),now,old}))
else console.log({fid,visits,contact})
