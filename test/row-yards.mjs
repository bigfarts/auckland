// node test/row-yards.mjs [--controls]
// Registered paths, movable gate leaves and hedge clearances for
// several independent entrances on a common roof and wall survey.
import * as T from 'three'
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {bandPages} from '../src/auckland/architecture-veranda-data.js'
import {frontagePlan,accessPaths} from '../src/auckland/streetscape-access.js'
import {surveyedYard} from '../src/auckland/streetscape-yard-survey.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {mountYard,moveLeaf,walkGates} from '../src/auckland/streetscape-gate-motion.js'
import {stoopHeight} from '../src/auckland/architecture-steps.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {treesIn} from '../src/auckland/forest.js'
import {plant} from '../src/auckland/vegetation-flora.js'
import {treeAxes} from '../src/auckland/vegetation-packet.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla} from '../src/auckland/archive.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'

const {world,area}=district()
area(15000,13391,340)
const camera={position:new T.Vector3()}
const app=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),groups:new Map(),
  gardenSteps:new GardenSteps(),view:{camera}
})
const controls=process.argv.includes('--controls'),list=[]
const stats={gates:0,routes:0,steps:0,rise:0,plants:0,gap:Infinity}
const models=new Map(),hedges=controls?[]:[0,1,2].flatMap(l=>plant('hedge',l,models))
const items=[],objects=[],blocks=[]
if(!controls)for(const ox of [14940,15000]){
  const b=new District(world,ox,13380,60,0,2)
  homes(b)
  streetscape(b)
  const data=b.finish(),group=new T.Group(),mat=new T.MeshBasicMaterial()
  for(const part of data.parts){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(part.p,3))
    g.setAttribute('normal',new T.BufferAttribute(part.n,3,true))
    group.add(new T.Mesh(g,mat))
  }
  mountYard(app,group,data)
  objects.push(...data.solids.map(([x,z,w,d,a])=>({x,z,w,d,s:Math.sin(a),c:Math.cos(a)})))
  blocks.push(data)
  items.push(...[...app.yardGates].at(-1).map(g=>({b,g})))
}
app.gardenSteps.rebuild(blocks)
function testGate(b,g,m){
  const r=g.row
  let top=0
  for(let i=0;i<=8;i++){
    moveLeaf(g,i/8)
    for(const {g:geo,start,end} of g.parts){
      const a=geo.attributes.position.array
      for(let k=start;k<end;k+=3){
        const x=a[k]+b.ox,z=a[k+2]+b.oz
        const ground=groundAt(b,x,z)+.132
        assert(a[k+1]>Math.max(ground,stoopHeight(world,m,x,z)??-Infinity)+.019)
        if(!i)top=Math.max(top,a[k+1])
        if(i===8)assert(Math.abs((x-r.x)*r.tx+(z-r.z)*r.tz)>.284)
      }
    }
  }
  assert(Math.abs(top-45.51)<.07)
  moveLeaf(g,0)
  stats.gates++
}
function travel(route,xy,gate){
  const [u,w]=route.at(-2)
  for(const side of [0,-.2,.2]){
    // On the last approach the door and gate are nearly two metres
    // apart along the frontage. Check the transverse leg too.
    const points=route.map(([x,z],i)=>[x+side,z+(route.length>3&&(i===1||i===2)?side:0)])
    for(const path of [points,points.slice().reverse()]){
      let prior=null
      for(let k=1;k<path.length;k++){
        const [a,b]=path[k-1],[d,h]=path[k]
        const count=Math.ceil(Math.hypot(a-d,b-h)/.044)
        for(let i=0;i<=count;i++){
          const s=a+(d-a)*i/count,t=b+(h-b)*i/count
          const [x,z]=xy(s,t),[X,Z]=toVilla(x,z),y=app.floor(X,Z,prior)
          app.obstacles.set(Math.floor(x/12)*65536+Math.floor(z/12),objects)
          if(prior!=null){
            stats.rise=Math.max(stats.rise,Math.abs(y-prior))
            assert(!app.blocked(X,Z,prior),'Obstructed approach '+[s,t])
          }
          camera.position.set(X,y+1.67,Z)
          walkGates(app,1/45)
          if(Math.hypot(s-u,t-w)<.24)assert.equal(gate.f,1)
          prior=y
          stats.steps++
        }
      }
      stats.routes++
    }
  }
}
for(const id of [4100603,4100607]){
  const {sections:{base}}=bandPages['12_11'].plans.find(p=>p.id===id)
  const [x,z,c,s]=base
  const local=(a,b)=>[(a-x)*c+(b-z)*s,(a-x)*s-(b-z)*c]
  const xy=(u,w)=>[x+c*u+s*w,z+s*u-c*w]
  const [xc,zc]=xy(13.2,-2)
  const m=[...world.houses(x,z,46)].find(p=>p.id===id)
  const yard=new District(world,xc-17,zc-17,34,0,1)
  const q=frontagePlan(yard,m)
  const gates=q.yard.gates.map(g=>local((g.ax+g.bx)*.5,(g.az+g.bz)*.5))
  list.push({id,base,gates,datum:m.r[2]*.1,garden:q.yard.garden})
  if(controls)continue
  assert(gates.length===4&&!q.drive&&q.foot.maskOnly)
  const r=structuredClone(m.r)
  r[1][0]++
  assert(!surveyedYard(world,{...m,r},q.f))
  assert(!surveyedYard(world,m,{...q.f,units:q.f.units.slice().reverse()}))
  const paths=accessPaths(yard)
  const foot=q.paths.filter(p=>!p.maskOnly)
  for(const [i,[u,w]] of gates.entries()){
    const [a,h]=xy(u,w)
    const {b,g}=items.find(({g})=>Math.hypot(g.row.x-a,g.row.z-h)<.001)
    testGate(b,g,m)
    const {door}=q.f.units[i]
    const route=[[local(door.x,door.z)[0],-.344]]
    let ax=door.x,az=door.z
    for(const p of foot){
      if(Math.hypot(p.ax-ax,p.az-az)>.003)continue
      assert(paths.includes(p)&&p.observed&&!p.drive)
      ax=p.bx
      az=p.bz
      route.push(local(ax,az))
    }
    const [l,r]=route.at(-2)
    assert(Math.hypot(u-l,w-r)<.006&&route.at(-1)[1]<-5)
    if(i===3&&id===4100607)assert(route[1][0]-route[2][0]>1.8)
    travel(route,xy,g)
  }
  for(const level of [0,1]){
    const block=new District(world,yard.ox,yard.oz,yard.size,level,1)
    treesIn(block)
    const plants=block.crowns.filter(t=>t.form==='hedge')
    for(const [a,d,b,e,h,w] of q.yard.garden){
      const n=Math.ceil(Math.hypot(b-a,e-d)/Math.min(.71,w))
      for(let i=0;i<n;i++){
        const f=(i+.5)/n
        const [ax,az]=xy(a+(b-a)*f,d+(e-d)*f)
        const t=plants.find(t=>Math.hypot(t.x+block.ox-ax,t.z+block.oz-az)<.003)
        assert(t&&Math.abs(t.h-h)<.001)
        if(level)continue
        const axes=new Float32Array(16)
        treeAxes(axes,0,t,t.form)
        for(const [geo] of hedges){
          const g=geo.getAttribute('position')
          for(let j=0;j<g.count;j++){
            const U=g.getX(j),Y=g.getY(j),W=g.getZ(j)
            const u=ax+axes[0]*U+axes[4]*Y+axes[8]*W
            const v=az+axes[2]*U+axes[6]*Y+axes[10]*W
            const [r]=local(u,v)
            for(const [gate] of gates)stats.gap=Math.min(stats.gap,Math.abs(r-gate))
          }
        }
        stats.plants++
      }
    }
  }
}
if(controls)console.log(JSON.stringify(list))
else{
  assert(stats.routes===48&&stats.gates===8&&stats.rise<.166)
  assert(stats.plants===58&&stats.gap>.524)
  console.log('Multi-entry approaches',stats)
}
