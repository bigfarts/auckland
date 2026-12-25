// node test/yard-howick.mjs
// Surveyed walls, low plant runs and access must agree even when the
// kerb crossing or the gate moved from the previous generated entrance.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {accessPaths,frontagePlan} from '../src/auckland/streetscape-access.js'
import {surveyedYard} from '../src/auckland/streetscape-yard-survey.js'
import {boundaries,boundaryRuns,frontageFences} from '../src/auckland/streetscape-fronts.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {kerbOutline} from '../src/auckland/streetscape-curbs.js'
import {roadLayers} from '../src/auckland/paving.js'
import {treePacket} from '../src/auckland/vegetation-packet.js'
import {plant} from '../src/auckland/vegetation-flora.js'
import {crown} from '../src/auckland/vegetation-growth.js'
import {profiles} from '../src/auckland/vegetation-profiles.js'
import {nearSegment} from '../src/auckland/world.js'
import {vergeLanes} from '../src/auckland/streetscape-verge.js'
import {treesIn} from '../src/auckland/forest.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
import {touchesLotFence} from '../src/auckland/vegetation-hedgerows.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla} from '../src/auckland/archive.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'

const {world,area}=district()
area(16840,4490,260)
const b=new District(world,16770,4420,140,0,1)
const walls=boundaryRuns(b),dry=frontageFences(b),paths=accessPaths(b)
const {kerbs}=roadLayers(b,3)
const camera={position:{}}
const app=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),groups:new Map(),
  gardenSteps:new GardenSteps(),view:{camera}
})
const match=(lines,p)=>lines.some(t=>Math.hypot(t.ax-p.ax,t.az-p.az,t.bx-p.bx,t.bz-p.bz)<.01)
const routes=[],solids=[],stairs=[],stats={plants:0,walked:0,rise:0}
const lanes=[...world.segments(b.cx,b.cz,150)].filter(r=>r.id===28462419)
  .flatMap(r=>vergeLanes(r)).filter((v,i,all)=>all.findIndex(t=>t.ax===v.ax&&t.az===v.az)===i)
const gap=(x,z,p)=>Math.sqrt(nearSegment(x,z,p.ax,p.az,p.bx,p.bz))
const models=new Map(),meshes=new Map()
function clearance(t,x,z,plan){
  const [{form,data:m}]=treePacket([t],1)
  if(!meshes.has(form))meshes.set(form,[0,1,2].flatMap(level=>
    t.recovered?crown(form,level,models,profiles[form]):plant(form,level,models)))
  const paving=[...lanes,...plan.paths.filter(p=>!p.maskOnly)]
  let space=Infinity
  for(const [g] of meshes.get(form)){
    const v=g.attributes.position
    for(let j=0;j<v.count;j++){
      const u=v.getX(j),h=v.getY(j),w=v.getZ(j)
      const a=x+m[0]*u+m[4]*h+m[8]*w,c=z+m[2]*u+m[6]*h+m[10]*w
      const height=m[5]*h+m[13]-t.y-.132
      if(height<-.035||height>2.23)continue
      for(const p of paving)space=Math.min(space,gap(a,c,p)-p.half)
      if(height<1.61)for(const p of plan.yard.walls)assert(gap(a,c,p)>.18)
    }
  }
  assert(space>.045,'Low branches on the footpath or drive '+[form,x,z,space])
}

const sites=[4075709,4075712,4075750]
for(const id of sites){
  const m=[...world.houses(b.cx,b.cz,80)].find(m=>m.id===id)
  const q=frontagePlan(b,m)
  assert(q.yard&&q.road.id===28462419)
  const changed=structuredClone(m.r)
  changed[1][0]++
  assert(!surveyedYard(world,{...m,r:changed},q.f))
  assert(!surveyedYard(world,{...m,s:{...m.s,i:m.s.i-1}},q.f))
  const {swing,walls:runs}=q.yard
  assert.equal(runs.length,id===4075750?4:2)
  for(const w of runs)assert(match(walls,w)&&match(dry,w))
  const a=runs[swing[0]],c=runs[swing[1]]
  const gate={ax:a.bx,az:a.bz,bx:c.ax,bz:c.az}
  assert(match(dry,gate)&&!match(walls,gate))
  const [edge,...walk]=q.paths
  for(const p of q.paths){
    assert(paths.includes(p)&&p.observed)
    assert(!trunkInPath(p.ax,p.az,p.bx,p.bz,p.half,world))
  }
  assert(sealDistance(world,edge.bx,edge.bz,2)<-.12)
  if(id===4075712)assert(!q.drive&&!edge.drive&&edge.maskOnly,'False crossing through the masonry wall')
  else{
    assert(edge===q.drive&&kerbs.some(({x,z,rings})=>rings.some((path,j)=>
      kerbOutline(b,x,z,path,!!j,[edge],[]).events.some(v=>v.w>edge.half))))
    routes.push([id,[[edge.bx,edge.bz],[edge.ax,edge.az]]])
  }
  for(const path of walk)assert.equal(!!path.maskOnly,id===4075750,'Grass or paving change')
  if(id!==4075750){
    const end=walk.at(-1)
    assert(lanes.some(p=>gap(end.bx,end.bz,p)<.04),'Gate path misses the concrete centre')
  }
  const way=walk.map(p=>[p.bx,p.bz])
  const step=walk[0],d=Math.hypot(step.bx-step.ax,step.bz-step.az)
  way.unshift([step.ax+.37*(step.bx-step.ax)/d,step.az+.37*(step.bz-step.az)/d])
  if(id!==4075709)way.push([edge.bx,edge.bz])
  routes.push([id,way])
  const body=new District(world,m.x-.01,m.z-.01,.02,0,1)
  homes(body)
  const built=body.finish()
  stairs.push(built)
  solids.push(...built.solids)
  const [ox,oz,tx,tz]=q.yard.base
  const keys=new Set()
  for(const tier of [0,1]){
    const block=new District(world,m.x-24,m.z-24,48,tier,1)
    treesIn(block)
    const site=new PlantingSite(block)
    let count=0,palms=0,forks=0
    for(const t of block.crowns){
      const x=t.x+block.ox,z=t.z+block.oz
      const u=tx*(x-ox)+tz*(z-oz),w=tz*(x-ox)-tx*(z-oz)
      if(id===4075750&&Math.hypot(x-16877.5,z-4463.5)<.36){
        assert.equal(t.form,'palm')
        assert.equal(t.h,4)
        if(!tier)clearance(t,x,z,q)
        palms++
        continue
      }
      if(id===4075750&&Math.hypot(x-16872.29,z-4461.81)<1.35){
        assert(t.recovered&&t.form==='rock'&&t.h===7.82)
        assert(Math.hypot(x-16872.29,z-4461.81)<.01)
        assert(site.clear(x,z,.7)&&!site.paved(x,z)&&sealDistance(world,x,z,3)>1.3)
        if(!tier)clearance(t,x,z,q)
        forks++
        continue
      }
      if(u<0||u>14||w> -3.5||w< -7.1||!t.form)continue
      assert.equal(t.form,id===4075750?'lily':'shrub')
      if(t.rx!==t.rz&&!tier)clearance(t,x,z,q)
      const r=t.rz*(t.form==='shrub'?1.27:1.11)
      assert(site.clear(x,z,r,r+.073)&&!touchesLotFence(site,x,z,r))
      assert(Math.abs(t.y-site.elevation(x,z))<.001)
      if(!tier)keys.add(t.key)
      else assert(keys.has(t.key))
      count++
    }
    assert.equal(count,id===4075750?6:id===4075712?8:13)
    if(id===4075750)assert(palms===1&&forks===1)
  }
  stats.plants+=keys.size
}
// A single gateway serves the pedestrian entry and garage in this yard.
// Follow the dogleg onto the court, then along both sides of the bay.
{
  const id=4075739,house=[...world.houses(b.cx,b.cz,80)].find(m=>m.id===id)
  const q=frontagePlan(b,house)
  assert(q.yard&&q.road.id===28462419)
  const [x,z,c,s]=q.yard.base
  const xy=(u,w)=>[x+u*c+w*s,z+u*s-w*c]
  const changed=structuredClone(house.r)
  changed[1][0]++
  assert(!surveyedYard(world,{...house,r:changed},q.f))
  assert.equal(q.yard.walls.length,3)
  assert(!q.yard.swing)
  for(const wall of q.yard.walls)assert(match(walls,wall)&&match(dry,wall))
  const [edge,wing,turn,strip,start,bend,walk]=q.paths
  for(const p of q.paths)assert(p.observed&&paths.includes(p))
  for(const p of [wing,turn,strip])assert(p.drive&&p.deck&&!p.maskOnly)
  assert(wing.half>3&&turn.half>1.8&&strip.half>2.68)
  assert(q.drive===edge&&sealDistance(world,edge.bx,edge.bz,2)<-.12)
  assert(kerbs.some(({x,z,rings})=>rings.some((path,j)=>
    kerbOutline(b,x,z,path,!!j,[edge],[]).events.some(v=>v.w>edge.half))))
  assert([start,bend,walk].every(p=>p.maskOnly))
  assert(!trunkInPath(edge.ax,edge.az,edge.bx,edge.bz,edge.half,world))
  assert(lanes.some(p=>gap(walk.bx,walk.bz,p)<p.half))
  const body=new District(world,house.x-.02,house.z-.02,.04,0,1)
  homes(body)
  const built=body.finish()
  stairs.push(built)
  solids.push(...built.solids)
  for(const d of [-.316,0,.316]){
    routes.push([id,[xy(13.08+d,3.76),xy(13.08+d,-.49),xy(15.68+d,-2.15),xy(15.96+d,-4.39)]])
    routes.push([id,[xy(15.58+2*d,3.76),xy(15.79+2*d,-2.53),xy(16.34+2*d,-8.41)]])
  }
}
// The caravan is on a side pad, independent of the porch. Verify both
// approaches, including where the old slat screen crossed the parking.
{
  area(16673,4481,211)
  const id=4072972,tile=new District(world,16645,4460,55,0,1)
  const m=[...world.houses(16673,4481,58)].find(m=>m.id===id)
  const plan=frontagePlan(tile,m)
  assert(plan.yard&&!plan.f.garage&&plan.road.id===28462659)
  const {drive,foot,yard}=plan,[edge,pad,walk]=plan.paths
  assert(drive===edge&&foot===walk&&walk.observed&&pad.deck&&pad.observed)
  assert(!surveyedYard(world,m,{...plan.f,door:{...plan.f.door,x:plan.f.door.x+.1}}))
  assert(!surveyedYard(world,{...m,s:{...m.s,r:[]}},plan.f))
  const frontage=boundaryRuns(tile),dry=frontageFences(tile)
  const [left,right]=yard.walls
  for(const wall of yard.walls)assert(wall.kind==='picket'&&match(frontage,wall)&&match(dry,wall))
  const gate={ax:left.bx,az:left.bz,bx:right.ax,bz:right.az}
  assert(match(dry,gate)&&!match(frontage,gate))
  const paths=accessPaths(tile)
  const publicWalk=[...world.segments(16673,4485,54)].filter(r=>r.id===plan.road.id).flatMap(r=>vergeLanes(r))
  assert(publicWalk.some(p=>gap(walk.bx,walk.bz,p)<.04))
  const {kerbs}=roadLayers(tile,3)
  assert(kerbs.some(({x,z,rings})=>rings.some((p,j)=>
    kerbOutline(tile,x,z,p,!!j,[drive],[]).events.some(v=>v.w>drive.half))))
  for(const p of plan.paths)assert(paths.includes(p)&&!trunkInPath(p.ax,p.az,p.bx,p.bz,p.half,world))
  for(const tier of [0,1]){
    const block=new District(world,m.x-24,m.z-24,48,tier,1)
    treesIn(block)
    for(const [x,z,h] of [[16667.5183,4482.9139,2.315],[16672.1771,4483.7191,2.387]]){
      const t=block.crowns.find(t=>Math.hypot(t.x+block.ox-x,t.z+block.oz-z)<.004)
      assert(t?.form==='shrub'&&Math.abs(t.h-h)<.005)
      if(!tier){
        clearance(t,x,z,{yard,paths:[...plan.paths,...publicWalk]})
        stats.plants++
      }
    }
  }
  homes(tile)
  boundaries(tile,survey(tile,32))
  const built=tile.finish()
  stairs.push(built)
  solids.push(...built.solids)
  const [x,z,c,s]=yard.base
  const xy=(u,w)=>[x+c*u+s*w,z+s*u-c*w]
  for(const d of [-.22,0,.22]){
    routes.push([id,[xy(8.24+d,-1.48),xy(8.16+d,-7.52)]])
    routes.push([id,[xy(-6.17+d,-9.19),xy(-6.1+d,-2.21),xy(-1.02,-2.21+d)]])
  }
}

boundaries(b,survey(b,32))
const data=b.finish()
app.gardenSteps.rebuild([data,...stairs])
solids.push(...data.solids)
const objects=solids.map(([x,z,w,d,a])=>({x,z,w,d,s:Math.sin(a),c:Math.cos(a)}))
for(const [id,way] of routes)for(const path of [way,way.slice().reverse()]){
  let prior=null
  for(let k=1;k<path.length;k++){
    const [ax,az]=path[k-1],[bx,bz]=path[k]
    const n=Math.ceil(Math.hypot(ax-bx,az-bz)/.06)
    for(let i=0;i<=n;i++){
      const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n
      const [a,c]=toVilla(x,z),y=app.floor(a,c,prior)
      app.obstacles.set(Math.floor(x/12)*65536+Math.floor(z/12),objects)
      if(prior!=null){
        stats.rise=Math.max(stats.rise,Math.abs(y-prior))
        assert(!app.blocked(a,c,prior),'Blocked '+[id,x,z])
      }
      camera.position.x=a
      camera.position.z=c
      prior=y
      stats.walked++
    }
  }
}
console.log('Howick front screens',stats)
assert(stats.walked>2100&&stats.rise<.211)
