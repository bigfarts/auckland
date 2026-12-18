import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {kind,shopLights} from '../src/auckland/night-lamps-data.js'
import {railGuide,stationLenses} from '../src/auckland/night-lamps-station.js'
import {connections} from '../src/auckland/station-routes.js'
import {stationMeshes} from '../src/auckland/station-build.js'
import {stations,groundPoint,section} from '../src/auckland/station-index.js'
import {furnishings} from '../src/auckland/station-furniture.js'
import {beneathSlab} from '../src/auckland/night-lamps-platform.js'
import {layout,mastHeight,accessLane} from '../src/auckland/station-layout.js'
import {stationInterior} from '../src/auckland/station-chambers.js'
import {canopies} from '../src/auckland/station-canopy.js'

const {world,area}=district()
const b=new District(world,-3240,3000,60,0,1)
let strips=0,flights=0
const lenses=[]
b.line=(a,y,v,c,h,w,t,d,col,id)=>{
  assert.equal(id,'stationLight')
  const p=b.worldPoint(a,y,v),r=b.worldPoint(c,h,w)
  lenses.push([p,r])
}
for(const q of connections){
  b.canopyLights=[]
  lenses.length=0
  const n=Math.max(1,Math.ceil(q.span/7.547))
  const step=i=>q.count?Math.round(i*q.count/n)/q.count:i/n
  for(let i=0;i<n;i++){
    const a=step(i),c=step(i+1)
    if(c<=a||q.hidden)continue
    b.at(q.x,0,q.z,q.yaw,()=>railGuide(b,q,a,c))
  }
  if(q.indoor||q.hidden||!q.rails)assert.equal(b.canopyLights.length,0)
  if(q.count&&b.canopyLights.length)flights++
  if(!q.escalator)assert.equal(lenses.length,b.canopyLights.length)
  const data=shopLights([b.canopyLights])
  for(const [i,row] of b.canopyLights.entries()){
    const [x,z,y,w,yaw,slope]=row
    assert.ok(row.every(Number.isFinite)&&w>0)
    assert.equal(data[8*i+6],kind.railGuide)
    assert.ok(Math.abs(data[8*i+7]-slope)<1e-6)
    if(!q.escalator)for(const p of lenses[i]){
      const u=(p.z-z)*Math.sin(yaw)-(p.x-x)*Math.cos(yaw)
      assert.ok(Math.abs(y+slope*u-p.y)<1e-6)
      assert.ok(Math.abs((p.x-x)*Math.sin(yaw)+(p.z-z)*Math.cos(yaw))<1e-6)
      assert.ok(Math.abs(Math.abs(u)+.029-w*.5)<1e-6)
    }
    strips++
  }
}
assert.ok(strips>900&&flights>150)

// Multiple physical decks share one map location. Each lens must be
// attached to the nearest reachable level below it, not bare terrain.
let downlights=0
for(const name of ['Mt Albert','Homai']){
  const s=stations.get(name)[0]
  area(s.x,s.z,400)
  const keys=new Set()
  const lamps=[]
  for(const q of connections.filter(q=>q.s.name===name)){
    const n=Math.max(1,Math.ceil(q.span/7.547))
    for(let i=0;i<=n;i++){
      const t=q.span*i/n
      const x=Math.floor((q.x+t*q.tx)/60)*60,z=Math.floor((q.z+t*q.tz)/60)*60
      const key=x+','+z
      if(keys.has(key))continue
      keys.add(key)
      const d=new District(world,x,z,60,0,1)
      stationMeshes(d)
      lamps.push(...d.canopyLights||[])
    }
  }
  const low=lamps.filter(p=>p[6]===11),high=lamps.filter(p=>p[6]===4)
  if(name==='Homai'){
    assert.ok(low.length>=20)
    assert.ok(low.every(p=>Math.abs(p[3]-1.8475)<.01))
    const data=shopLights([low])
    assert.ok(low.every((_,i)=>data[8*i+6]===kind.lowRail))
  }else{
    assert.ok(high.filter(p=>Math.abs(p[3]-2.787)<.01).length>=16)
    assert.ok(high.filter(p=>Math.abs(p[3]-2.964)<.01).length>=28)
    const mast=layout(s).pieces.find(p=>p.kind==='mast'&&p.u> -48&&p.u< -36)
    assert.ok(mast&&!accessLane(s,mast.u,1.69))
    assert.ok(!world.bridges.obstructs(mast.x,mast.z,mast.y+.1,mast.y+mastHeight+.44,.91))
    assert.ok(!world.motorways.obscures(mast.x,mast.z,mast.y,mastHeight+.44,.91))
  }
  downlights+=low.length+high.length
}

// Each pavilion light reaches the deck via the cloth. On a tile edge,
// exactly one mesh should own the upward-facing projector under it.
for(const s of stations.get('Kingsland')){
  const {lights,roofs,pieces}=layout(s)
  const patches=lights.filter(r=>r[6])
  const lenses=[]
  const columns=roofs.flatMap(r=>r.sail.frames.filter(f=>f.pillar))
  assert.equal(columns.length,15)
  assert.equal(patches.length,columns.length)
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    const d=new District(world,60*(Math.floor(s.x/60)+i),60*(Math.floor(s.z/60)+j),60,0,1)
    d.box=(u,y,v,w,h,l,col,id)=>{
      if(id==='archLantern')lenses.push(d.worldPoint(u,y,v))
    }
    d.at(s.x,0,s.z,s.yaw,()=>canopies(d,s))
  }
  for(const [x,z,y,h] of patches){
    const match=lenses.findIndex(p=>Math.hypot(p.x-x,p.z-z)<1.43&&Math.abs((y-p.y)-.701)<.001)
    assert.ok(match>=0&&h>2.59&&h<4.17,'Missing uplight or conflicting canopy height at '+[x,z,y])
    lenses.splice(match,1)
  }
  assert.equal(lenses.length,0)
  for(const p of pieces)if(p.kind==='bench'){
    assert.ok(!accessLane(s,p.u,1.831))
    for(const post of columns)assert.ok(Math.abs(post.u-p.u)>p.width*.5+.12)
  }
}

// The lens and light may come from different tiles and representations.
// Match the glass, emitter and deck at every measured standard and at
// each slab-mounted fitting, including the angled approach ceilings.
let heads=0,battens=0
for(const name of ['Grafton','Orakei','Remuera','Penrose','Maungawhau','Henderson','Otahuhu','Paerata','Pukekohe']){
  for(const s of stations.get(name)){
    const {pieces,lights}=layout(s)
    const g=new District(world,s.x-230,s.z-230,460,0,1)
    const glass=[]
    g.box=(u,y,v,w,h,l,col,id)=>{
      if(id==='stationLight'&&(w===.471||w===.922))glass.push(g.worldPoint(u,y-h*.5,v))
    }
    g.at(s.x,0,s.z,s.yaw,()=>furnishings(g,s))
    for(const p of pieces){
      if(p.kind==='mast')assert.ok(!beneathSlab(s,p.u),name+' mast below roof at '+p.u)
      if(p.kind!=='batten'&&!(p.kind==='mast'&&p.arm))continue
      const deck=section(s,p.u)
      assert.ok(p.v>deck.a+.24&&p.v<deck.b-.24,name+' outside deck at '+p.u)
      const count=p.arm?2:1
      if(p.arm)heads+=2
      else battens++
      for(let i=0;i<count;i++){
        const [x,z]=groundPoint(s,p.u+(p.arm||0)*(2*i-1),p.v)
        const l=lights.find(([a,b])=>Math.hypot(a-x,b-z)<.001)
        assert.ok(l&&l[3]>2.2&&Math.abs(l[2]-l[3]-p.y)<.001,name+' missing platform light at '+p.u)
        const match=glass.findIndex(t=>Math.hypot(t.x-x,t.y-l[2],t.z-z)<.002)
        assert.ok(match>=0,name+' missing physical lens at '+p.u)
        glass.splice(match,1)
      }
    }
    assert.equal(glass.length,0,name)
  }
}
assert.equal(heads,14)
assert.equal(battens,39)

const fixture=new District(world,-3240,3000,60,0,1)
const entry=stationLenses(fixture)
const hall=stationInterior(entry)
for(const d of [hall,entry])d.at(-3194.05,51.737,3003.73,.328,()=>{
  d.box(0,2.7,0,1.031,.048,.065,0xf4f3e4,'stationLight')
  d.box(0,2.7,0,1.031,.048,.065,0x24ae46,'stationLight')
  d.pipe([0,3.041,0],[0,3.032,0],.067,0xfaf5db,'stationLight')
})
assert.equal(fixture.canopyLights.length,2)
console.log(strips,'rail sections,',flights,'exterior stair flights,',downlights,'sampled bridge fixtures,',heads,'heads and',battens,'battens')
