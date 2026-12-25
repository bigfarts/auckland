// Exercise the actual kerb, private frontage and thresholds in both directions.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {districtHeights} from './district-heights.mjs'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {homes} from '../src/auckland/homes.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {garageToStreet} from '../src/auckland/architecture-turnouts.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {hedgerows} from '../src/auckland/streetscape-lots.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {accessPaths,frontagePlan} from '../src/auckland/streetscape-access.js'
import {finishFor} from '../src/auckland/access-surface.js'
import {nearSegment} from '../src/auckland/world.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {roadLayers,gridSampler} from '../src/auckland/paving.js'
import {apronVertex} from '../src/auckland/quay-profile.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {createKerbs} from '../src/auckland/streetscape-curbs.js'
import {retain} from '../src/auckland/streetscape-cut.js'
import {meshVertex,groundStep} from '../src/auckland/streetscape-height.js'
import {markings} from '../src/auckland/streetscape-markings.js'
import {GardenSteps,rampTiles,rampFloor} from '../src/auckland/streetscape-stair-index.js'
import drives from '../src/auckland/architecture-long-drives.js'

const {world,area}=district(),groups=new Map()
const stream=Object.assign(Object.create(Stream.prototype),{world,groups,marina:{},
  traffic:{used:false},trains:{},obstacles:new Map(),gardenSteps:new GardenSteps()})
const cases=[[4110394,7480.8,10545.1],[3656532,-12084.48,4545.26],[3732966,-9403.30,-1979.8]]
const ids=new Set()
let clearance=0,walks=0,maxStep=0,ramp=0
for(const [id,x,z] of cases){
  area(x,z,245)
  const m=world.houses(x,z,6,true).find(m=>m.id===id)
  const local=new District(world,x-48,z-48,96,0,1)
  const f=frontage(local,m),g=f.garage,record=drives.get(id)
  assert(Math.hypot(g.x-x,g.z-z)<.01)
  assert(!frontagePlan(local,m))
  assert(!garageToStreet(world,m,{...f,garage:{...g,w:g.w+.5}},record))
  assert(!garageToStreet(world,m,{...f,door:{}},record))
  for(const k of [0,1,2]){
    const stale=record.slice()
    stale[k]++
    assert(!garageToStreet(world,m,f,stale))
  }
  const links=accessPaths(local).filter(a=>a.courtHouse===id)
  assert.equal(links.length,1)
  const [p]=links,{ax,az,bx,bz,half}=p
  assert(p.drive&&!p.joined&&p.fullPaving&&g.w<half*2)
  assert.equal(finishFor(p).kind,0)
  assert.equal(finishFor(p).strips,false)
  assert(!trunkInPath(ax,az,bx,bz,half,world))
  assert(Math.hypot(ax-g.x,az-g.z)<.01&&sealDistance(world,bx,bz)<-.32)
  const length=Math.hypot(bx-ax,bz-az),tx=(bx-ax)/length,tz=(bz-az)/length
  assert(length>27&&length<44)
  const point=(d,u=0)=>[ax+d*tx-u*tz,az+d*tz+u*tx]
  const fences=boundaryRuns(local,11).concat(hedgerows(local,11))
  const all=survey(local,8)
  for(const q of [...all.posts,...all.points])assert(nearSegment(q.x,q.z,ax,az,bx,bz)>(half+.08)**2)
  for(let d=.22;d<=length;d+=.09){
    const [a,c]=point(d)
    assert(!world.blocked(a,c,half-.01,q=>q.id!==id))
    for(const q of fences)assert(nearSegment(a,c,q.ax,q.az,q.bx,q.bz)>(half+.03)**2)
    clearance++
  }
  for(const level of [0,1]){
    const house=new District(world,m.x-.01,m.z-.01,.02,level,1)
    homes(house)
    stream.gardenSteps.rebuild([house.finish()])
    const i=Math.floor(bx/120),j=Math.floor(bz/120)
    const b=new District(world,i*120,j*120,120,level,1)
    const {items,kerbs}=roadLayers(b,2),cuts=markings(b).cuts
    const paths=accessPaths(b,3.76),step=groundStep(b),n=b.size/step+1
    assert.deepEqual(paths.find(a=>a.courtHouse===id),p)
    const y=new Float32Array(n*n),slope=new Int16Array(n*n*2)
    for(let u=0;u<n;u++)for(let v=0;v<n;v++){
      const X=b.ox+u*step,Z=b.oz+v*step
      y[u+v*n]=apronVertex(X,Z,meshVertex(b,X,Z,step),step)
    }
    const surface=gridSampler(b,y,n,step,retain(b,y,slope,n,step))
    createKerbs(b,kerbs,new Uint8Array(768*768*4),768,items,paths,cuts,surface)
    const heights=districtHeights([b])
    groups.clear()
    groups.set('ground'+i+'_'+j,{ramps:rampTiles(b.finish())})
    for(const side of [-.84,0,.84]){
      let seen=0
      for(const dir of [1,-1]){
        let prior
        for(let k=0,n=Math.ceil((length-.42)/.057);k<=n;k++){
          const d=.42+(length-.42)*(dir>0?k:n-k)/n
          const [u,v]=point(d,side),[a,c]=toVilla(u,v)
          const h=stream.floor(a,c,prior)
          if(prior!=null){
            assert(!stream.blocked(a,c,prior),'Blocked at '+id+' d='+d)
            maxStep=Math.max(maxStep,Math.abs(h-prior))
            walks++
          }
          prior=h
          if(length-d>1.7||rampFloor(groups,u,v,world.terrain(u,v))==null)continue
          let top=-Infinity
          heights(u,v,(name,y)=>{if(name==='kerb')top=Math.max(top,y)})
          assert(Math.abs(h+home.alt-top)<.0002,'Wrong ramp level at '+id)
          ramp++
          seen++
        }
      }
      assert(seen>8,'Missing kerb transition at '+id)
    }
  }
  ids.add(id)
}
assert.deepEqual(ids,new Set(drives.keys()))
assert(maxStep<.085)
console.log({clearance,walks,maxStep,ramp})
