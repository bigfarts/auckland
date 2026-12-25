// node test/street-window-access.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {treesIn} from '../src/auckland/forest.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {measuredSides,windowBlocksEntry} from '../src/auckland/architecture-street-cladding.js'
import {accessPaths,frontagePlan} from '../src/auckland/streetscape-access.js'
import {frontageFixtures,boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {roadLayers} from '../src/auckland/paving.js'
import {kerbOutline} from '../src/auckland/streetscape-curbs.js'
import {toVilla} from '../src/auckland/archive.js'
import {Stream} from '../src/auckland/stream.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'

const {world,area}=district()
area(14670,13325,175)
const at=(x,z,id)=>world.houses(x,z,14).find(m=>m.id===id)
const m=at(14649,13296,4100222)
const yard=new District(world,14622,13275,58,0,1)
const {f,foot,paths,drive}=frontagePlan(yard,m)
const {door,front:e}=f
assert(f.gardenFront&&door&&!f.garage&&!drive&&foot&&!foot.joined)
assert.equal(paths.length,1)
assert(Math.hypot(door.x-14649.892,door.z-13301.700)<.01)
const sides=measuredSides(m)
assert(windowBlocksEntry(sides,e,-1.4224,2.65))
assert(!windowBlocksEntry(sides,e,door.t))
assert(!windowBlocksEntry(sides,{...e,x:e.x+.09},-1.4224,2.65))
// An out-of-date stamp cannot cancel a later garage.
const old=m.r.slice()
old[2]++
const revised={...m,r:old}
assert(!measuredSides(revised))
const fallback=frontage({region:world},revised)
assert(fallback.garage?.inferred&&!fallback.gardenFront)
assert.deepEqual(sides.find(q=>q.ground).ground,[[63,284,79,186,[116,231],[]]])
const other=at(14706,13356,4100157)
const pair=measuredSides(other).find(w=>w.windows?.length===2)
assert.deepEqual(pair.windows,[[125,317,351,469,[190],[]],[407,601,351,469,[530],[]]])
assert.equal(pair.trim,0xc0bbb9)

const access=accessPaths(yard,3)
assert(access.includes(foot))
const drives=access.filter(p=>p.drive&&!p.joined)
const prior={ax:14647.308,az:13301.158,bx:14645.591,bz:13309.247,half:1.545}
assert(!drives.some(p=>Math.hypot(p.ax-prior.ax,p.az-prior.az)<p.half+1.25))
let checked=0
for(const {x,z,rings} of roadLayers(yard,3).kerbs)for(const [j,ring] of rings.entries()){
  const drops=list=>kerbOutline(yard,x,z,ring,!!j,list,[]).events
  for(const old of drops([prior])){
    assert(!drops(drives).some(cut=>Math.abs(cut.d-old.d)<cut.w+.5))
    checked++
  }
}
assert(checked>0)

const fences=boundaryRuns(yard,3)
const boxes=frontageFixtures(yard,3).filter(q=>q.kind==='letterbox')
homes(yard)
streetscape(yard)
treesIn(yard)
const solids=yard.obstacles.map(([x,z,w,d,a])=>({x,z,w,d,c:Math.cos(a),s:Math.sin(a)}))
const camera={position:{}}
const app=Object.assign(Object.create(Stream.prototype),{
  world,view:{camera},marina:{},traffic:{used:false},trains:{},groups:new Map(),
  gardenSteps:new GardenSteps(),obstacles:{get:()=>solids}
})
app.gardenSteps.rebuild([yard.finish()])
let walked=0,rise=0
for(const direction of [-1,1])for(const s of [-.16,0,.16]){
  let last
  for(let j=0;j<=105;j++){
    const t=.09+(.94*(direction===1?j:105-j))/105
    const x=foot.ax+(foot.bx-foot.ax)*t+e.nz*s,z=foot.az+(foot.bz-foot.az)*t-e.nx*s
    for(const p of fences){
      const u=p.bx-p.ax,v=p.bz-p.az
      const k=Math.max(0,Math.min(1,((x-p.ax)*u+(z-p.az)*v)/(u*u+v*v)))
      assert(Math.hypot(x-p.ax-k*u,z-p.az-k*v)>.25)
    }
    assert(!boxes.some(p=>Math.hypot(p.x-x,p.z-z)<.35))
    const [a,b]=toVilla(x,z),h=app.floor(a,b,last)
    if(last!=null){
      assert(!app.blocked(a,b,last),[x,z])
      rise=Math.max(rise,Math.abs(h-last))
    }
    last=h
    camera.position.x=a
    camera.position.z=b
    walked++
  }
}
assert(rise<.21)
assert(app.blocked(...toVilla(14647.42,13300.53)))
console.log({walked,rise,checked})
