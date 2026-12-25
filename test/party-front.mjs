// node test/party-front.mjs [graham.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {District} from '../src/auckland/batch.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {homes} from '../src/auckland/homes.js'
import {shoppingBlock} from '../src/auckland/architecture-mall.js'
import {point,partyPlan,grahamSpan} from '../src/auckland/architecture-party-plan.js'
import {courtSite,courtPaint,courtBays} from '../src/auckland/architecture-party-court.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {survey,junctions} from '../src/auckland/streetscape-survey.js'
import {signposts} from '../src/auckland/streetscape-signs.js'
import {utilities} from '../src/auckland/streetscape-power.js'
import {parkingCars} from '../src/auckland/parking-cars.js'
import {bayPose,bayCar} from '../src/auckland/parking-bay.js'
import {common,conflict,inSpace,support,overlaps} from '../scripts/auckland/parking_rules.mjs'
import {lengthOf} from '../src/auckland/fleet.js'

const {world,area,get}=district(),key='0_-1'
const file=layer=>gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/'+layer+'/'+key+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const s=get(key),raw=file('sheets'),size=raw.readUInt32LE(16)
const id=3919001,target=b=>b.find(r=>r[0]===id)
const current=target(s.b)
assert.equal(structureStamp(current),3462120854)
assert.equal(s.b.filter(partyPlan).length,1)
assert(courtSite(s))
for(const survey of [unpackSheet(raw),unpackSheet(raw,true),unpackSheet(raw,false,file('roofs'))]){
  assert.deepEqual(target(survey.b)[1],current[1])
  assert(courtSite(survey))
}
function changed(edit){
  const objects=JSON.parse(raw.subarray(-size))
  edit(objects)
  const tail=Buffer.from(JSON.stringify(objects))
  const data=Buffer.concat([raw.subarray(0,raw.length-size),tail])
  data.writeUInt32LE(tail.length,16)
  return unpackSheet(data,false,file('roofs'))
}
for(const edit of [
  q=>target(q.b)[1][0]++,
  q=>target(q.b)[10][0][0]++,
  q=>target(q.b)[11][1][0]++,
  q=>target(q.b)[9]='Renamed',
  q=>q.r.find(r=>r[0]===579039187)[7][0]++,
  q=>q.r.find(r=>r[0]===945298985)[2]++
]){
  const stale=changed(edit)
  assert(!target(stale.b)||!partyPlan(target(stale.b)))
  assert(!courtSite(stale))
}
for(const i of [989,990])assert(!courtSite(changed(q=>q.a[i][2][2]++)))
const before=target(changed(q=>q.r.find(r=>r[0]===579039187)[7][0]++).b)
assert.equal(structureStamp(before),2368758265)
for(const k of [0,2,3,4,5,6,7,8,9,11,12,13])assert.deepEqual(current[k],before[k])
assert.deepEqual(current[10].slice(1),before[10].slice(1))
assert.deepEqual(current[1].slice(4,-10),before[1].slice(8,-2))

const page=file('outlook'),offset=16+14*page.readUInt32LE(8)
const n=page.readUInt32LE(offset),count=page.readUInt32LE(offset+4),p=page.subarray(offset+8)
const [first,length]=grahamSpan[2]
const ranges=prior=>registeredBuildings(0,-1,p,n,count,prior)?.filter(q=>q.first===first)
assert.deepEqual(grahamSpan.slice(0,2),[n,count])
assert.deepEqual(ranges()?.map(q=>[q.first,q.end,JSON.stringify(q.r)]),
  [[first,first+length,JSON.stringify(current)]])
assert(!ranges([{first:first-1,end:first+2,r:null}])?.length)
const city=outlook(page).city
const retained=q=>q>=first&&q<first+length
assert(!city.index.some(retained))
// Fail the digest at one vertex on the far side, decode the previous
// packed mesh, then restore that coordinate before casting the rays.
p[first]^=1
assert(!ranges()?.length)
const original=outlook(page).city
original.position[first*3]^=1
p[first]^=1
assert(original.index.some(retained))

area(881,-1080,185)
const owner=w=>[...w.houses(925,-1130,3)].find(m=>m.id===id)
const host=owner(world),former=district()
former.area(881,-1080,185)
const oldSheet=former.get(key)
oldSheet.b[oldSheet.b.indexOf(target(oldSheet.b))]=before
const old=owner(former.world)
assert(partyPlan(host.r)&&old.r===before)

const probes=[[5,1,31.768],[4,16,31.767],[17,2,30.788],[17,19,28.137],
  [25,6,31.295],[25,12,27.22],[34,8,27.447],[41,10,28.071],
  [31,-.74,25.15],[41,-.78,25.15],[18,-.22,30.678],[.84,1,31.56],
  [8.53,20.14,32.71]].map(([u,v,h])=>[...point(u,v),h])
const laser=process.argv[2]&&JSON.parse(readFileSync(process.argv[2],'utf8'))
if(laser)assert(laser.length>8300)
// Trace through the actual corner glazing and into one furnished room.
// The street sees a long view along V from the front and along U from
// the west. An eye-level view crosses the room through both panes.
function checkCafe(b,parts){
  const glass=parts.find(q=>q.id==='balustrade'),room=parts.find(q=>q.id==='archAisle')
  if(b.level===2){assert(!glass&&!room);return}
  assert.equal(glass.i.length,18)
  assert(glass.u.every((v,i)=>v===(i%2?4096:-9)))
  assert(room.i.length>1600)
  const at=(u,h,v)=>{
    const [x,z]=point(u,v)
    return new Vector3(x-b.ox,h,z-b.oz)
  }
  function hit(part,start,end,both=false){
    const ray=new Ray(start,end.clone().sub(start).normalize()),out=new Vector3()
    const a=new Vector3(),c=new Vector3(),d=new Vector3(),{p,i}=part
    let t=Infinity
    for(let k=0;k<i.length;k+=3){
      a.fromArray(p,i[k]*3)
      c.fromArray(p,i[k+1]*3)
      d.fromArray(p,i[k+2]*3)
      if(ray.intersectTriangle(a,c,d,!both,out))t=Math.min(t,out.distanceTo(start))
    }
    return t
  }
  const check=(part,a,c,d)=>assert(Math.abs(hit(part,a,c,part===glass)-d)<.005)
  const west=at(0,24.33,6.21),north=at(8,24.33,6.21)
  check(glass,west,north,1.45+.124*6.21+.047*Math.hypot(.124,1))
  check(room,west,north,9.963)
  for(const x of [3.427,6.979]){
    const a=at(x,24.029,-1),c=at(x,24.029,2)
    check(glass,a,c,x<4?1.072:1.271)
    const distance=hit(room,a,c)
    if(x>4)assert(Math.abs(distance-25.138)<.005)
    else{
      assert.equal(distance,Infinity)
      const back=at(x,24.029,24)
      check(glass,back,a,24-(x-1.45-.047*Math.hypot(.124,1))/.124)
    }
  }
  let grade=0
  for(let v=.31;v<24.4;v+=.17)for(let u=1.57+.124*v;u<9.68+.042*v;u+=.17){
    const [x,z]=point(u,v)
    grade=Math.max(grade,b.ground(x,z))
  }
  assert(grade+.132<22.519)
  for(const [u,v,y]of [[3.021,1.419,.767],[5.641,4.191,.788],[8.26,8.62,1.051],
    [2.47,5.26,1.062],[6.877,6.103,0],[5.717,15.09,0]]){
    const [x,z]=point(u,v)
    assert(b.ground(x,z)+.132<22.534)
    check(room,at(u,24.183,v),at(u,22,v),1.649-y)
  }
}
function mesh(level,prior){
  const control=rays(probes,true),audit=laser&&rays(laser,true)
  function check(p,index,x,z,scale=1){
    assert(p.every(Number.isFinite))
    control.mesh(p,index,x,z,scale)
    audit?.mesh(p,index,x,z,scale)
  }
  if(level===3){
    const q=prior?original:city
    check(q.position,q.index,600,-600,1/32)
  }else{
    const w=prior?former.world:world,h=prior?old:host
    const b=new District(w,h.x-.01,h.z-.01,.02,level,2)
    homes(b)
    const parts=b.finish().parts
    for(const q of parts)check(q.p,q.i,b.ox,b.oz)
    if(!prior){
      checkCafe(b,parts)
      assert(parts.find(q=>q.id==='urbanGlass').i.length>370)
      const count=parts.reduce((n,q)=>n+q.i.length/3,0)
      assert(count<15000)
      assert(!Array.from(shoppingBlock(b,h).fronts.values()).some(a=>
        a.units.some(u=>u.x<864.4&&u.z> -1104.6)))
    }
  }
  if(!prior)assert(control.error().every(q=>q<.034),JSON.stringify(control.error()))
  if(!audit)return
  const errors=audit.error().filter(Number.isFinite).sort((a,b)=>a-b)
  return [errors.reduce((a,b)=>a+b)/errors.length,errors[Math.floor(errors.length*.9)],laser.length-errors.length]
}
for(let level=0;level<=3;level++){
  const after=mesh(level,false)
  if(!laser)continue
  const baseline=mesh(level,true)
  console.log(level,laser.length,baseline,after)
  assert(after[0]<.32&&after[0]<baseline[0]*.2)
  assert(after[1]<.35&&after[2]===0)
}

function painted(tile,far){
  const marks=[]
  function collect(x,z){marks.push([x,z+(far?tile.z:0)])}
  const g={moveTo:collect,lineTo:collect,beginPath(){},closePath(){},fill(){},stroke(){},save(){},restore(){}}
  courtPaint(g,tile,far)
  return marks
}
// Verify the masked floor beneath the uphill corner. Grass roots use
// the blue channel of the near ground texture to exclude paving.
const floors=[]
const g={beginPath(){this.p=[]},moveTo(x,z){this.p.push([x,z])},
  lineTo(x,z){this.p.push([x,z])},closePath(){},save(){},restore(){},stroke(){},
  fill(){if(this.fillStyle==='#00edbf')floors.push(this.p)}}
courtPaint(g,s)
const inside=([x,z])=>floors.some(poly=>poly.every(([a,c],i)=>{
  const [u,v]=poly[(i+1)%poly.length]
  return (u-a)*(z-c)-(v-c)*(x-a)<=0
}))
for(let v=.29;v<5.7;v+=.2)for(let u=6;u<9.58+.042*v;u+=.17)assert(inside(point(u,v)))
const paint=painted(s,false)
assert(paint.length>70)
assert.deepEqual(painted(unpackSheet(raw),true),paint)
assert(!painted({...s,a:[]},true).length)

// Preserve the mapped Graham Street alignment, crossing aisle and
// public footway below the sun shades. The garage has a solid back.
let sampled=0
for(const seg of world.segments(878,-1076,52)){
  if(![4309646,579039187,1082248191,945298985].includes(seg.id))continue
  for(let t=.12;t<seg.len;t+=.2)for(const d of [-.5,0,.5]){
    const x=seg.ax+t*seg.tx+d*seg.tz,z=seg.az+t*seg.tz-d*seg.tx
    if(Math.abs(x-879)>28||Math.abs(z+1081)>25)continue
    assert(!world.blocked(x,z,.167),seg.id+' at '+x+', '+z)
    sampled++
  }
}
assert(sampled>870)
for(let v=.15;v<23.6;v+=.25){
  assert(!world.blocked(...point(.87+.124*v,v),.23))
  assert(world.blocked(...point(1.76+.124*v,v),.048))
}
for(const u of [17.81,19.61,21.17]){
  for(let v=-2;v<3.58;v+=.25)assert(!world.blocked(...point(u,v),.199))
  assert(world.blocked(...point(u,4.14),.063))
}
for(const u of [4.5,14.3,22.36,33])assert(world.blocked(...point(u,.42),.14))

const trees=[],cars=[]
let lamps=0
for(let i=14;i<=15;i++)for(let j=-19;j<=-18;j++){
  const b=new District(world,i*60,j*60,60,0,2)
  const all=survey(b,31)
  all.nodes=junctions(b)
  signposts(b,all)
  utilities(b,all)
  lamps+=all.columns.filter(q=>b.covers(q.x,q.z)&&Math.hypot(q.x-861.11,q.z+1079.56)<.2).length
  for(const t of correctedTrees(b))if(t.street==='Graham Street')trees.push(t)
  parkingCars(b)
  cars.push(...b.cars)
  for(const [shape,code] of courtBays){
    const pose=bayPose(s,shape,code)
    if(!b.covers(pose.x,pose.z))continue
    assert(inSpace(s,shape,pose))
    const car=bayCar(b,pose)
    assert(car&&car.every(Number.isFinite))
    const len=lengthOf(pose.id,pose.kind)
    for(const t of [-len*.5,len*.5])for(const d of [-.99,.99]){
      const x=pose.x+t*pose.tx+d*pose.tz,z=pose.z+t*pose.tz-d*pose.tx
      assert(!world.blocked(x,z,.09))
    }
  }
}
assert(lamps===1&&trees.length===2)
for(const level of [0,1,2]){
  const b=new District(world,840,-1080,60,level,2),ctx=common(b),parked=[]
  for(const [shape,code] of courtBays){
    const pose=bayPose(s,shape,code),vehicle=support(b,pose)
    assert(vehicle&&!conflict(ctx,vehicle))
    assert(!parked.some(q=>overlaps(q,vehicle)))
    parked.push(vehicle)
  }
}
for(const [shape,code]of courtBays){
  const {id}=bayPose(s,shape,code)
  assert.equal(cars.filter(q=>q[0]===id).length,1)
}
console.log('Graham Street party walls and graded parking court verified',sampled)
