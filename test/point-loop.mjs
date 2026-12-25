// node test/point-loop.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla} from '../src/auckland/archive.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {treesIn} from '../src/auckland/forest.js'
import {schoolAprons} from '../src/auckland/school-grounds-data.js'
import {schoolCourts} from '../src/auckland/school-grounds.js'
import {fitPointLoop,pointLoopApron} from '../src/auckland/streetscape-point-loop.js'

const {world,area,get}=district()
const loop=784129611,spur=958298490
const associated=r=>r[0]===loop||r[0]===spur
function extract(j){
  const file=new URL('../Auckland-data/sheets/-7_'+j+'.js',import.meta.url)
  const raw=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
  return JSON.parse(raw.subarray(raw.length-raw.readUInt32LE(16))).r.filter(associated)
}
function path(r,j){
  const a=r[7],result=[]
  for(let i=0;i<a.length;i+=2)result.push([a[i]-168000,a[i+1]+24000*j])
  return result
}
const loaded={}
for(const j of [-6,-7]){
  const source=extract(j)
  for(const r of source){
    const copy=structuredClone(source)
    const item=copy[source.indexOf(r)]
    item[7][2]++
    const stale=structuredClone(copy)
    assert(!fitPointLoop(copy,j))
    assert.deepEqual(copy,stale)
  }
  assert(!fitPointLoop(source.slice(1),j))
  assert(!fitPointLoop(source.concat([source[0]]),j))
  if(j===-6)loaded.original=source.map(r=>path(r,j))
  assert(fitPointLoop(source,j))
  assert(!fitPointLoop(source,j))
  const actual=get('-7_'+j).r.filter(associated)
  assert.deepEqual(actual,source)
  loaded[j]=source.map(r=>path(r,j))
}
const [main,inner]=loaded[-6]
const [a,b,c]=loaded[-7]
assert.deepEqual(a,main.slice(0,9))
assert.deepEqual(b.slice(0,-3),main.slice(47))
assert.deepEqual(c,inner)
assert.deepEqual(inner[0],main[0])
assert.deepEqual(inner.at(-1),main[73])
assert.deepEqual(main[82],main[0])
assert.deepEqual(main.slice(83),loaded.original[0].slice(42))
area(-7558,-7171,300)
const plot=schoolAprons.find(([x,z])=>x===-7662&&z===-7211)
const [x,z,,,rings]=plot
const clipped=pointLoopApron(plot,world)
assert.deepEqual(clipped.slice(1),rings.slice(1))
assert.equal(clipped[0].length,162)
assert.equal(rings[0].length,262)
const stalePlot=structuredClone(plot)
stalePlot[4][0][2]++
assert.equal(pointLoopApron(stalePlot,world),stalePlot[4])
assert.equal(pointLoopApron(plot),rings)
const rows=world.at(x,z+15).r.filter(associated)
for(const row of rows){
  const changed=structuredClone(rows)
  changed[rows.indexOf(row)][7][2]++
  assert.equal(pointLoopApron(plot,{at:()=>({r:changed})}),rings)
}
const painted=[]
const pen={
  beginPath(){},
  moveTo(x,z){painted.push([x,z])},
  lineTo(x,z){painted.at(-1).push(x,z)},
  closePath(){},
  fill(rule){assert.equal(rule,'evenodd')},
}
schoolCourts(pen,new District(world,-7600,-7195,65,0,1),2,'#00c400')
assert.deepEqual(painted,clipped.map(r=>r.map((v,i)=>(i%2?z:x)+v*.05)))
loaded.apron={x,z,rings,clipped}
if(process.argv.includes('--model')){
  console.log(JSON.stringify(loaded))
  process.exit(0)
}

const stream=Object.assign(Object.create(Stream.prototype),{world,marina:{},obstacles:new Map(),
  traffic:{used:false},trains:{},view:{camera:{position:{x:0,y:0,z:0}}},gardenSteps:{at:()=>-Infinity,rebuild(){}},
  stats:{compile:0},ready:[],reindex:true,groups:new Map()})
const crowns=[]
for(let i=-64;i<=-63;i++)for(let j=-61;j<=-60;j++){
  const b=new District(world,i*120,j*120,120,0,1)
  streetscape(b)
  treesIn(b)
  for(const t of b.crowns)if(t.h>1)crowns.push({x:b.ox+t.x,z:b.oz+t.z})
  stream.groups.set(i*8192+j,{solids:b.obstacles})
}
stream.apply(1)

let metres=0,samples=0,slope=0,blocked=0,trees=0
const batch=new District(world,-7650,-7260,192,0,1)
for(const route of [main.slice(0,84),inner])for(let k=1;k<route.length;k++){
  const x=route[k-1][0]/20,z=route[k-1][1]/20
  const dx=route[k][0]/20-x,dz=route[k][1]/20-z
  const distance=Math.hypot(dx,dz)
  metres+=distance
  assert(distance>.6)
  const count=Math.ceil(distance/.15)
  let previous
  for(let n=0;n<=count;n++){
    const X=x+n*dx/count,Z=z+n*dz/count
    const y=groundAt(batch,X,Z)
    if(n)slope=Math.max(slope,Math.abs(y-previous)*count/distance)
    previous=y
    for(const offset of [-.24,0,.24]){
      const u=X+offset*dz/distance,v=Z-offset*dx/distance
      assert(world.roadAt(u,v,.01,r=>r.id===loop||r.id===spur))
      if(stream.blocked(...toVilla(u,v).slice(0,2)))blocked++
      if(crowns.some(t=>Math.hypot(t.x-u,t.z-v)<.4))trees++
      samples++
    }
  }
}
assert.equal(blocked,0)
assert.equal(trees,0)
assert(samples>8000&&Math.abs(metres-380)<.05&&slope<.25)
console.log({metres,samples,slope,blocked,trees})
