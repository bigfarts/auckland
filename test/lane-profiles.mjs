// node test/lane-profiles.mjs
import assert from 'node:assert/strict'
import * as T from 'three'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {raw} from './terrace-rays.mjs'
import {unpackSheet,toVilla} from '../src/auckland/archive.js'
import {laneProfiles} from '../src/auckland/streetscape-lane-survey.js'
import {fitLaneKerbs,fitTurnKerbs} from '../src/auckland/streetscape-road-fit.js'
import {forest} from '../src/auckland/outlook-build.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {correctedTrees,PlantingSite} from '../src/auckland/vegetation-sites.js'
import {missingCanopies} from '../src/auckland/vegetation-recovery.js'
import {streetNodes} from '../src/auckland/intersection.js'
import {observedYield,turnPaint} from '../src/auckland/streetscape-turn-paint.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {homes} from '../src/auckland/homes.js'
import {Stream} from '../src/auckland/stream.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'

const {world,get,area}=district()
area(-8386,-1594,332)
const b=new District(world,-8453,-1659,134,0,1)
const site=new PlantingSite(b,0)
const trees=Array.from(correctedTrees(b))
const stats={guarded:0,trees:0,road:Infinity,walk:Infinity,paint:0,samples:0,rise:0}
const route=[],sidewalk=[]
for(const [key,[ways,rings,,,{stems,span,width,bars}]] of Object.entries(laneProfiles)){
  const s=get(key),{i,j}=s
  const id=ways[0][0]
  const source=raw('sheets',key)
  const {r,c,p}=JSON.parse(source.subarray(-source.readUInt32LE(16)))
  const state=structuredClone({r,c,p})
  fitTurnKerbs(state,i,j)
  for(const perturb of [
    ...ways.map(([way])=>q=>q.r.find(row=>row[0]===way)[7][0]++),
    ...rings.map(([a,b])=>q=>q.c[a][b][0]++),
    q=>q.r.push(q.r.find(row=>row[0]===id))
  ]){
    const q=structuredClone(state)
    perturb(q)
    const clone=structuredClone(q)
    assert.equal(fitLaneKerbs(q,i,j),false)
    assert.deepEqual(clone,q)
    stats.guarded++
  }
  assert(fitLaneKerbs(state,i,j))
  assert(!fitLaneKerbs(state,i,j))
  const lane=rows=>rows.find(r=>r[0]===id)
  function nodes(q){
    const list=[]
    for(let k=0;k<q[7].length;k+=2)list.push([s.x+q[7][k]*.05,s.z+q[7][k+1]*.05])
    return list
  }
  const old=nodes(lane(r))
  const current=nodes(lane(state.r))
  let previous=-1
  for(const [x,z] of old){
    const k=current.findIndex(([u,v])=>x===u&&z===v)
    assert(k>previous)
    previous=k
  }
  if(!route.length)route.push(...current)
  else{
    assert(Math.hypot(current[0][0]-route[2][0],current[0][1]-route[2][1])<.001)
    route.push(current.at(-1))
    sidewalk.push(...nodes(state.r.find(row=>row[0]===ways[1][0])).slice(6,20))
  }
  for(const page of [s,unpackSheet(raw('sheets',key)),unpackSheet(raw('sheets',key),true,null,s.mesh)]){
    assert.deepEqual(page.c,state.c)
    assert(page.bermWay===id||page.bermWays?.includes(id))
    assert.equal(lane(page.r)[2],width)
    assert.deepEqual(lane(page.r),lane(state.r))
    assert.deepEqual(page.cornerBars,bars)
  }
  if(bars){
    const ends=Array.from(streetNodes(b)).flatMap(j=>j.in).filter(e=>observedYield(world,e))
    assert.equal(ends.length,bars.length)
    const strokes=[]
    let last
    const g={save(){},restore(){},beginPath(){},setLineDash(){},moveTo(x,z){last=[x,z]},
      lineTo(x,z){
        const [a,b]=last
        for(let m=0;m<=16;m++)
          assert(sealDistance(world,a+(x-a)*m/16,b+(z-b)*m/16)<0,'paint outside seal')
        last=[x,z]
      },
      stroke(){strokes.push([g.lineWidth,g.strokeStyle])},closePath(){},fill(type){assert.equal(type,'evenodd');stats.paint++}}
    turnPaint(g,s,b)
    assert.deepEqual(strokes,[[.293,'#ff00ff'],[.112,'#ff00ff'],[.114,'#ffffff']])
  }
  const packet=raw('outlook',key)
  const view=new DataView(packet.buffer,packet.byteOffset,packet.byteLength)
  const count=view.getUint32(8,true)
  const copied=Uint8Array.from(packet)
  copied[16+count*14+8+span[2]]^=1
  assert(!missingCanopies(i,j,count,new DataView(copied.buffer))?.some(t=>t.bermWay===id))
  const {stem,kind}=forest(i,j,count,view)
  for(const [x,z,y,h,r,type] of stems){
    const found=trees.filter(t=>Math.hypot(x-t.x,z-t.z)<.19)
    assert.equal(found.length,1)
    const [t]=found
    assert(t.bermWay===id&&Math.abs(t.y+t.h-y-h)<.004&&Math.abs(t.rx-r)<.004&&t.kind===type)
    assert(site.clear(x,z,.48,.56)&&!site.paved(x,z))
    const foot=world.roadAt(x,z,16,p=>p.k===12,true)
    stats.walk=Math.min(stats.walk,foot.d-foot.road.half)
    stats.road=Math.min(stats.road,sealDistance(world,x,z))
    let hits=0
    for(let k=0;k<stem.length;k+=4)if(Math.hypot(stem[k]-x,stem[k+2]-z)<.027){
      assert(Math.abs(stem[k+1]+stem[k+3]-y-h)<.142&&kind[k]===(type===4?7:type))
      hits++
    }
    assert.equal(hits,1)
    stats.trees++
  }
}

const camera={position:new T.Vector3()}
const app=Object.assign(Object.create(Stream.prototype),{world,marina:{},traffic:{used:false},trains:{},
  obstacles:new Map(),groups:new Map(),gardenSteps:new GardenSteps(),view:{camera}})
homes(b)
streetscape(b)
// The sign sits behind a crown in the approach views. Check for one
// board near the observed white post, even if its face is obscured.
const signs=b.labels.filter(([f,x,,z])=>f.type==='give'&&
  Math.hypot(b.ox+x+8344.210,b.oz+z+1568.841)<.56)
assert.equal(signs.length,1)
const data=b.finish()
app.gardenSteps.rebuild([data])
const obstacles=data.solids.map(([x,z,w,d,a])=>({x,z,w,d,s:Math.sin(a),c:Math.cos(a)}))
for(const path of [route,sidewalk])for(const track of [path,path.slice().reverse()]){
  let prior
  for(let k=1;k<track.length;k++){
    const [a,b]=track[k-1],[u,v]=track[k]
    const n=Math.ceil(Math.hypot(u-a,v-b)/.06)
    for(let t=0;t<=n;t++){
      const g=a+(u-a)*t/n,h=b+(v-b)*t/n
      const [x,z]=toVilla(g,h),y=app.floor(x,z,prior)
      app.obstacles.set(Math.floor(g/12)*65536+Math.floor(h/12),obstacles)
      camera.position.set(x,y+1.67,z)
      if(prior!=null){
        stats.rise=Math.max(stats.rise,Math.abs(y-prior))
        assert(!app.blocked(x,z,prior),'Obstruction at '+[g,h])
      }
      if(path===route)assert(sealDistance(world,g,h)<-1.93)
      else{
        // The last point is the shared endpoint of the tagged crossing.
        const [ex,ez]=sidewalk.at(-1)
        assert(sealDistance(world,g,h)>(Math.hypot(g-ex,h-ez)<1.2?0:.72))
      }
      prior=y
      stats.samples++
    }
  }
}
console.log('Clipped lane profiles',stats)
assert(stats.guarded>=19&&stats.paint===1&&stats.trees===8)
assert(stats.road>.89&&stats.walk>.46&&stats.samples>7000&&stats.rise<.16)
