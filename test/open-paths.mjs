// Old sheds on surveyed walking routes. Exercise current sheets, both
// archive readers, local solids, lights and parked vehicles.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {walkingProbe,verifyRanges} from './open-paving-probes.mjs'
import {unpackSheet} from '../src/auckland/archive.js'
import {within,pathBounds} from '../src/auckland/world.js'
import {lightGrid} from '../src/auckland/light-grid.js'
import {routePlans,routeRanges} from '../src/auckland/architecture-route-data.js'
import {laneFallback,laneStamp,structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import records from '../scripts/auckland/open-paths.json' with {type:'json'}

const {world,get,area}=district()
const {walk,stats}=walkingProbe(world,area)
const read=name=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))

// Decode an amended archive as a negative control. Keep a changed owner,
// access or local address even where all the other signatures still match.
function amended(raw,id,way,stamp,edit){
  const bytes=raw.readUInt32LE(16)
  const q=JSON.parse(raw.subarray(-bytes))
  const r=q.b.find(p=>p[0]===id)
  const path=q.r.find(p=>p[0]===way&&laneStamp(p)===stamp)
  edit(q,r,path)
  const body=Buffer.from(JSON.stringify(q))
  const next=Buffer.concat([raw.subarray(0,-bytes),body])
  next.writeUInt32LE(body.length,16)
  return unpackSheet(next).b.some(p=>p[0]===id)
}

function checkGround(s,r){
  const {x,z}=pathBounds(r[1],.1,s.x,s.z)
  const prior=Object.assign(Object.create(world),{tiles:new Map(world.tiles)})
  prior.tiles.set(s.i+'_'+s.j,{...s,b:[...s.b,r],houses:null,houseMasks:null,lots:null})
  const n=24,h=10,N=n*n,cells=new Uint32Array(h*N),control=new Uint32Array(h*N)
  const scan=(region,grid)=>lightGrid(region,grid,{n,h,below:4,spacing:1,ratio:1,quality:1},false,
    {x,z,y:r[2]*.1})
  const {x0,z0}=scan(world,cells)
  scan(prior,control)
  let clear=0,light=0
  for(let k=0;k<N;k++){
    const x=x0+k%n+.5,z=z0+Math.floor(k/n)+.5
    if(!within(r[1],x-s.x,z-s.z,.1))continue
    if(prior.blocked(x,z,0)&&!world.blocked(x,z,0))clear++
    for(let p=k;p<cells.length;p+=N)if(control[p]&&!cells[p])light++
  }
  assert(clear>0&&light>0,'Changed collision and shadow volume '+r[0])
}

let spans=0,inside=0,hold=0
for(const row of records){
  const [key,id,stamp,kind,way,digest]=row
  const s=get(key),raw=read('sheets/'+key),page=routePlans[key]
  const old=JSON.parse(raw.subarray(-raw.readUInt32LE(16))).b.find(p=>p[0]===id)
  assert.deepEqual(page.find(p=>p[0]===id).slice(0,6),[id,stamp,9,way,digest,0])
  assert(kind===9&&laneFallback(old,kind)&&structureStamp(old)===stamp)
  assert(row[7]<=75&&row[10]>=15&&row[11]>=5&&row[12]>=2&&row[13]>=14)
  assert(row[14]<=2230&&row[17]<=175&&row[22]>=1800&&row[23]>=row[10]-1)
  assert(row[24]<=row[17]&&row[25]>=9&&row[26]<=100)
  assert(!s.b.some(q=>q[0]===id),'Walk '+id)
  assert(!unpackSheet(Buffer.from(raw)).b.some(q=>q[0]===id),'Without roof file '+id)
  const road=s.r.find(q=>q[0]===way&&laneStamp(q)===digest)
  assert(road&&road[1]===row[18]&&!(road[4]&14))
  for(const change of [
    (q,r)=>r[1][0]++,
    (q,r)=>r[3]++,
    (q,r)=>r.push('shed'),
    (q,r)=>q.d.push([r[1][0]*.1+1,r[1][1]*.1+1]),
    (q,r,path)=>path[7][0]++,
    (q,r,path)=>path[4]|=8,
  ])assert(amended(raw,id,way,digest,change),'Keep a revised survey '+id)
  spans+=verifyRanges(read('outlook/'+key),key,s.i,s.j,routeRanges[key],page.length)
  walk(s,old,road,1.79,.89)
  checkGround(s,old)
  inside+=row[10]
  hold+=row[12]
}
const {metres,probes,maxStep}=stats()
assert.equal(spans,records.length)
assert(metres>70&&probes>3900&&maxStep<.07)
console.log({spans,inside,hold,metres,probes,maxStep})
