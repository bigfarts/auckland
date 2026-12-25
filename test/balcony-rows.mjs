// node test/balcony-rows.mjs
// Test the curved screens in the actual draw buffers and walk the
// joined turn beside each garage with all four houses present.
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
import {sealDistance} from '../src/auckland/road-footprint.js'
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

function frame({sections:{base:[x,z,c,s]}}){
  return {
    xy:(u,w)=>[x+c*u+s*w,z+s*u-c*w],
    local:(a,b)=>[(a-x)*c+(b-z)*s,(a-x)*s-(b-z)*c]
  }
}
const plans=bandPages['-8_-2'].plans.filter(p=>p.id>=3744360&&p.id<=3744363)
assert.equal(plans.length,4)
const [X,Z]=frame(plans[0]).xy(20,-3)
area(X,Z,320)
const districtAt=level=>new District(world,X-28,Z-28,56,level,1)
const yard=districtAt(0)
const paths=accessPaths(yard)
homes(yard)
streetscape(yard)
const data=yard.finish()
app.gardenSteps.rebuild([data])
const obstacles=data.solids.map(([x,z,w,d,a])=>({x,z,w,d,s:Math.sin(a),c:Math.cos(a)}))
const stats={routes:0,samples:0,rise:0,plants:0}
const screens=plans.map(p=>{
  const {xy,local}=frame(p),m=[...world.houses(X,Z,52)].find(q=>q.id===p.id)
  const q=frontagePlan(yard,m)
  assert.equal(q.f.units.length,1)
  assert(q.drive&&q.yard.garden&&q.yard.walls.length>=2)
  assert(q.paths.every(a=>paths.includes(a)&&a.observed&&a.driveTone===2))
  const r=structuredClone(m.r)
  r[1][0]++
  assert(!surveyedYard(world,{...m,r},q.f))
  const {door,steps}=q.f.units[0]
  assert(steps.count>=5)
  const [cross,slab]=q.paths
  const end=q.paths.at(-1)
  assert(cross.drive&&slab.drive&&!q.foot.drive&&!end.drive)
  const [u,w]=local(door.x,door.z),[a,h]=local(slab.ax,slab.az)
  const road=world.roadAt(cross.bx,cross.bz,9,r=>r.id===44084488,true)
  assert(road&&sealDistance(world,cross.bx,cross.bz,1)<-.125)
  const walls=recordedWalls({id:p.id,stamp:p.stamp,evidence:{stamp:p.stamp}})
  assert.equal(walls.lines.length,p.id===3744360?3:2)
  assert.equal(walls.glass.length,p.id===3744360||p.id===3744363?1:0)
  assert.deepEqual(walls.photo,{sequence:3590517,date:'2020-08-22',frames:[p.photo.at(-1),p.photo[0]]})
  const leg=[local(cross.ax,cross.az),local(cross.bx,cross.bz)]
  const walk=[[u,w-.42],local(q.foot.bx,q.foot.bz),local(end.bx,end.bz),...leg]
  const drive=[[a,h-.58],local(slab.bx,slab.bz),...leg]
  for(const path of [walk,drive]){
    for(const track of [path,path.slice().reverse()])for(const dx of [-.18,0,.18]){
      let prior
      for(let i=1;i<track.length;i++){
        const [b,f]=track[i-1],[d,k]=track[i]
        const n=Math.ceil(Math.hypot(b-d,f-k)/.033)
        for(let j=0;j<=n;j++){
          const [x,z]=xy(b+dx+(d-b)*j/n,f+(k-f)*j/n)
          const [X,Z]=toVilla(x,z),y=app.floor(X,Z,prior)
          app.obstacles.set(Math.floor(x/12)*65536+Math.floor(z/12),obstacles)
          camera.position.set(X,y+1.67,Z)
          if(prior!=null){
            stats.rise=Math.max(stats.rise,Math.abs(y-prior))
            assert(!app.blocked(X,Z,prior),'Obstruction at '+[p.id,...local(x,z)])
          }
          prior=y
          stats.samples++
        }
      }
      stats.routes++
    }
  }
  return {p,q,m,local,xy,walk,drive}
})
assert.equal(stats.routes,48)
assert(stats.rise<.19)

for(const level of [0,1,2]){
  const b=districtAt(level)
  homes(b)
  const draw=b.finish()
  const part=draw.parts.find(p=>p.id==='plaster')
  const pane=draw.parts.find(p=>p.id==='housePane')
  const hist=new Map()
  for(let i=0;i<pane.u.length;i+=8){
    const code=Math.floor((pane.u[i]/2-1)/32768)
    if(code<=0)continue
    hist.set(code,(hist.get(code)||0)+1)
  }
  // Half-hidden openings remain uncounted by the wall audit. Their
  // observed fabric is still part of the visible glazing at each level.
  for(const [code,n] of [[33,1],[54,1],[84,1],[85,1],[86,2],[158,2],[246,1]])
    assert.equal(hist.get(code),n,'Window treatment '+code+' at level '+level)
  assert(part)
  const points=part.p
  function present(x,y,z){
    for(let i=0;i<points.length;i+=3){
      if(Math.abs(points[i+1]-y)<.0005&&Math.abs(points[i]+b.ox-x)<.0005&&Math.abs(points[i+2]+b.oz-z)<.0005)return true
    }
    return false
  }
  const n=level===2?4:level?7:13
  for(const {p,m,xy} of screens){
    assert.equal(p.sections.balconies.length,2)
    for(const {front:[a,h,b,k,d,f],low,lip} of p.sections.balconies){
      for(let j=0;j<=n;j++){
        const t=j/n,s=1-t
        const [x,z]=xy(s*s*a+2*s*t*b+t*t*d,s*s*h+2*s*t*k+t*t*f)
        for(const y of [low,lip])assert(present(x,y+m.r[2]*.1,z),'Open screen '+[p.id,level,j,x,y,z])
      }
    }
  }
}

function distance(x,z,route){
  let d=Infinity
  for(let i=1;i<route.length;i++){
    const [u,w]=route[i-1],[v,t]=route[i]
    const a=v-u,b=t-w
    const s=Math.max(0,Math.min(1,((x-u)*a+(z-w)*b)/(a*a+b*b)))
    d=Math.min(d,Math.hypot(x-u-s*a,z-w-s*b))
  }
  return d
}
const cache=new Map()
let gap=Infinity
for(const level of [0,1]){
  const b=districtAt(level)
  treesIn(b)
  for(const {p,local,walk,drive} of screens){
    const counts={hedge:0,shrub:0,topiary:0,lily:0}
    for(const t of b.crowns){
      const x=t.x+b.ox,z=t.z+b.oz
      const [u,w]=local(x,z)
      if(!(t.form in counts)||u<.05||u>6.36||w>-4||w< -10)continue
      counts[t.form]++
      if(level)continue
      stats.plants++
      const axes=new Float32Array(16)
      treeAxes(axes,0,t,t.form)
      for(const [geo] of plant(t.form,level,cache)){
        const g=geo.getAttribute('position')
        for(let j=0;j<g.count;j++){
          const U=g.getX(j),Y=g.getY(j),W=g.getZ(j)
          const [a,h]=local(x+axes[0]*U+axes[4]*Y+axes[8]*W,z+axes[2]*U+axes[6]*Y+axes[10]*W)
          gap=Math.min(gap,distance(a,h,walk),distance(a,h,drive))
        }
      }
    }
    const expected=[[14,2,0,0],[9,1,4,2],[18,1,0,0],[18,0,1,0]]
    assert.deepEqual(Object.values(counts),expected[p.id-3744360])
  }
}
console.log('Screened terraces',stats,gap)
assert(stats.plants===70&&gap>.58)
