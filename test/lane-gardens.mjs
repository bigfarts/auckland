// node test/lane-gardens.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {laneProfiles} from '../src/auckland/streetscape-lane-survey.js'
import {sideBed,gravelBeds} from '../src/auckland/streetscape-side-beds.js'
import {frontageFences} from '../src/auckland/streetscape-fronts.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {survey,junctions} from '../src/auckland/streetscape-survey.js'
import {signposts} from '../src/auckland/streetscape-signs.js'
import {utilities} from '../src/auckland/streetscape-power.js'
import {columnSite} from '../src/auckland/streetscape-columns.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {treesIn} from '../src/auckland/forest.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
import {plant} from '../src/auckland/vegetation-flora.js'
import {treeAxes} from '../src/auckland/vegetation-packet.js'

const {world,area}=district()
area(-8360,-1574,306)
const block=level=>new District(world,-8395,-1610,72,level,1)
const root=block(0)
const sites=[],stats={trees:0,hedges:0,margin:Infinity,seal:Infinity,lights:0}
for(const id of [3743973,3744333]){
  const m=Array.from(world.houses(root.cx,root.cz,62)).find(m=>m.id===id)
  const q=sideBed(m)
  assert(q)
  const r=structuredClone(m.r)
  r[1][0]++
  assert(!sideBed({...m,r}))
  assert(!sideBed({...m,s:{...m.s,r:m.s.r.filter(p=>p[0]!==88605589)}}))
  const f=frontagePlan(root,m)
  assert.equal(f.road.id,47521727)
  assert.equal(f.paths.length,1)
  assert(!f.drive&&!f.paths[0].drive)
  const [x,z,c,s]=q.base
  for(const [a,b,d,k,h,width,hue] of q.garden){
    const n=Math.ceil(Math.hypot(d-a,k-b)/Math.min(.71,width))
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,u=a+(d-a)*t,v=b+(k-b)*t
      sites.push({x:x+u*c+v*s,z:z+u*s-v*c,h,width,hue})
    }
  }
}
let filled=0
gravelBeds({beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){filled++},save(){},restore(){},transform(){}},root,1,'grit')
assert.equal(filled,1)
const screens=frontageFences(root).filter(f=>f.kind==='timber'&&f.height===1.986)
assert.equal(screens.length,1)
const returns=frontageFences(root)
const turn=returns.find(f=>f.kind==='timber'&&f.height===1.846)
assert(turn&&Math.hypot(turn.ax-screens[0].bx,turn.az-screens[0].bz)<.01)
assert(Math.abs(screens[0].length-13.25)<.005)

const models=new Map()
const crowns=[0,1,2].flatMap(l=>plant('hedge',l,models))
function check(t,x,z){
  const axes=new Float32Array(16)
  treeAxes(axes,0,t,t.form)
  const walk=world.roadAt(x,z,15,r=>r.k===12,true)
  for(const [g] of crowns){
    const p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const a=p.getX(i),b=p.getY(i),c=p.getZ(i)
      const u=x+axes[0]*a+axes[4]*b+axes[8]*c
      const v=z+axes[2]*a+axes[6]*b+axes[10]*c
      stats.seal=Math.min(stats.seal,sealDistance(world,u,v))
      if(walk){
        const {road:r}=walk
        const along=Math.max(0,Math.min(r.len,(u-r.ax)*r.tx+(v-r.az)*r.tz))
        const d=Math.hypot(u-r.ax-r.tx*along,v-r.az-r.tz*along)
        stats.margin=Math.min(stats.margin,d-r.half)
      }
    }
  }
}

function plants(block,inspect=false){
  const site=new PlantingSite(block),keys=[]
  treesIn(block)
  for(const t of block.crowns){
    const x=block.ox+t.x,z=block.oz+t.z
    if(inspect&&Math.hypot(x+8368.666,z+1568.558)<.04){
      assert.equal(t.form,'plume')
      stats.trees++
    }
    if(t.form!=='hedge')continue
    const found=sites.find(s=>Math.hypot(s.x-x,s.z-z)<.002)
    if(!found)continue
    if(inspect){
      assert(Math.abs(t.y-site.elevation(x,z))<.002)
      assert(Math.abs(t.h-found.h)<.003)
      if(found.hue)assert.deepEqual(t.hue,found.hue)
      check(t,x,z)
    }
    keys.push(t.key)
  }
  return keys.sort()
}
const keys=plants(root,true)
stats.hedges=keys.length
assert.equal(new Set(keys).size,sites.length)
assert.deepEqual(collect(1),keys)
function collect(level){
  return [-8400,-8340].flatMap(x=>[-1620,-1560].flatMap(z=>
    plants(new District(world,x,z,60,level,1)))).sort()
}

// The bake and the walking pass use the same exposed bottom face.
const gen=block(0)
const lights=[]
const box=gen.box.bind(gen)
gen.box=(x,y,z,w,h,d,col,...rest)=>{
  if(col===0xd5d9ce&&h===.016)lights.push(gen.worldPoint(x,y-h*.5,z))
  box(x,y,z,w,h,d,col,...rest)
}
const all=survey(gen,31)
all.nodes=junctions(gen)
signposts(gen,all)
utilities(gen,all)
for(const [,u,v,h,,q] of laneProfiles['-7_-2'][4].lamps){
  const x=u*.1-8400,z=v*.1-2400
  const posts=all.points.filter(p=>p.fixture?.pendant&&Math.hypot(p.x-x,p.z-z)<.025)
  assert.equal(posts.length,1)
  const post=columnSite(gen,posts[0])
  assert(post&&Math.hypot(post.x-x,post.z-z)<.025&&sealDistance(world,x,z)>.925)
  const matches=lights.filter(t=>Math.hypot(t.x-x+q.nx*q.reach,t.z-z+q.nz*q.reach)<.035)
  assert.equal(matches.length,1)
  assert(Math.abs(matches[0].y-gen.ground(x,z)-.132-h*.1)<.12)
  stats.lights++
}
console.log('Lane gardens and pendant lamps',stats)
assert(stats.lights===2&&stats.trees===1&&stats.hedges===69)
assert(stats.margin>.02&&stats.seal>.19)
