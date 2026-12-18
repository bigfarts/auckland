// Queen Street hotel. Walk both directions using the actual native
// movement code. Intersect the rendered slab triangles independently.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {home,toVilla} from '../src/auckland/archive.js'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {kiwi,kiwiLocal,kiwiPoint,kiwiGrade} from '../src/auckland/architecture-kiwi-plan.js'
import {commercial} from '../src/auckland/architecture-commercial.js'
import {roofColour} from '../src/auckland/homes.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {arcades} from '../src/auckland/architecture-arcades.js'
import {apartmentProfile} from '../src/auckland/architecture-apartment-plan.js'
import {profile} from '../src/auckland/architecture-elevation.js'
import {resolvedTrees,PlantingSite} from '../src/auckland/vegetation-sites.js'
import {groundAt} from '../src/auckland/streetscape-height.js'

const {world,area}=district()
area(1013,34,236)
const app=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
  gardenSteps:new GardenSteps()
})
const m=world.houses(1013,34,106).find(q=>q.id===kiwi.id)
const outline=corners(m.r[1],m.s),lines=edges(outline)
const stats={walked:0,maxStep:0,maxLaneStep:0,stairs:0,blocked:0,trees:0,triangles:[],floorError:0}
function contacts(b){
  const faces=[]
  for(const [mat,{i,p}] of b.batches){
    assert(p.every(Number.isFinite))
    if(mat!=='path'&&mat!=='aggregate')continue
    const vertex=j=>{
      const [u,v]=kiwiLocal(p[j]+b.ox,p[j+2]+b.oz)
      return [u,v,p[j+1]]
    }
    for(let n=0;n<i.length;n+=3){
      const [a,q,h]=[vertex(i[n]*3),vertex(i[n+1]*3),vertex(i[n+2]*3)]
      const x=q[0]-a[0],z=q[1]-a[1],u=h[0]-a[0],v=h[1]-a[1],d=x*v-z*u
      if(d>=-1e-6)continue
      faces.push((s,t)=>{
        const f=((s-a[0])*v-(t-a[1])*u)/d,g=((t-a[1])*x-(s-a[0])*z)/d
        return f>=-1e-6&&g>=-1e-6&&f+g<=1.000001?a[2]+(q[2]-a[2])*f+(h[2]-a[2])*g:-Infinity
      })
    }
  }
  return (u,v)=>Math.max(...faces.map(test=>test(u,v)))
}
for(const level of [2,1,0]){
  const b=new District(world,960,0,120,level,1)
  commercial(b,m,outline,lines,m.r[2]*.1,null,roofColour(m.r[5]))
  const meshY=contacts(b)
  stats.triangles.push([...b.batches.values()].reduce((n,d)=>n+d.i.length/3,0))
  if(!level){
    const trees=[...resolvedTrees(new PlantingSite(b))].filter(t=>t.form==='cypress')
    stats.trees=trees.length
    assert.equal(trees.length,16)
    for(const t of trees){
      const [u,v]=kiwiLocal(t.x,t.z)
      assert(v<kiwi.north&&v>kiwi.bed)
      assert(Math.abs(kiwiGrade(u,v)+.041-t.y)<.006)
      assert(t.h>1.93&&t.h<9.24)
    }
    assert.equal(b.labels.filter(q=>q[0]==='KIWI INTERNATIONAL HOTEL').length,2)
    assert(b.canopyLights.length>=2)
    const fronts=arcades(b,m,lines,apartmentProfile(m,profile(m)))
    assert.equal(fronts.get(lines[5]).lobby.door.grade,53.671875)
  }
  function walk(l,n,r,s,stairs){
    const count=Math.ceil(Math.hypot(l-r,n-s)/.097)
    let steps=0
    for(const sign of [-1,1]){
      let prior=null
      for(let j=0;j<=count;j++){
        const a=sign<0?j/count:1-j/count
        const u=l+(r-l)*a,v=n+(s-n)*a
        const [x,z]=kiwiPoint(u,v),[i,t]=toVilla(x,z)
        const y=app.floor(i,t,prior),abs=y+home.alt
        if(app.blocked(i,t,prior))stats.blocked++
        if(u<kiwi.east){
          const error=Math.abs(meshY(u,v)-abs)
          stats.floorError=Math.max(stats.floorError,error)
          assert(error<.011,`∆${error.toFixed(4)}m at ${u}, ${v}`)
          assert(groundAt(b,x,z)<abs+.013)
        }
        if(prior!=null){
          const step=Math.abs(prior-y)
          stats.maxStep=Math.max(stats.maxStep,step)
          if(!stairs)stats.maxLaneStep=Math.max(stats.maxLaneStep,step)
          if(step>.15)steps++
        }
        stats.walked++
        prior=y
      }
    }
    assert.equal(steps,stairs?8:0)
    stats.stairs+=steps
  }
  for(const v of [-16.431,-15.96,-15,-14,-13.611])walk(70.64,v,1.37,v,false)
  for(const u of [20.41,kiwi.door,21.994])walk(u,-16.59,u,-9.76,true)
  for(const [u,v] of [[21,-9.53],[21.156-kiwi.canopy,kiwi.post],[22.42,-12.16],[18.42,-17.63],[15,-12.99]]){
    const [x,z]=kiwiPoint(u,v)
    assert(app.blocked(...toVilla(x,z).slice(0,2),null))
  }
}
assert.equal(stats.blocked,0)
assert(stats.maxStep<.185&&stats.maxLaneStep<.025)
console.log(stats)
