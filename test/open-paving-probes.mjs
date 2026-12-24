// Exercise the actual worker solids, parking, measured planting and
// pedestrian floor along each reopened route in both directions.
import assert from 'node:assert/strict'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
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

export function verifyRanges(raw,key,i,j,page,count){
  const start=16+14*raw.readUInt32LE(8)
  const n=raw.readUInt32LE(start),size=raw.readUInt32LE(start+4)
  const p=raw.subarray(start+8,start+8+n*16+size)
  assert.deepEqual(page.slice(0,2),[n,size])
  assert.equal(page.length-2,count)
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
  }
  return count
}

// Follow the polyline around bends and choose its longest actual crossing.
function course(s,r,road,minLength,extra){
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
  if(!r)return {at,from:0,to:length}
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
  assert(extra>=0&&from>extra&&to<length-extra&&to-from>minLength)
  return {at,from,to}
}

export function walkingProbe(world,area){
  const eye={x:0,z:0}
  const app=Object.assign(Object.create(Stream.prototype),{
    world,groups:new Map(),marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
    gardenSteps:new GardenSteps(),view:{camera:{position:eye}},ready:[],stats:{compile:0}
  })
  let probes=0,metres=0,maxStep=0
  function walk(s,r,road,minLength=4.44,extra=1.4){
    const {at,from,to}=course(s,r,road,minLength,extra)
    area(...at((from+to)*.5),235)
    app.groups.clear()
    const {a,b,c,d}=r?pathBounds(r[1],.1,s.x,s.z):pathBounds(road[7],.05,s.x,s.z)
    const id=r?.[0]??road[0]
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
    // A whole clip follows the actual centreline to both endpoints.
    const sides=r?[-.38,0,.38]:[0]
    for(const side of sides)for(const sign of [-1,1]){
      let prior=null
      for(let d=0;d<=to-from+2*extra;d+=.152){
        const [x,z]=at(sign<0?to+extra-d:from-extra+d,side)
        const [u,v]=toVilla(x,z),floor=app.floor(u,v,prior)
        if(prior!=null){
          assert(!app.blocked(u,v,prior),'Blocked lane '+[id,x,z])
          maxStep=Math.max(maxStep,Math.abs(floor-prior))
        }
        eye.x=u;eye.z=v;prior=floor
        for(const [,,xx,,zz,yaw] of cars){
          const c=Math.cos(yaw),s=Math.sin(yaw),dx=x-xx,dz=z-zz
          assert(Math.abs(dx*c-dz*s)>=1.03||Math.abs(dx*s+dz*c)>=2.45,'Parked car '+id)
        }
        for(const t of trees)assert(Math.hypot(t.x-x,t.z-z)>=.53,'Trunk '+id)
        probes++
      }
    }
    metres+=to-from
  }
  const fullRoute=(s,road)=>walk(s,null,road,0,0)
  return {walk,fullRoute,stats:()=>({probes,metres,maxStep})}
}
