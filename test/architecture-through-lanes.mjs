// Check both real source archives, then walk the restored carriageways
// against the same local solid, parking and planting data as a street worker.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {registeredBuildings,surveyBuildings} from '../src/auckland/architecture-registration.js'
import {applyReconciliation} from '../src/auckland/architecture-reconcile.js'
import {laneStamp,structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {lanePlans,laneRanges} from '../src/auckland/architecture-lane-data.js'
import {surveyedEaves} from '../src/auckland/architecture-eaves.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {airportObjects} from '../src/auckland/airport-build.js'
import {stationMeshes} from '../src/auckland/station-build.js'
import {motorwayMeshes} from '../src/auckland/viaduct.js'
import {stokesWalk} from '../src/auckland/stokes-boardwalk.js'
import {District} from '../src/auckland/batch.js'
import {toVilla} from '../src/auckland/archive.js'
import {Stream} from '../src/auckland/stream.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {within,pathBounds} from '../src/auckland/world.js'
import {homes} from '../src/auckland/homes.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {streetParking} from '../src/auckland/parking.js'
import {treesIn} from '../src/auckland/forest.js'
import {trafficLights} from '../src/auckland/traffic-lights.js'
import {bridgeMeshes} from '../src/auckland/bridges.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'

const {world,area,get}=district()
const eye={x:0,z:0}
const app=Object.assign(Object.create(Stream.prototype),{
  world,groups:new Map(),marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
  gardenSteps:new GardenSteps(),view:{camera:{position:eye}},ready:[],stats:{compile:0}
})
const ids=new Set()
let probes=0,metres=0,maxStep=0,spans=0

function read(page){
  const url=new URL('../Auckland-data/'+page+'.js',import.meta.url)
  return gunzipSync(Buffer.from(readFileSync(url,'utf8').split('"')[3],'base64'))
}

function checkEdits(s,original,road){
  const {i,j}=s
  assert.deepEqual(surveyBuildings(i,j,[structuredClone(original)]),[])
  assert.equal(surveyedEaves(s,original),original,'Duplicate roof correction')
  assert(!s.b.some(q=>q[0]===original[0]))
  for(const field of [0,1,2,4,7,null]){
    const modified=structuredClone(road),rows=[structuredClone(original)]
    if(field===7)modified[7][0]++
    else if(field===4)modified[4]|=2
    else if(field!=null)modified[field]++
    applyReconciliation(i,j,rows,false,field===null?undefined:[modified])
    assert.deepEqual(rows,[original],'An unverified road removed a building')
  }
  for(const field of [1,2,3,4,5,6,7,8,9,10,11,12,13]){
    const revised=structuredClone(original)
    if(field===1)revised[1][0]++
    else if(field===9)revised[9]='New'
    else if(field>=10)revised[field]=[[1,2,3,4,5,6]]
    else revised[field]++
    const rows=[structuredClone(revised)]
    applyReconciliation(i,j,rows,false,[road])
    assert.deepEqual(rows,[revised],'A later survey must take priority')
    assert.equal(surveyBuildings(i,j,[structuredClone(revised)]).length,1)
  }
}

function skyline(key,i,j){
  const raw=read('outlook/'+key)
  const start=16+14*raw.readUInt32LE(8)
  const n=raw.readUInt32LE(start),size=raw.readUInt32LE(start+4)
  const p=raw.subarray(start+8,start+8+n*16+size),page=laneRanges[key]
  assert.deepEqual(page.slice(0,2),[n,size])
  assert.equal(page.length-2,lanePlans[key].length)
  const edits=registeredBuildings(i,j,p,n,size),used=new Uint8Array(n)
  for(const k of outlook(raw,false).city.index)if(k<n)used[k]=1
  for(const [first,count] of page.slice(2)){
    assert(!used.subarray(first,first+count).includes(1),'Distant ghost '+key)
    assert.deepEqual(edits.filter(q=>q.first===first),[{first,end:first+count,r:null}])
    const matches=size=>registeredBuildings(i,j,p,n,size)?.some(q=>q.first===first)
    assert(!matches(size+1))
    p[first]^=1
    assert(!matches(size),'A changed mesh must survive')
    p[first]^=1
    spans++
  }
}

// Follow the polyline around bends and choose its longest actual crossing.
function course(s,r,road){
  const line=road[7],legs=[]
  let length=0
  for(let k=2;k<line.length;k+=2){
    const x=s.x+line[k-2]*.05,z=s.z+line[k-1]*.05
    const dx=(line[k]-line[k-2])*.05,dz=(line[k+1]-line[k-1])*.05,d=Math.hypot(dx,dz)
    if(d>.002)legs.push([x,z,dx/d,dz/d,length,length+d])
    length+=d
  }
  function at(t,w=0){
    const [x,z,u,v,a]=legs.find(q=>t<=q[5])??legs.at(-1)
    return [x+(t-a)*u+w*v,z+(t-a)*v-w*u]
  }
  const cuts=[]
  let open=null
  for(let t=0;t<length;t+=.065){
    const [x,z]=at(t)
    if(within(r[1],x-s.x,z-s.z,.1)){
      if(!open)cuts.push(open=[t,t])
      open[1]=t
    }else open=null
  }
  const [from,to]=cuts.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]))[0]
  assert(from>1.4&&to<length-1.4&&to-from>4.44)
  return {at,from,to}
}

function walk(s,r,road){
  const {at,from,to}=course(s,r,road)
  area(...at((from+to)*.5),235)
  app.groups.clear()
  const {a,b,c,d}=pathBounds(r[1],.1,s.x,s.z)
  const cars=[],trees=[]
  for(let i=Math.floor((a-7)/60);i<=Math.floor((c+7)/60);i++)
    for(let j=Math.floor((b-7)/60);j<=Math.floor((d+7)/60);j++){
      const tile=new District(world,i*60,j*60,60,0,1)
      for(const build of [homes,streetscape,stationMeshes,airportObjects,trafficLights,
          streetParking,bridgeMeshes,stokesWalk,motorwayMeshes])build(tile)
      treesIn(tile,true)
      cars.push(...tile.cars)
      trees.push(...correctedTrees(tile))
      app.groups.set(i+'_'+j,{solids:tile.obstacles,gardenSteps:tile.gardenSteps})
    }
  app.reindex=true
  app.apply(1)
  // Sample just beyond both old walls, at the centre and on either side.
  for(const side of [-.38,0,.38])for(const sign of [-1,1]){
    let prior=null
    for(let d=0;d<=to-from+2.8;d+=.152){
      const [x,z]=at(sign<0?to+1.4-d:from-1.4+d,side)
      const [u,v]=toVilla(x,z),floor=app.floor(u,v,prior)
      if(prior!=null){
        assert(!app.blocked(u,v,prior),'Blocked lane '+[r[0],x,z])
        maxStep=Math.max(maxStep,Math.abs(floor-prior))
      }
      eye.x=u;eye.z=v;prior=floor
      for(const [,,xx,,zz,yaw] of cars){
        const c=Math.cos(yaw),s=Math.sin(yaw),dx=x-xx,dz=z-zz
        assert(Math.abs(dx*c-dz*s)>=1.03||Math.abs(dx*s+dz*c)>=2.45,'Parked car '+r[0])
      }
      for(const t of trees)assert(Math.hypot(t.x-x,t.z-z)>=.53,'Trunk '+r[0])
      probes++
    }
  }
  metres+=to-from
}

for(const [key,entries] of Object.entries(lanePlans)){
  const s=get(key),raw=read('sheets/'+key)
  const {b:rows,r:roads}=JSON.parse(raw.subarray(-raw.readUInt32LE(16)))
  for(const [id,stamp,,kind,way,digest] of entries){
    assert(id>0&&!ids.has(id))
    ids.add(id)
    const r=rows.find(q=>q[0]===id)
    assert.equal(structureStamp(r),stamp)
    assert.equal(r[6],kind)
    const road=roads.find(q=>q[0]===way&&laneStamp(q)===digest)
    assert([8,9,21].includes(road[1])&&!(road[4]&6))
    checkEdits(s,r,road)
    walk(s,r,road)
  }
  skyline(key,s.i,s.j)
}
// Leave unmatched historical spans and crossings blocked by adjoining
// properties for separate review. A low centreline alone is insufficient.
for(const [key,id] of [['-4_2',4014150],['1_11',4084063],['1_13',4139502],['2_-5',3839148]]){
  assert(!ids.has(id)&&get(key).b.some(q=>q[0]===id))
}
assert.equal(ids.size,32)
assert.equal(spans,ids.size)
assert(maxStep<.06&&probes>15000&&metres>300)
console.log({plans:ids.size,spans,metres,probes,maxStep})
