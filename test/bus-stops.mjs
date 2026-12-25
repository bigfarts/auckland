// node test/bus-stops.mjs               Auckland sample, including terminals
// node test/bus-stops.mjs --all --diag  Every AT BusService point
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {insideArcade} from '../src/auckland/architecture-walk.js'
import {District} from '../src/auckland/batch.js'
import {nearSegment} from '../src/auckland/world.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {vergeLanes,vehicleAccess} from '../src/auckland/streetscape-access.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {busStop} from '../src/auckland/streetscape-stops.js'
import {furniture} from '../src/auckland/streetscape-furniture.js'
import {services} from '../src/auckland/streetscape-services.js'

const full=process.argv.includes('--all'),diag=process.argv.includes('--diag')
const {world,sheet}=district()
const stats={survey:0,school:0,served:0,flags:0,routes:0,terminals:0,plinths:0,shelters:0,compact:0,omitted:0}
const problems={},examples={},cells=new Map(),seen=new Set(),emitted=new Set()
function issue(key,p,v=''){
  problems[key]=(problems[key]||0)+1
  const list=examples[key]??=[]
  if(list.length<12)list.push([p.code,p.x.toFixed(2),p.z.toFixed(2),v])
}
const foot=r=>(r.k>=12&&r.k<=14||r.k===17)&&!(r.flags&6)
const cycle=r=>r.k===11&&!(r.flags&6)
const crossing=r=>r.k===17&&!(r.flags&6)
const d2=(p,x,z)=>(p.x-x)**2+(p.z-z)**2

// Use the actual mast transformations and signage. Check projected edges
// of the flag, timetable and RP-5, in addition to the pole's foundation.
class Audit extends District{
  label(face,x,y,z,w,h){
    const p=this.worldPoint(x,y,z)
    const e=this.m.elements
    this.labels.push({face,x:p.x,y:p.y,z:p.z,w,h,tx:e[0],tz:e[2],nx:e[8],nz:e[10]})
  }
  box(){} pipe(){} face(){} hit(){} line(){}
}

function verify(b,p,q,all){
  const {x,z,road,nx,nz}=q
  if(emitted.has(p.code))issue('repeated',p)
  emitted.add(p.code)
  stats.flags++
  if(q.plinth)stats.plinths++
  if(q.service?.routes)stats.routes++
  else if(q.service)stats.terminals++
  if(sealDistance(world,x,z,1.3)<1.041)issue('kerb',p)
  if(world.blocked(x,z,.26,m=>!q.plinth||!insideArcade(m,x,z,.26,world)))issue('wall',p)
  if(world.roadAt(x,z,.138,vehicleAccess))issue('driveway',p)
  if(world.roadAt(x,z,.17,cycle))issue('cycleway',p)
  if(world.roadAt(x,z,.539,foot,true))issue('path',p)
  if(world.roadAt(x,z,.875,crossing,true))issue('crossing',p)
  // Follow the actual chords, including tapers to a mapped sidewalk.
  if(vergeLanes(road).some(a=>nearSegment(x,z,a.ax,a.az,a.bx,a.bz)<.532**2))issue('vergePath',p)
  if(all.lines.some(r=>r.k>=4&&r.k<=8&&nearSegment(x,z,r.ax,r.az,r.bx,r.bz)<(r.k===7?.68:.228)**2))issue('fence',p)
  if(all.points.some(a=>[4,15,16,21,22,23,24,25].includes(a.k)&&d2(a,x,z)<.51**2))issue('fixture',p)
  if(p.code===2811)assert(q.shelter,'Drury Stop D entrance shelter')
  if(p.code===6901)assert(q.board&&!q.shelter,'Open paved stop on Hikuawa Road')
  if(q.shelter){
    stats.shelters++
    if(q.compact)stats.compact++
    for(const t of [-1.677,0,1.677]){
      const u=q.centreX+q.tx*t,v=q.centreZ+q.tz*t
      if(world.roadAt(u,v,.19,r=>foot(r)||cycle(r)))issue('shelterPath',p)
      if(world.blocked(u,v,.264))issue('shelterWall',p)
      if(sealDistance(world,u,v,2.24)<1.782)issue('shelterKerb',p)
    }
  }
  const key=Math.floor(x/4)*65536+Math.floor(z/4)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
    for(const a of cells.get(key+i*65536+j)||[])if(d2(a,x,z)<2.614**2)issue('crowded',p,a.ref)
  if(!cells.has(key))cells.set(key,[])
  cells.get(key).push(q)
  b.labels.length=0
  furniture(b,{points:[p]})
  const flags=b.labels.filter(a=>a.face.type==='flag')
  const sign=b.labels.find(a=>a.face.type==='bus')
  if(flags.length!==2||flags.some(a=>Number(a.face.msg)!==p.code))issue('flag',p)
  if(!sign||sign.nx*nx+sign.nz*nz>-.995)issue('plateFacing',p)
  if(!flags.some(a=>a.nx*q.tx+a.nz*q.tz<-.995))issue('flagFacing',p)
  for(const a of b.labels){
    if(![a.x,a.y,a.z,a.tx,a.tz,a.w,a.h].every(Number.isFinite))issue('invalid',p)
    if(a.face.type==='timetable')continue
    for(const side of [-1,1]){
      const u=a.x+side*a.w*.5*a.tx,v=a.z+side*a.w*.5*a.tz
      if(sealDistance(world,u,v,1.31)<.998)issue('boardKerb',p,a.face.type)
      if(world.blocked(u,v,.066,m=>!q.plinth||!insideArcade(m,u,v,.066,world)))issue('boardWall',p,a.face.type)
    }
  }
}

const codes=[1002,1003,1004,1005,1006,2806,2811,7201,8413,8414,8415,8416,5908,5501,1548,5790,6025,2003,3987,7074,7331,7236,6901]
const selected=new Set()
for(const points of [world.transport.bus,world.transport.school])for(const list of points.map.values())for(const p of list)if(full||codes.includes(p.code))
  selected.add(Math.floor(p.x/1200)+'_'+Math.floor(p.z/1200))
let n=0
for(const key of [...selected].sort()){
  const tile=sheet(key)
  const b=new Audit(world,tile.ox,tile.oz,tile.size,0,1)
  const all=survey(b,15)
  for(const p of all.points){
    if(p.k!==3||!b.covers(p.x,p.z))continue
    stats.survey++
    if(seen.has(p.code)||!p.code||!p.name)issue('inventory',p)
    seen.add(p.code)
    if(p.school)stats.school++
    if(services(p.code))stats.served++
    const q=busStop(b,p)
    if(!q){stats.omitted++;continue}
    verify(b,p,q,all)
  }
  if(diag&&++n%150===0)console.log(n,stats.flags,problems)
}
console.log(stats,problems,examples)
assert.deepEqual(problems,{})
assert(stats.flags>stats.survey*.91&&stats.shelters>7&&stats.compact>0)
assert(emitted.has(8413)&&emitted.has(8414)&&emitted.has(8415)&&emitted.has(8416))
assert.equal(services(8415).routes,'25B 25L 64 252 253')
assert(services(8415).tz<-.9&&services(8416).tz>.9)
if(full){
  assert.equal(stats.survey,6195)
  assert.equal(stats.school,537)
  assert.equal(stats.served,5656)
  assert(stats.flags>5860)
}
