// node test/manurewa-central.mjs [laser.json] [sails.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {rewaBlocks,rewaBlock,schoolPoint,schoolSource,rewaLanes,registerRewa}
  from '../src/auckland/architecture-rewa-plan.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {falsePeak} from '../src/auckland/vegetation-returns.js'
import {treesIn} from '../src/auckland/forest.js'
import {rewaGround,rewaPlayingSurface} from '../src/auckland/architecture-rewa-ground.js'
import {within} from '../src/auckland/world.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'
import {packRoofs} from '../scripts/auckland/packed-roofs.mjs'

const {area,get,world}=district(),s=get('10_15')
const read=name=>gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/'+name+'/10_15.js',import.meta.url),'utf8').split('"')[3],'base64'))
const raw=read('sheets'),page=read('outlook')
const original=()=>JSON.parse(raw.subarray(-raw.readUInt32LE(16)))
for(const sheet of [s,unpackSheet(raw),unpackSheet(raw,true)]){
  // The Rogers Road replacement adds one dwelling on this same sheet.
  assert.equal(sheet.b.length,1989)
  assert.deepEqual(sheet.b.filter(rewaBlock),rewaBlocks.map(q=>q.row))
  for(const r of rewaBlocks)assert.equal(sheet.b.filter(row=>row[0]===r.id).length,1)
  for(const [id] of schoolSource)if(id>0)assert(!sheet.b.some(r=>r[0]===id))
  for(const id of [4174154,4174850,4174852])assert(sheet.b.some(r=>r[0]===id))
}
const staff=q=>q.a.find(r=>r[1]==='Manurewa Central Primary School')
for(const change of [
  ...schoolSource.map(([id])=>q=>{q.b.find(r=>r[0]===id)[7]++}),
  ...rewaLanes.map(([id])=>q=>{q.r.find(r=>r[0]===id)[7][0]++}),
  q=>staff(q)[2][3]++,q=>q.b.find(r=>r[0]===4174154)[1][1]++
]){
  const q=original()
  change(q)
  const count=q.b.length,before=JSON.stringify(q.b)
  registerRewa(q)
  assert.equal(q.b.length,count)
  assert.equal(JSON.stringify(q.b),before)
}
const at=16+14*page.readUInt32LE(8),n=page.readUInt32LE(at),size=page.readUInt32LE(at+4)
const p=page.subarray(at+8),{city,trees}=outlook(page)
const amendments=()=>registeredBuildings(10,15,p,n,size)||[]
const amended=amendments()
assert.deepEqual(amended.filter(q=>q.r&&rewaBlock(q.r)).map(q=>q.r),rewaBlocks.map(q=>q.row))
const reserved=new Uint8Array(n),old=original().b
for(const [i,record] of schoolSource.entries()){
  const [first,len]=record.at(-1),end=first+len
  assert(amended.some(q=>q.first===first&&q.end===end&&(!q.r||rewaBlock(q.r))))
  reserved.fill(i+1,first,end)
  for(const k of [first,2*n+first+(len>>1),5*n+end-1]){
    p[k]^=1
    assert(!amendments().some(q=>q.r&&rewaBlock(q.r)))
    p[k]^=1
  }
}
assert(city.index.every(k=>!reserved[k]))
// No original triangle touches two ranges or belongs to both a removed
// volume and a retained neighbour. Decoding uses signed byte deltas.
let cursor=0
for(let k=0;k<size;k+=3){
  const before=reserved[cursor+=p.readInt8(16*n+k)]
  assert.equal(reserved[cursor+=p.readInt8(16*n+k+1)],before)
  assert.equal(reserved[cursor+=p.readInt8(16*n+k+2)],before)
}
assert(packRoofs(10,15,rewaBlocks.map(q=>q.row)).length>1000)

area(12659,18355,208)
const buildings=[...world.houses(12659,18355,126)].filter(m=>rewaBlock(m.r))
assert.equal(buildings.length,6)
const laser=process.argv[2]&&JSON.parse(readFileSync(process.argv[2],'utf8'))
const shade=process.argv[3]&&JSON.parse(readFileSync(process.argv[3],'utf8'))
const under=[]
for(const [l,t,r,d] of [
  [28.46,15.67,28.46,39.45],[23.92,15.05,31.86,16.18],[55.1,15,63.88,16.04],
  [106.55,22.84,111.98,21.82],[111.98,21.82,112.1,19.67],
  [2.99,21.56,6.76,21.56],[10.66,23.91,13.36,23.91],[17,24.2,22,24.2]
])for(let i=0;i<=120;i++)under.push(schoolPoint(l+(r-l)*i/120,t+(d-t)*i/120))
const controls=[]
for(const {point,low,high} of rewaBlocks){
  for(const [u,v] of [[-11,-5],[11,-5],[0,-.1],[8,2],[-11,6]]){
    controls.push([...point(u,v),v<0?high+.3235*v:low-.1035*v])
  }
}
const previous=old.filter(r=>schoolSource.some(([id])=>id===r[0]))
for(const level of [0,1,2,3]){
  const test=rays(controls,true),extra=laser&&rays(laser,true)
  const supports=[],clearances=rays(under,'levels'),fabric=shade&&rays(shade,true)
  const mesh=(...args)=>{
    test.mesh(...args)
    extra?.mesh(...args)
    clearances.mesh(...args)
    fabric?.mesh(...args)
  }
  if(level===3)mesh(city.position,city.index,12600,18600,1/32)
  else for(const host of buildings){
    const b=new District(world,host.x-.5,host.z-.5,1,level,2)
    homes(b)
    const {parts,solids,labels}=b.finish()
    assert(!labels.length)
    assert.equal(solids.length,rewaBlock(host.r).index===0?26:8)
    supports.push(...solids)
    assert(parts.some(q=>q.id==='urbanGlass'&&q.i.length>=18*6))
    assert(parts.reduce((n,q)=>n+q.i.length/3,0)<(rewaBlock(host.r).index===0?2920:1800))
    for(const q of parts){
      assert(q.p.every(Number.isFinite))
      mesh(q.p,q.i,b.ox,b.oz)
    }
  }
  assert(test.error().every(e=>e<.051),JSON.stringify(test.error()))
  const top=clearances.error()
  for(const [k,[x,z]] of under.entries()){
    const h=top[k]-world.terrain(x,z)
    assert(h>2.23&&h<6.8,JSON.stringify([x,z,h]))
    assert(!world.blocked(x,z,.196))
    assert(!supports.some(([u,v,w,d])=>Math.abs(u-x)<w+.22&&Math.abs(v-z)<d+.22))
  }
  if(fabric){
    const e=fabric.error().sort((a,b)=>a-b),miss=e.filter(x=>!Number.isFinite(x)).length
    const med=e[Math.floor(.5*e.length)],p95=e[Math.floor(.95*e.length)]
    console.log('fabric',level,e.length,miss,med,p95)
    assert(miss<=.012*e.length&&med<.04&&p95<.12)
  }
  if(extra){
    const e=extra.error().sort((a,b)=>a-b),med=e[Math.floor(e.length*.5)]
    const mean=e.reduce((a,b)=>a+b,0)/e.length,p95=e[Math.floor(.95*e.length)]
    console.log(level,e.length,med,mean,p95,e.filter(x=>x>.3).length)
    assert(med<.034&&mean<.072&&p95<.108)
  }
  let paths=0,opened=0
  const clear=([x,z])=>{
    assert(!world.blocked(x,z,.223),JSON.stringify([x,z]))
    assert(!supports.some(([u,v,w,h])=>Math.abs(u-x)<w+.24&&Math.abs(v-z)<h+.24))
    if(previous.some(q=>within(q[1],x-s.x,z-s.z,.1)))opened++
    paths++
  }
  for(const {point} of rewaBlocks){
    assert(world.blocked(...point(0,0),.11))
    for(let j=0;j<=100;j++){
      clear(point(-5.7+j*.17,6.69))
      clear(point(-12.41+j*.058,7.92))
    }
  }
  for(const [l,t,r,d] of [
    [28.46,15.67,28.46,37.45],[23.92,15.05,31.86,16.18],[55.1,15,62,16.04],
    [8,32,26.48,32],[43,21.12,77,21.12],[96,2,96,16]
  ])for(let j=0;j<=100;j++)clear(schoolPoint(l+(r-l)*j/100,t+(d-t)*j/100))
  console.log('pedestrian samples',paths,opened)
  assert.equal(opened,598)
}

// Do not remove a tagged tree, a remeasured peak or the genuine trees
// bordering the classroom row. Check the packed tree positions as well.
const peaks=[...world.trees(12657,18355,126)]
const changed=peaks.filter(falsePeak)
assert.equal(changed.length,18)
for(const t of changed){
  for(const flag of ['tagged','reference','inferred'])assert(!falsePeak({...t,[flag]:true}))
  assert(!falsePeak({...t,h:t.h+.2}))
}
function stem(x,z){
  for(let i=0;i<trees.stem.length;i+=4){
    if(Math.abs(trees.stem[i]-x)+Math.abs(trees.stem[i+2]-z)<.02)return true
  }
  return false
}
for(const t of changed)assert(!stem(t.x,t.z))
for(const [x,z] of [[12650,18334],[12630,18338],[12652,18367]]){
  const t=peaks.find(q=>q.x===x+.5&&q.z===z+.5)
  assert(t&&!falsePeak(t)&&stem(t.x,t.z))
}
for(const site of [null,s]){
  const b=new District(world,12600,18314,179,0,1)
  const transforms=[],grids=[]
  const g=new Proxy({
    transform(...args){transforms.push(args)},
    rotate(a){grids.push(a)}
  },{get:(obj,k)=>obj[k]??(()=>{})})
  rewaGround(g,b,0,site)
  assert.equal(transforms.length,7)
  assert.equal(grids.length,site?0:5)
  for(const [k,args] of transforms.entries()){
    const [c,d,m,n,x,z]=args
    assert(Math.abs(c-n)+Math.abs(d+m)<1e-6)
    const loc=k?rewaBlocks[k-1].point:schoolPoint
    const [u,v]=loc(0,0)
    assert(Math.abs(x+(site?.x??0)-u)+Math.abs(z+(site?.z??0)-v)<1e-6)
  }
}
rewaGround(null,null,0,{i:10,j:15,b:old})
for(const spot of [[8.67,18.8],[6.21,25.03],[12.54,28.06],[26.09,22.7],[96,10]]){
  assert(rewaPlayingSurface(world,...schoolPoint(...spot)))
  assert(!rewaPlayingSurface({at:()=>({b:old})},...schoolPoint(...spot)))
}
for(const spot of [[38,25.03],[48.13,-6.44],[28.05,-9.99],[31.68,26.11]])
  assert(!rewaPlayingSurface(world,...schoolPoint(...spot)))
for(const level of [0,1]){
  const b=new District(world,12600,18300,180,level,2)
  treesIn(b)
  for(const t of b.crowns){
    if(['flax','shrub','sedge'].includes(t.form))
      assert(!rewaPlayingSurface(world,b.ox+t.x,b.oz+t.z))
  }
  for(const key of [2042519594,1004830028,250208350])assert(b.crowns.some(t=>t.key===key))
}
