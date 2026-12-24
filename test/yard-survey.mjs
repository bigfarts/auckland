// Check yard/door alignment, the actual seal and kerb, all three detail
// bands and the walk in both directions, including stairs and side doors.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {bandSurvey} from '../src/auckland/architecture-band-plan.js'
import {homes} from '../src/auckland/homes.js'
import {accessPaths,frontagePlan} from '../src/auckland/streetscape-access.js'
import {surveyedYard} from '../src/auckland/streetscape-yard-survey.js'
import {accessFinish,finishFor} from '../src/auckland/access-surface.js'
import {boundaries,boundaryRuns,frontageFences,frontageFixtures} from '../src/auckland/streetscape-fronts.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {kerbOutline} from '../src/auckland/streetscape-curbs.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {roadLayers} from '../src/auckland/paving.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla} from '../src/auckland/archive.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'

const {world,area}=district()
area(-9090,-520,300)
const b=new District(world,-9250,-668,306,0,1)
const probes=[
  [3704262,30860571,[[.6,-2.46],[3.21,-1.42],[5.6,-1.25]],['timber','timber','steel'],
    [-8970.1,-559.5,.996414887,-.084601264]],
  [3728264,814224708,[[4.58,-7.93],[4.58,-3.49]],['timber','timber','timber','timber'],
    [-9163.6,-510,-.997630328,.068802092]],
  [3728257,814224708,[[6.41,-9.63],[4,-6],[2.05,-1.46]],['picket','picket']],
  [3728274,35156381,[[10.55,4.29],[8.81,2.59],[8.27,1.26]],['slat']],
  [3728301,814224708,[[6.53,-13.93],[4.44,-13.27],[-.66,-13.27]],[],[-9105.95,-561.45]],
  [3728302,814224708,[[-5.84,-9.75],[-2,-8.43],[1.12,-8.42]],[],[-9119.55,-563.3]],
  [3728310,35156381,[[-6.61,3.28],[-2.78,3.29]],['mesh','mesh','mesh','mesh'],[-9067.65,-512.45]],
  [-156254765136,814224708,[[-1.57,-5.47],[-1.63,-1.02],[-2.62,.05],[-2.69,3.21]],['basalt','basalt','steel']],
  [-156254832326,30860571,[[-1.62,-.47],[-5.19,2.49],[-5.13,7.32],[-3.94,7.32]],['slat','slat','timber','skirt','skirt']]
]
// Read the slat ends from the actual cut faces. The timber screen in
// frame 60 has about thirteen courses and three clear pixels per eleven.
function panel(data,w){
  const length=Math.hypot(w.bx-w.ax,w.bz-w.az)
  const tx=(w.bx-w.ax)/length,tz=(w.bz-w.az)/length
  const ys=new Set()
  for(const {id,p} of data.parts)if(id==='paling')for(let i=0;i<p.length;i+=3){
    const x=p[i]+data.x-w.ax,z=p[i+2]+data.z-w.az
    const t=tx*x+tz*z,d=tx*z-tz*x
    if(Math.abs(t)<.005&&d>.051&&d<.06)ys.add(p[i+1])
  }
  const rows=[...ys].sort((a,b)=>a-b)
  assert(Math.abs(rows.at(-1)-15.08)<.19)
  assert.equal(rows.length,26)
  const pitch=(rows[24]-rows[0])/12
  for(let i=2;i<rows.length;i+=2){
    const gap=(rows[i]-rows[i-1])/pitch
    assert(pitch>.086&&pitch<.098&&gap>.213&&gap<.285)
  }
}
const camera={position:{}}
const app=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),groups:new Map(),
  gardenSteps:new GardenSteps(),view:{camera}
})
const {kerbs}=roadLayers(b,3)
const walls=boundaryRuns(b,2),dry=frontageFences(b,2),fixtures=frontageFixtures(b,2)
const paths=accessPaths(b,2),routes=[],solid=[],stairs=[]
const buildings=new Map([...world.houses(b.cx,b.cz,168,true)].map(m=>[m.id,m]))
const stats={yards:0,links:0,fences:0,grass:0,routes:0,points:0,rise:0,triangles:[0,0,0]}
const find=(rows,p)=>rows.some(t=>Math.hypot(t.ax-p.ax,t.az-p.az,t.bx-p.bx,t.bz-p.bz)<.035)
assert(!buildings.has(3728311))
for(const [id,road,route,kinds,ref] of probes){
  const m=buildings.get(id),q=frontagePlan(b,m)
  assert(q?.yard,id)
  assert.equal(q.road.id,road)
  if(id===3704262||id===3728264){
    const door={...q.f.door,observed:null}
    assert(!surveyedYard(world,m,{...q.f,door}))
    assert(!surveyedYard(world,m,{...q.f,door:{...q.f.door,x:door.x+.31}}))
  }
  const altered=structuredClone(m.r)
  altered[1][0]++
  assert(!surveyedYard(world,{...m,r:altered},q.f))
  const [X,Z,C=.9938876,S=-.1103965]=ref??bandSurvey(m.r).sections.base
  const xy=([u,w])=>[X+C*u+S*w,Z+S*u-C*w]
  assert.deepEqual(q.yard.walls.map(w=>w.kind),kinds)
  for(const w of q.yard.walls){
    assert(find(walls,w)&&find(dry,w),'Missing fence at '+id)
    stats.fences++
  }
  if(q.yard.box){
    const [x,z]=q.yard.box
    assert(fixtures.some(p=>p.kind==='letterbox'&&Math.hypot(p.x-x,p.z-z)<.02))
  }
  const d=q.drive??q.foot
  assert.equal(q.paths.filter(p=>!p.joined).length,id===3728264?0:1)
  assert.equal(d.yard,id)
  assert(sealDistance(world,d.bx,d.bz,2)<-.12)
  if(id===3728264){
    assert(!q.drive&&d.maskOnly&&!d.drive)
    const [a,c]=q.yard.walls
    const leaf={ax:a.bx,az:a.bz,bx:c.ax,bz:c.az}
    assert(find(dry,leaf)&&!find(walls,leaf))
  }else assert(kerbs.some(({x,z,rings})=>rings.some((path,j)=>
    kerbOutline(b,x,z,path,!!j,[d],[]).events.some(v=>v.w>d.half))),'No kerb drop '+id)
  for(const p of q.paths){
    assert(paths.includes(p)&&p.observed)
    assert(!trunkInPath(p.ax,p.az,p.bx,p.bz,p.half,world))
    const turf=[],join=[]
    let painted=false
    accessFinish({save(){},transform(){},restore(){},beginPath(){},closePath(){},fill(){},
      moveTo(x,y){join.push([x,y])},lineTo(x,y){join.push([x,y])},fillRect(...rect){
      painted=true
      if(this.fillStyle==='#002000')turf.push(rect)
    }},p,false)
    assert.equal(painted,!p.maskOnly)
    if(id===3728257&&p===q.paths[2]){
      assert.equal(join.length,4)
      assert(join[1][0]<-5.6&&join[2][0]>-2.1)
      const len=Math.hypot(d.bx-d.ax,d.bz-d.az)
      const dx=(d.bx-d.ax)/len,dz=(d.bz-d.az)/len
      const length=Math.hypot(p.bx-p.ax,p.bz-p.az)
      const tx=(p.bx-p.ax)/length,tz=(p.bz-p.az)/length
      for(const offset of [-p.half,p.half]){
        const x=p.ax+tx*join[2][1]+tz*offset,z=p.az+tz*join[2][1]-tx*offset
        const gap=Math.abs((x-d.ax)*dz-(z-d.az)*dx)
        assert(Math.abs(gap-d.half)<.042)
      }
    }
    const expected=p===d&&(id===3728301||id===3728302)
    assert.equal(finishFor(p).strips,expected)
    assert.equal(turf.length,+expected)
    if(expected){
      const [u,from,width,length]=turf[0]
      assert(Math.abs(2*u+width)<.001&&width>=.72&&width<.86&&length>8.2)
      assert(from+length<Math.hypot(p.ax-p.bx,p.az-p.bz)-.8)
      stats.grass++
    }
    stats.links++
  }
  const start=[d.bx,d.bz],door=[q.f.door.x,q.f.door.z]
  routes.push([id,[start,[d.ax,d.az]]])
  const way=route.map(xy)
  if(id!==-156254765136)way.unshift(start)
  const prev=way.at(-1),end=Math.hypot(door[0]-prev[0],door[1]-prev[1])
  way.push(door.map((v,i)=>v+(prev[i]-v)*.365/end))
  routes.push([id,way])
  if(id===3704262){
    assert(!surveyedYard(world,m,{...q.f,garage:null}))
    routes.push([id,[start,...[[.57,-2.47],[3.19,-.59],[3.22,.9]].map(xy)]])
    // Round the corrected street corner inside the old roof outline.
    routes.push([id,[start,...[[.57,-2.47],[.54,.47],[.52,3.17]].map(xy)]])
    routes.push([id,[start,...[[-2.08,-2.06],[-2.78,10.53],[-3.03,19.42]].map(xy)]])
  }
  if(id===-156254832326){
    routes.push([id,[start,...[[-1.79,-.66],[-5.51,2.48],[-5.62,18.99]].map(xy)]])
    routes.push([id,[start,...[[-1.44,-1.55],[5.17,-1.55],[5.24,-.44]].map(xy)]])
    assert(q.f.units[0].steps.count>=4)
  }
  const body=new District(world,m.x-.01,m.z-.01,.02,0,1)
  homes(body)
  const built=body.finish()
  solid.push(...built.solids)
  if(built.gardenSteps)stairs.push({gardenSteps:built.gardenSteps})
  for(let i=0;i<3;i++){
    const x=q.x+q.nx*q.rim,z=q.z+q.nz*q.rim
    const local=new District(world,x-.01,z-.01,.02,i,1)
    if(i===2)local.box(0,0,0,.1,.1,.1,0x111111,'far')
    boundaries(local,survey(local,31))
    const data=local.finish()
    if(!i&&id===3728264)assert.equal(data.decor.filter(d=>d.kind==='gardenGate').length,1)
    if(!i&&id===-156254832326)for(const edge of q.yard.walls.slice(0,2))panel(data,edge)
    for(const part of data.parts){
      for(const a of [part.p,part.c,part.n,part.u])assert(a.every(Number.isFinite))
      assert(part.i.every(k=>k>=0&&k*3<part.p.length))
      stats.triangles[i]+=part.i.length/3
    }
  }
  stats.yards++
}
boundaries(b,survey(b,32))
const data=b.finish()
app.gardenSteps.rebuild([data,...stairs])
solid.push(...data.solids)
const solids=solid.map(([x,z,w,d,a])=>({x,z,w,d,s:Math.sin(a),c:Math.cos(a)}))
for(const [id,way] of routes)for(const path of [way,way.slice().reverse()]){
  let prior=null
  for(let k=1;k<path.length;k++){
    const [ax,az]=path[k-1],[bx,bz]=path[k]
    const n=Math.ceil(Math.hypot(ax-bx,az-bz)/.062)
    for(let i=0;i<=n;i++){
      const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n
      const [a,c]=toVilla(x,z),y=app.floor(a,c,prior)
      app.obstacles.set(Math.floor(x/12)*65536+Math.floor(z/12),solids)
      if(prior!=null){
        stats.rise=Math.max(stats.rise,Math.abs(y-prior))
        assert(!app.blocked(a,c,prior),'Blocked '+[id,x,z])
      }
      camera.position.x=a
      camera.position.z=c
      prior=y
      stats.points++
    }
  }
  stats.routes++
}
console.log('Surveyed front yards',stats)
assert(stats.points>10500&&stats.rise<.211)
assert(stats.triangles[0]<16000&&stats.triangles[1]<7500&&stats.triangles[2]<640)
