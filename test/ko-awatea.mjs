// node test/ko-awatea.mjs [laser.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {homes} from '../src/auckland/homes.js'
import {treesIn} from '../src/auckland/forest.js'
import {falsePeak} from '../src/auckland/vegetation-returns.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {point,awateaID,awateaPlan,awateaAprons} from '../src/auckland/architecture-awatea-plan.js'
import {slabOutlook,addSlabs} from '../src/auckland/architecture-slab-additions.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {forecourts} from '../src/auckland/streetscape-access.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {within} from '../src/auckland/world.js'
import {loadChanges} from '../scripts/auckland/canopy-tables.mjs'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'

const key='6_9',{world,area,get}=district()
const file=name=>gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const raw=file('sheets/'+key),s=get(key)
const current=s.b.find(awateaPlan)
assert(current)
assert.equal(structureStamp(current),360970432)
for(const page of [s,unpackSheet(raw,false),unpackSheet(raw,true)]){
  assert.deepEqual(page.b.filter(q=>q[0]===awateaID),[current])
  assert.equal(structureStamp(page.b.find(q=>q[0]===4084315)),2539895263)
  assert.equal(structureStamp(page.b.find(q=>q[0]===4084317)),2381868138)
}
assert(!JSON.parse(file('skyline')).skyline.some(([i,j,b])=>i===6&&j===9&&b.some(r=>r[0]===awateaID)))
const other=()=>({b:s.b.filter(r=>r[0]!==awateaID),r:s.r})
for(const change of [
  q=>q.b.find(r=>r[0]===4084315)[1][0]++,
  q=>q.b.push(current),
  q=>q.r.find(r=>r[0]===1378568989)[7][0]++,
  q=>q.r.find(r=>r[0]===604385468)[2]++
]){
  const candidate=structuredClone(other())
  change(candidate)
  const old=structuredClone(candidate.b)
  addSlabs(6,9,candidate)
  assert.deepEqual(candidate.b,old)
}
const altered=structuredClone(current)
altered[3]++
assert(!awateaPlan(altered))
assert(!awateaAprons({...s,b:[altered]},[]).length)

const page=file('outlook/'+key)
const offset=16+14*page.readUInt32LE(8)
const n=page.readUInt32LE(offset),count=page.readUInt32LE(offset+4)
const p=page.subarray(offset+8,offset+8+n*16+count)
const signed=registeredBuildings(6,9,p,n,count)
const record=signed.filter(q=>q.r?.[0]===awateaID)
assert.deepEqual(record,[{first:n,end:n,r:current,parts:[]}])
assert.equal(slabOutlook(6,9,p,n,count,signed),signed)
const prior=signed.filter(q=>q!==record[0])
assert.equal(slabOutlook(6,9,p,n,count+1,prior),prior)
for(const k of [0,3*n+100,6*n-1]){
  p[k]^=1
  assert.equal(slabOutlook(6,9,p,n,count,prior),prior)
  p[k]^=1
}

area(8084,11924,180)
const {city,trees}=outlook(page)
const scene=outlook(page,false,loadChanges())
for(const grid of [trees,scene.trees]){
  for(let j=0;j<grid.stem.length;j+=4)assert(
    Math.hypot(grid.stem[j]-8096.5,grid.stem[j+2]-11915.5)>.04||grid.stem[j+3]!==12.75)
}
const t=[...world.trees(8096.5,11915.5,.2)][0]
assert(t&&falsePeak(t))
for(const flag of ['tagged','reference','inferred'])assert(!falsePeak({...t,[flag]:true}))
assert(!falsePeak({...t,h:t.h+.2}))
const approach=[...forecourts(world,8084,11914,39)].filter(q=>q.entrance===awateaID)
const far=awateaAprons(s,[])
assert.equal(approach.length,1)
assert.equal(far.length,1)
const walk=approach[0].points
const packed=far[0][2]
for(const [i,[x,z]] of walk.entries())
  assert(Math.hypot(7200+.1*packed[2*i]-x,10800+.1*packed[2*i+1]-z)<.071)
const plantKeys=new Set()
let treesByDoor=0
for(let i=134;i<=135;i++)for(let j=198;j<=199;j++){
  const b=new District(world,i*60,j*60,60,0,2)
  treesIn(b)
  for(const q of b.crowns){
    assert.notEqual(q.key,t.key)
    const x=b.ox+q.x,z=b.oz+q.z
    assert(!within(walk.flat(),x,z))
    if(!q.vessel||Math.hypot(x-8085,z-11909)>14)continue
    assert(!plantKeys.has(q.key)&&!world.blocked(x,z,.18))
    plantKeys.add(q.key)
    if(q.form==='verge')treesByDoor++
    const soil=x<8082?8.926:groundAt(b,x,z)
    assert(q.y<=soil&&soil-q.y<.15)
  }
}
assert.equal(plantKeys.size,59)
assert.equal(treesByDoor,2)

const host=[...world.houses(8084,11924,3)].find(q=>q.id===awateaID)
assert(host)
const ground=new District(world,host.x-.01,host.z-.01,.02,0,2)
homes(ground)
function clear(x,z){
  return !world.blocked(x,z,.21)&&!ground.obstacles.some(([a,b,w,h,yaw])=>{
    const s=Math.sin(yaw),c=Math.cos(yaw),u=x-a,v=z-b
    return Math.abs(u*c-v*s)<w+.24&&Math.abs(u*s+v*c)<h+.24
  })
}
let walked=0
for(const r of world.segments(8084,11914,31)){
  if(![604385468,1223128091,1223128093,1378568989].includes(r.id))continue
  for(let j=0;j<r.len;j+=.19){
    const x=r.ax+r.tx*j,z=r.az+r.tz*j
    if(Math.hypot(x-8084,z-11914)>34)continue
    for(const d of [-.5,0,.5]){
      assert(clear(x+r.tz*d,z-r.tx*d),String(r.id))
      walked++
    }
  }
}
assert(walked>700)
for(const [u,v] of [[8,1.4],[5,21],[13,20],[14,-5],[15,13.4],[23,11]])assert(world.blocked(...point(u,v),.05))
for(const [u,v] of [[5,-2],[10,0],[14,-8],[22,14],[-3,0],[18.7,14],[18.5,17]])assert(!world.blocked(...point(u,v),.14))
assert(world.roadAt(...point(9.35,-9.56),.3,r=>r.id===1378568989,true))
for(const d of [-.52,0,.52]){
  const gap=8.77-world.terrain(...point(6.52+d,.88))
  assert(gap>0&&gap<.133)
  for(let k=0;k<=50;k++){
    const t=k/50,p=point(6.52+2.61*(2*t-t*t)+d,.52-10.21*t)
    assert(within(walk.flat(),...p))
    assert(clear(...p))
  }
}

const control=[[2,0,20.285],[19,10,21.171],[14,14,21.652],[22,11,21.26],
  [3,14,16.157],[6,25,15.083],[14,19,14.169],[19,26,13.733],
  [3,-.47,20.243],[14,-6.6,12.196],[11,-2.2,11.781]].map(([u,v,h])=>[...point(u,v),h])
const laser=process.argv[2]&&JSON.parse(readFileSync(process.argv[2],'utf8'))
const counts=[]
for(const level of [0,1,2,3]){
  const verify=rays(control,true),sample=laser&&rays(laser,true)
  function check(p,index,x,z,scale=1){
    assert(p.every(Number.isFinite))
    verify.mesh(p,index,x,z,scale)
    sample?.mesh(p,index,x,z,scale)
  }
  if(level===3)check(city.position,city.index,7800,11400,1/32)
  else{
    const b=new District(world,host.x-.01,host.z-.01,.02,level,2)
    homes(b)
    const {parts,solids,labels}=b.finish()
    assert.equal(solids.length,4)
    assert.deepEqual(solids,ground.obstacles)
    assert.deepEqual(labels.map(q=>q[0]),level===2?[]:['KO AWATEA','54'])
    assert(parts.find(q=>q.id==='urbanGlass')?.i.length>=180)
    counts.push(parts.reduce((n,q)=>n+q.i.length/3,0))
    for(const q of parts)check(q.p,q.i,b.ox,b.oz)
  }
  assert(verify.error().every(h=>h<.025),JSON.stringify(verify.error()))
  if(sample){
    const errors=sample.error().sort((a,b)=>a-b)
    const mean=errors.reduce((a,b)=>a+b)/errors.length
    console.log(level,errors.length,mean,errors[Math.floor(errors.length*.5)],errors[Math.floor(errors.length*.95)])
    assert(Number.isFinite(mean)&&mean<.135&&errors[Math.floor(errors.length*.5)]<.036)
  }
}
assert(counts.every(n=>n>0&&n<1700))
console.log({walked,counts})
