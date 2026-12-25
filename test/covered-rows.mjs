// node test/covered-rows.mjs
// Test a whole covered walk at street level, including the exposed
// returns of the stone ends and each independent route to the footpath.
import assert from 'node:assert/strict'
import * as T from 'three'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {bandPages} from '../src/auckland/architecture-covered-row-data.js'
import {frontagePlan,accessPaths} from '../src/auckland/streetscape-access.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla} from '../src/auckland/archive.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {recordedWalls} from '../src/survey/evidence.js'
import {surveyedYard} from '../src/auckland/streetscape-yard-survey.js'
import {treesIn} from '../src/auckland/forest.js'
import {treeAxes} from '../src/auckland/vegetation-packet.js'
import {plant} from '../src/auckland/vegetation-flora.js'

const {world,area}=district()
const camera={position:new T.Vector3()}
const app=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),groups:new Map(),
  gardenSteps:new GardenSteps(),view:{camera}
})
const p=bandPages['-8_-2'].plans.find(q=>q.id===3744017)
const {sections:{base:[x,z,c,s]}}=p
const local=(a,b)=>[(a-x)*c+(b-z)*s,(a-x)*s-(b-z)*c]
const xy=(u,w)=>[x+c*u+s*w,z+s*u-c*w]
area(x,z,318)
const m=[...world.houses(x,z,55)].find(q=>q.id===p.id)
const [X,Z]=xy(12.5,-.25)
const yard=new District(world,X-19,Z-19,38,0,1)
const q=frontagePlan(yard,m)
const walls=recordedWalls({id:p.id,stamp:p.stamp,evidence:{stamp:p.stamp}})
assert.equal(walls.lines.length,9)
assert.equal(walls.glass.length,7)
assert.deepEqual(walls.photo,{sequence:3590517,date:'2020-08-22',frames:[137,30]})
assert(!q.drive&&q.foot.maskOnly&&!q.yard.gates.length)
assert.equal(q.yard.walls.length,7)
assert.equal(q.f.units.length,4)
const r=structuredClone(m.r)
r[1][0]++
assert(!surveyedYard(world,{...m,r},q.f))
assert(!surveyedYard(world,m,{...q.f,units:q.f.units.slice().reverse()}))
const paths=accessPaths(yard)
const paving=q.paths.filter(a=>!a.maskOnly)
assert.equal(paving.length,8)
assert(paving.every(a=>paths.includes(a)&&a.observed&&!a.drive&&a.driveTone===3))
homes(yard)
streetscape(yard)
const data=yard.finish()
app.gardenSteps.rebuild([data])
const obstacles=data.solids.map(([x,z,w,d,a])=>({x,z,w,d,s:Math.sin(a),c:Math.cos(a)}))
const rock=data.parts.find(p=>p.id==='basaltWall').p
for(const wall of q.yard.walls){
  const a=(wall.ax+wall.bx)/2,b=(wall.az+wall.bz)/2
  const width=Math.hypot(wall.bx-wall.ax,wall.bz-wall.az)
  const tx=(wall.bx-wall.ax)/width,tz=(wall.bz-wall.az)/width
  const hit=obstacles.find(p=>Math.hypot(p.x-a,p.z-b)<.004)
  assert(hit&&hit.d>=.244&&Math.abs(hit.w-width*.5)<.004)
  const visible=[0,0,0,0]
  for(let j=0;j<rock.length;j+=3){
    const u=rock[j]+yard.ox-a,v=rock[j+2]+yard.oz-b
    const along=u*tx+v*tz,inward=u*tz-v*tx
    if(Math.abs(along)>width*.5+.085||Math.abs(inward)>.314)continue
    if(Math.abs(inward)>.231)visible[inward<0?0:1]++
    if(Math.abs(along)>width*.5+.004)visible[along<0?2:3]++
  }
  assert(visible.every(n=>n>16),'Missing stone relief on a return')
}
const passages=[],stats={routes:0,samples:0,rise:0,plants:0,gap:Infinity}
for(const {door} of q.f.units){
  const inner=paving.find(p=>Math.hypot(p.ax-door.x,p.az-door.z)<.001)
  const outer=paving.find(p=>Math.hypot(p.ax-inner.bx,p.az-inner.bz)<.001)
  const walk=world.roadAt(outer.bx,outer.bz,2,r=>r.id===1221420185,true)
  assert(walk?.d<.035,'No connection to the mapped footpath')
  const [u,w]=local(door.x,door.z),entry=local(inner.bx,inner.bz)
  passages.push(entry[0])
  const route=[[u,w-.419],entry,local(outer.bx,outer.bz)]
  for(const leg of [route,route.slice().reverse()])for(const dx of [-.19,0,.19]){
    let prior
    for(let i=1;i<leg.length;i++){
      const [a,h]=leg[i-1],[d,k]=leg[i]
      const n=Math.ceil(Math.hypot(a-d,h-k)/.037)
      for(let j=0;j<=n;j++){
        const [x,z]=xy(a+dx+(d-a)*j/n,h+(k-h)*j/n)
        const [X,Z]=toVilla(x,z),y=app.floor(X,Z,prior)
        app.obstacles.set(Math.floor(x/12)*65536+Math.floor(z/12),obstacles)
        camera.position.set(X,y+1.67,Z)
        if(prior!=null){
          stats.rise=Math.max(stats.rise,Math.abs(y-prior))
          assert(!app.blocked(X,Z,prior),'Blocked approach at '+[x,z])
        }
        prior=y
        stats.samples++
      }
    }
    stats.routes++
  }
}
assert.equal(stats.routes,24)
assert(stats.rise<.178)
const models=new Map()
const hedges=[0,1,2].flatMap(l=>plant('hedge',l,models))
for(const level of [0,1]){
  const b=new District(world,yard.ox,yard.oz,yard.size,level,1)
  treesIn(b)
  const plants=b.crowns.filter(t=>t.form==='hedge')
  for(const [a,h,d,k,height,width] of q.yard.garden){
    const n=Math.ceil(Math.hypot(d-a,k-h)/Math.min(.71,width))
    for(let i=0;i<n;i++){
      const f=(i+.5)/n,[x,z]=xy(a+(d-a)*f,h+(k-h)*f)
      const t=plants.find(t=>Math.hypot(t.x+b.ox-x,t.z+b.oz-z)<.003)
      assert(t&&Math.abs(t.h-height)<.001)
      if(level)continue
      const axes=new Float32Array(16)
      treeAxes(axes,0,t,t.form)
      for(const [geo] of hedges){
        const g=geo.getAttribute('position')
        for(let j=0;j<g.count;j++){
          const U=g.getX(j),Y=g.getY(j),W=g.getZ(j)
          const [u]=local(x+axes[0]*U+axes[4]*Y+axes[8]*W,z+axes[2]*U+axes[6]*Y+axes[10]*W)
          for(const v of passages)stats.gap=Math.min(stats.gap,Math.abs(u-v))
        }
      }
      stats.plants++
    }
  }
}
console.log('Covered walk',stats)
assert(stats.plants>12&&stats.gap>.475)
