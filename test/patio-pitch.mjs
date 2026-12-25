// node test/patio-pitch.mjs
// Surveyed eaves, split-level returns and an overhead screen share
// their vertical profile across the district and the packed skyline.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {treesIn} from '../src/auckland/forest.js'
import {raw,skyline,height} from './terrace-rays.mjs'
import {outlook,blocks} from '../src/auckland/outlook-build.js'
import {applyBands,bandSurvey} from '../src/auckland/architecture-band-plan.js'
import {bandPages} from '../src/auckland/architecture-patio-pitch.js'
import {oldEnvelopes} from '../src/auckland/architecture-recovery-far.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {facadeModel} from '../src/auckland/architecture-primary.js'
import {previousCentre,placement,translatedSource} from '../src/auckland/architecture-placement.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {frontagePlan,accessPaths} from '../src/auckland/streetscape-access.js'
import {surveyedYard} from '../src/auckland/streetscape-yard-survey.js'
import {boundaries} from '../src/auckland/streetscape-fronts.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {roadLayers} from '../src/auckland/paving.js'
import {kerbOutline} from '../src/auckland/streetscape-curbs.js'
import {Stream} from '../src/auckland/stream.js'
import {unpackSheet,toVilla} from '../src/auckland/archive.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'

const {world,area}=district()
const key='11_11',plan=bandPages[key].plans[0]
const {id,stamp,sections:{base:[x,z,c,s]}}=plan
const pt=(u,w)=>[x+c*u+s*w,z+s*u-c*w]
const local=(a,b)=>[(a-x)*c+(b-z)*s,(a-x)*s-(b-z)*c]
const near=(a,b,delta=.027)=>assert(Math.abs(a-b)<delta,a+' vs '+b)
area(x,z,194)
const m=[...world.houses(x,z,48)].find(q=>q.id===id)
assert.equal(bandSurvey(m.r)?.stamp,stamp)
assert.deepEqual(unpackSheet(raw('sheets',key),false).b.find(q=>q[0]===id),m.r)
const old=facadeModel(m)
assert.equal(old.x,14378.5)
assert.equal(old.z,13613.3)
assert.equal(previousCentre(m).z,old.z)
assert.equal(placement(m.r),undefined)
assert.equal(translatedSource(m.r,m.s),undefined)
for(const k of [1,3,4,7,8,13,14]){
  const r=structuredClone(old.r)
  if(Array.isArray(r[k]))r[k][0]++
  else r[k]++
  const list=[r]
  applyBands(11,11,list)
  assert.equal(list[0],r)
  assert(!bandSurvey(r))
}

const packet=raw('outlook',key)
const start=16+14*packet.readUInt32LE(8)
const n=packet.readUInt32LE(start),size=packet.readUInt32LE(start+4)
const bytes=packet.subarray(start+8)
const registered=(p,prior=[])=>registeredBuildings(11,11,p,n,size,prior)?.find(q=>q.r?.[0]===id)
const prior=oldEnvelopes(11,11,bytes,n)
assert(!registered(bytes))
const active=registered(bytes,prior),changed=Buffer.from(bytes)
assert(active&&bandSurvey(active.r)?.stamp===stamp)
changed[active.first]^=1
assert.deepEqual(registered(changed,prior),prior.find(q=>q.r?.[0]===id))
const occupied={first:active.first,end:active.end,r:[id,[],387]}
assert.equal(registered(bytes,[occupied]),occupied)

const floor=m.r[2]*.1,owner=[Math.floor(m.x/60),Math.floor(m.z/60)]
const stats={profiles:0,walked:0,rise:0}
function profile(mesh,ox=0,oz=0){
  const sample=(u,w)=>{
    const [a,b]=pt(u,w)
    return height(mesh,a-ox,b-oz)-floor
  }
  // Highest point, front gable, projecting garage, both roof returns,
  // clear centre and the underside of the transparent screen in plan.
  for(const [u,w,h] of [[.047,-9.66,8.533],[-2.91,-17.4,7.15],
    [3.2,-16,5.595],[4.2,-2.34,3.276],[-4.5,-2.2,3.209],
    [.2,-2.73,3.218],[-2.91,.61,2.918],[2.14,1.724,2.809]]){
    near(sample(u,w),h,.04)
    stats.profiles++
  }
}
for(const city of [blocks([[11,11,[active.r]]]),outlook(packet).city])profile(skyline(city,m.s,owner))

const yard=new District(world,x-38,z-38,76,0,1)
const q=frontagePlan(yard,m),paths=accessPaths(yard)
assert(q.yard&&q.drive&&q.foot)
assert.equal(q.paths.filter(p=>p.enclosed).length,2)
for(const p of q.paths)assert(paths.includes(p))
assert(!surveyedYard(world,m,{...q.f,wing:null}))
const door=q.f.door,bay=q.f.wing.garage
near(local(door.x,door.z)[0],-.911)
near(local(bay.x,bay.z)[0],3.199)
assert.equal(q.road.id,282597417)
assert(sealDistance(world,q.drive.bx,q.drive.bz,2)<-.12)
assert(q.drive.kerbHalf>q.drive.half+.75)
assert(roadLayers(yard,3).kerbs.some(({x,z,rings})=>rings.some((path,j)=>
  kerbOutline(yard,x,z,path,!!j,[q.drive],[]).events.some(v=>v.w>q.drive.half))))

for(const level of [0,1,2]){
  const b=new District(world,m.x-.02,m.z-.02,.04,level,1)
  const f=frontage(b,m)
  assert(!f.garage&&f.wing.garage.w===4.87)
  homes(b)
  const data=b.finish(),parts=data.parts
  for(const p of parts)assert(p.p.every(Number.isFinite))
  profile(parts.filter(p=>p.id==='archIron'||p.id===(level<2?'winterGlass':'paint')),b.ox,b.oz)
  assert(parts.some(p=>p.id==='siding'))
  if(level===2)continue
  assert(!parts.some(p=>p.id==='balustrade'))
  assert.equal(parts.find(p=>p.id==='winterGlass').p.length,36)
  assert.equal(data.solids.length,4)
  for(const [u,w] of [[-4.55,.5],[.2,-2.55],[3.13,.9]])assert(!world.blocked(...pt(u,w),.21))
  for(const [u,w] of [[-3,-2.6],[.2,-4],[2.6,-2.65]])assert(world.blocked(...pt(u,w),.21))
  // Measure the actual pipe bend in the house frame. Both ends touch
  // the garage jamb and its gutter at the two near distances.
  const metal=parts.find(p=>p.id==='paint').p
  for(const [w,y] of [[-15.839,4.972],[-16.281,5.372]]){
    let count=0
    for(let i=0;i<metal.length;i+=3){
      const [u,v]=local(metal[i]+b.ox,metal[i+2]+b.oz)
      if(Math.hypot(u-5.878,v-w,metal[i+1]-floor-y)<.061)count++
    }
    assert(count>=7,'Missing pipe or detached outlet')
  }
  const trees=new District(world,x-32,z-38,68,level,1)
  treesIn(trees)
  const clump=trees.crowns.filter(t=>{
    const [u,w]=local(t.x+trees.ox,t.z+trees.oz)
    return Math.abs(u+6.061)<.06&&Math.abs(w+18.691)<.06
  })
  assert.equal(clump.length,1)
  assert.equal(clump[0].form,'shrub')
  near(clump[0].rx,.439)
  if(!level)walk(data)
}

function walk(data){
  const camera={position:{}}
  const app=Object.assign(Object.create(Stream.prototype),{
    world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),groups:new Map(),
    gardenSteps:new GardenSteps(),view:{camera}
  })
  boundaries(yard,survey(yard,32))
  const boundary=yard.finish()
  app.gardenSteps.rebuild([data,boundary])
  const marked=row=>row[0]?.type==='house'&&row[0].msg===q.f.number
  assert(q.f.number&&data.labels.some(row=>row[0]===q.f.number)&&boundary.labels.some(marked))
  const [a,d]=pt(-.367,-20.857)
  assert(boundary.solids.some(([x,z])=>Math.hypot(x-a,z-d)<.04))
  const objects=[...data.solids,...boundary.solids].map(([x,z,w,d,a])=>({x,z,w,d,s:Math.sin(a),c:Math.cos(a)}))
  const routes=[]
  for(const d of [-.19,0,.19]){
    routes.push([[-.915+d,-17.54],[-.74+d,-18.94],[.33+d,-19.51],[.44+d,-24]])
    routes.push([[3.2+d*8,-16.105],[3.2+d*8,-20.34],[3.2+d*8,-26.66]])
    routes.push([[4.73+d,-23],[6.77+d,-19.8],[6.77+d,-.18],
      [6.77+d,2.6],[4.3+d,2.6],[4.3+d,-.33],[-4.25+d,-.28]])
    routes.push([[6.1+d,.61],[.22+d,.61],[.22+d,-3.27]])
  }
  for(const route of routes)for(const path of [route,route.slice().reverse()]){
    let prior=null
    for(let k=1;k<path.length;k++){
      const [a,b]=path[k-1],[d,h]=path[k]
      const count=Math.ceil(Math.hypot(a-d,b-h)/.047)
      for(let i=0;i<=count;i++){
        const u=a+(d-a)*i/count,w=b+(h-b)*i/count
        const [x,z]=pt(u,w),[X,Z]=toVilla(x,z),y=app.floor(X,Z,prior)
        app.obstacles.set(Math.floor(x/12)*65536+Math.floor(z/12),objects)
        if(prior!=null){
          stats.rise=Math.max(stats.rise,Math.abs(y-prior))
          assert(!app.blocked(X,Z,prior),'Blocked at '+[u,w])
        }
        camera.position.x=X
        camera.position.z=Z
        prior=y
        stats.walked++
      }
    }
  }
}
assert(stats.profiles===40&&stats.walked>8400&&stats.rise<.2)
console.log('Patio roof and approach',stats)
