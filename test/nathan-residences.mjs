// node test/nathan-residences.mjs [laser.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {unpackSheet} from '../src/auckland/archive.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {nathanID,nathanPlan,formerNathan,nathanSpans,point} from '../src/auckland/architecture-nathan-plan.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'

const key='2_0',atlas=district(),{get,area,world}=atlas
const file=name=>gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const raw=file('sheets/'+key),s=get(key)
const old=r=>formerNathan.some(([id])=>r[0]===id)
const current=s.b.find(nathanPlan)
assert(current)
assert.equal(structureStamp(current),1947473661)
for(const rows of [s.b,unpackSheet(raw,false).b,unpackSheet(raw,true).b]){
  assert.deepEqual(rows.filter(nathanPlan),[current])
  assert(!rows.some(old))
  assert(rows.some(r=>r[0]===3961182))
}
assert(!JSON.parse(file('skyline')).skyline.some(([i,j,b])=>i===2&&j===0&&b.some(r=>old(r)||r[0]===nathanID)))
assert(s.d.some(q=>q[2]==='539'&&q[3]==='Parnell Road'))
const size=raw.readUInt32LE(16)
function changed(edit){
  const objects=JSON.parse(raw.subarray(-size))
  edit(objects)
  const tail=Buffer.from(JSON.stringify(objects))
  const data=Buffer.concat([raw.subarray(0,raw.length-size),tail])
  data.writeUInt32LE(tail.length,16)
  return unpackSheet(data).b
}
for(const edit of [
  q=>q.b.find(r=>r[0]===3961178)[1][0]++,
  q=>q.b.find(r=>r[0]===3961180)[7]++,
  q=>q.b.find(r=>r[0]===-166256534247)[9]='Updated',
  q=>q.r.find(r=>r[0]===1118815683)[7][1]++,
  q=>q.r.find(r=>r[0]===1226630106)[2]++
]){
  const retained=changed(edit)
  assert(!retained.some(nathanPlan))
  assert.equal(retained.filter(old).length,3)
}

const page=file('outlook/'+key)
const offset=16+14*page.readUInt32LE(8)
const n=page.readUInt32LE(offset),count=page.readUInt32LE(offset+4)
const p=page.subarray(offset+8),city=outlook(page).city
assert.deepEqual(nathanSpans.slice(0,2),[n,count])
const find=()=>registeredBuildings(2,0,p,n,count)?.filter(q=>nathanSpans.slice(2).some(([f])=>f===q.first))||[]
assert.equal(find().length,3)
assert(nathanPlan(find()[0].r))
for(const [first,length] of nathanSpans.slice(2)){
  assert(city.index.every(q=>q<first||q>=first+length))
  p[first]^=1
  assert.deepEqual(find(),[])
  p[first]^=1
}

area(2719.65,744,165)
const roadIDs=new Set([7636407,616971254,1118815683,1022567463,1226630106,1226630108,1423202360])
let walked=0
for(const r of world.segments(2719.65,744,67)){
  if(!roadIDs.has(r.id))continue
  for(let t=.1;t<r.len;t+=.2){
    const x=r.ax+r.tx*t,z=r.az+r.tz*t
    if(Math.hypot(x-2719.65,z-744)>45)continue
    for(const d of [-.4,0,.4]){
      // The lower end of the private basement ramp runs beneath
      // neighbouring 3961182. That older outline is unchanged here.
      const check=r.id===1226630106?m=>m.id!==3961182:null
      assert(!world.blocked(x+r.tz*d,z-r.tx*d,.15,check),r.id+' at '+x+', '+z)
      walked++
    }
  }
}
assert(walked>1300)
assert(!world.blocked(2713.9,793.2,.35))
for(const [u,v] of [[34,12],[6,19],[56,32],[43,9]])assert(world.blocked(...point(u,v),.1))
for(const [u,v] of [[36,32],[66,8],[6,26],[44,-1.1]])assert(!world.blocked(...point(u,v),.1))

const probes=[[14,16,81.3],[8,12,81.3],[33,10,81.3],[54,30,81.3],[53,33,74.5],
  [.51,15,74.5],[64.3,13,74.5],[61,14,81.3],[18,4,81.81],[50.99,13,83.2],
  [21.37,8,83.2],[7.2,24.43,66.79],[13.73,-2.14,67.02]].map(([u,v,h])=>[...point(u,v),h])
const laser=process.argv[2]&&JSON.parse(readFileSync(process.argv[2],'utf8'))
const host=[...world.houses(2719.65,744,.01)].find(q=>q.id===nathanID)
assert(host)
const counts=[]
for(let level=0;level<=3;level++){
  const control=rays(probes,true),sample=laser&&rays(laser,true)
  function check(p,index,x,z,scale=1){
    assert(p.every(Number.isFinite))
    control.mesh(p,index,x,z,scale)
    sample?.mesh(p,index,x,z,scale)
  }
  if(level===3)check(city.position,city.index,3000,600,1/32)
  else{
    const b=new District(world,host.x-.01,host.z-.01,.02,level,2)
    homes(b)
    const parts=b.finish().parts
    counts.push(parts.reduce((n,q)=>n+q.i.length/3,0))
    for(const q of parts)check(q.p,q.i,b.ox,b.oz)
    const glass=parts.find(p=>p.id==='urbanGlass')
    assert(glass&&glass.i.length>=600)
  }
  assert(control.error().every(h=>h<.018),JSON.stringify(control.error()))
  if(sample){
    const errors=sample.error().sort((a,b)=>a-b)
    const mean=errors.reduce((a,b)=>a+b)/errors.length
    console.log(level,errors.length,mean,errors[Math.floor(errors.length*.5)])
    assert(Number.isFinite(mean)&&mean<.32)
  }
}
assert(counts.every((n,k)=>n>0&&n<[18500,14700,9500][k]))
console.log({walked,counts})
