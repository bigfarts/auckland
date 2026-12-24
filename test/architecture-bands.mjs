// node test/architecture-bands.mjs [reserved.json [baseline-checkout]]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {home,toVilla} from '../src/auckland/archive.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {stoopHeight} from '../src/auckland/architecture-steps.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {gardenPath} from '../src/auckland/streetscape-garden.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {Stream} from '../src/auckland/stream.js'
import {height,skyline,prior,raw} from './terrace-rays.mjs'
import {district} from './district.mjs'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {bandSurvey} from '../src/auckland/architecture-band-plan.js'
import {bandPages,bandSpans} from '../src/auckland/architecture-band-data.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'

const samples=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):[]
const {world,area}=district()
const eye={}
const app=Object.assign(Object.create(Stream.prototype),{
  world,view:{camera:{position:eye}},marina:{},traffic:{used:false},trains:{},gardenSteps:new GardenSteps()
})
const stats={shells:0,gables:0,windows:0,doors:0,stairs:0,probes:0,maxRise:0}
const errors={before:[],shared:[],walk:[],packed:[],direct:[]}

for(const [key,page] of Object.entries(bandPages)){
  const [i,j]=key.split('_').map(Number)
  const panorama=outlook(raw('outlook',key)).city
  for(const plan of page.plans){
    const x=(plan.owner[0]+.5)*60,z=(plan.owner[1]+.5)*60
    area(x,z,172)
    const m=[...world.houses(x,z,100)].find(q=>q.id===plan.id)
    assert(m)
    assert.equal(bandSurvey(m.r),plan)
    const edit=m.r.slice()
    edit[1]=edit[1].slice()
    edit[1][0]++
    assert.equal(bandSurvey(edit),undefined)
    for(const [id] of page.drop)assert(!m.s.b.some(r=>r[0]===id))
    const archived=bandSpans[key].slice(2).find(span=>span[3]?.[0]===m.id)[3]
    const city=blocks([[i,j,[archived]]])
    const packed=skyline(panorama,m.s,plan.owner),direct=skyline(city,m.s,plan.owner)
    const before=process.argv[3]&&await prior(key,m.id,world,process.argv[3])
    const path=corners(m.r[1],m.s),levels=openingHeight(m,edges(path))
    const pts=path.slice()
    for(let k=0;k<plan.extra.length;k+=2)pts.push([m.s.x+plan.extra[k]*.1,m.s.z+plan.extra[k+1]*.1])
    for(const [a,b,c,d,heel,peak,gable] of plan.wing){
      const [x,z]=[0,1].map(k=>(pts[a][k]+pts[b][k]+pts[c][k]+pts[d][k])/4)
      const y=gable?peak*.01:(heel+peak)*.005
      assert(Math.abs(levels(x,z)+m.r[2]*.1-y)<.033)
      assert(Math.abs(height(packed,x,z)-y)<.053)
      assert(Math.abs(height(direct,x,z)-y)<.033)
      stats.gables+=gable
      stats.shells++
    }
    const b=new District(world,m.x-.01,m.z-.01,.02,0,1)
    const f=frontage(b,m),units=f.units
    assert.equal(units?.length,plan.trace.flatMap(q=>q[1]).filter(q=>q.door).length)
    stats.doors+=units.length
    stats.windows+=plan.trace.flatMap(q=>q[1]).reduce((n,o)=>n+o.windows.length,0)
    homes(b)
    const yard=frontagePlan(b,m)
    for(const q of [yard,...yard?.terraces||[]])if(q?.entry)gardenPath(b,q)
    const data=b.finish()
    for(const q of data.parts){
      for(const a of [q.p,q.n,q.c,q.u])assert(a.every(Number.isFinite))
    }
    const roofs=data.parts.filter(q=>q.id==='archIron')
    assert(roofs.length)
    for(const [id,x,z,target] of samples)if(id===plan.id){
      const y=height(roofs,x-b.ox,z-b.oz)
      errors.walk.push(Math.abs(y-target))
      errors.packed.push(Math.abs(height(packed,x,z)-target))
      errors.direct.push(Math.abs(height(direct,x,z)-target))
      if(before){
        const previous=before(x,z)
        errors.before.push(Math.abs(previous-target))
        if(Number.isFinite(previous))errors.shared.push(Math.abs(y-target))
      }
    }
    app.gardenSteps.rebuild([data])
    const solids=data.solids.map(([x,z,w,d,a])=>({x,z,w,d,c:Math.cos(a),s:Math.sin(a)}))
    app.obstacles={get:()=>solids}
    for(const {steps:s,door} of units){
      const {count,run,rise,e,depth,y,base}=s
      assert(Math.abs(s.x-door.t)<1e-6)
      const point=(t,a=0)=>[door.x+e.nx*t+e.nz*a,door.z+e.nz*t-e.nx*a]
      // Follow the tread axis on a turning landing. The straight-ahead
      // line passes through the front rail of a side-entry court.
      const turn=s.turn||0
      const at=(t,side=0)=>turn?point(s.originZ-turn*side,turn*t):point(t,side)
      const start=turn?(s.originX-s.x)*turn:depth
      for(let k=0;k<=count;k++){
        const [x,z]=at(start+(k?k-.5:-.5)*(run||.2))
        const h=base+y-k*rise
        assert(Math.abs(stoopHeight(world,m,x,z)-h)<.001)
        const paint=data.parts.filter(q=>q.id==='paint')
        assert(Math.abs(height(paint,x-b.ox,z-b.oz)-h)<.021,'Missing tread '+door.x)
        stats.stairs++
      }
      const entry=turn?0:.435,end=start+count*run+.13
      for(const sign of [1,-1])for(const side of [0,-.163,.163]){
        let prior=null
        const count=Math.ceil((end-entry)/.041)
        for(let t=0;t<=count;t++){
          const [x,z]=at(entry+(end-entry)*(sign===1?t:count-t)/count,side)
          const [u,v]=toVilla(x,z)
          const h=app.floor(u,v,prior),walking=stoopHeight(world,m,x,z)
          if(walking!=null)assert(Math.abs(h+home.alt-walking)<.018,'Landing height '+[x,z])
          if(prior!=null){
            const jump=Math.abs(h-prior)
            assert(jump<.21,'Abrupt step '+[x,z,jump])
            assert(!app.blocked(u,v,prior),'Obstructed '+[x,z])
            stats.maxRise=Math.max(stats.maxRise,jump)
          }
          eye.x=u
          eye.z=v
          prior=h
          stats.probes++
        }
      }
    }
  }
}
assert.equal(stats.windows,40)
assert.equal(stats.doors,13)
assert.equal(stats.gables,8)
console.log('Connected homes',stats)
for(const [source,v] of Object.entries(errors))if(v.length){
  v.sort((a,b)=>a-b)
  const hits=v.filter(Number.isFinite),at=f=>hits[Math.floor(f*hits.length)]
  console.log(source,{rays:v.length,hits:hits.length,median:at(.5),mean:hits.reduce((a,b)=>a+b)/hits.length,p90:at(.9)})
  if(source!=='before'&&source!=='shared'){
    assert.equal(v.length,samples.length)
    assert(hits.length>.99*v.length&&at(.9)<.15)
  }
}
