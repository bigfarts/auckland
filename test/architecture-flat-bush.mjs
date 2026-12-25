// node test/architecture-flat-bush.mjs
// A single physical crossing leads to both the left shutter and a
// separate door beneath a pair of masonry piers. Use the emitted mesh,
// obstacles and walking surface, including the gate on the slope.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {bandPages} from '../src/auckland/architecture-veranda-data.js'
import {recordedWalls} from '../src/survey/evidence.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {accessPaths,frontagePlan} from '../src/auckland/streetscape-access.js'
import {surveyedYard} from '../src/auckland/streetscape-yard-survey.js'
import {boundaries,boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {accessFinish} from '../src/auckland/access-surface.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {kerbOutline} from '../src/auckland/streetscape-curbs.js'
import {roadLayers} from '../src/auckland/paving.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {treePacket} from '../src/auckland/vegetation-packet.js'
import {treesIn} from '../src/auckland/forest.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {plant} from '../src/auckland/vegetation-flora.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla} from '../src/auckland/archive.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'

const {world,area}=district()
const {id,stamp,sections:{base:[x,z,c,s]}}=bandPages['12_11'].plans.find(p=>p.id===4101327)
const location=(u,w)=>[x+c*u+s*w,z+s*u-c*w]
const local=(a,b)=>[(a-x)*c+(b-z)*s,(a-x)*s-(b-z)*c]
area(x,z,196)
const m=[...world.houses(x,z,40)].find(p=>p.id===id)
const observed=recordedWalls({id,stamp,evidence:{stamp}})
assert.equal(observed.walls,3)
assert.equal(observed.glass.length,2,'Do not count partially screened lights')
assert.deepEqual(observed.photo.frames,[81,79])
const yard=new District(world,x-26,z-26,52,0,1)
const q=frontagePlan(yard,m),paths=accessPaths(yard)
const changed=structuredClone(m.r)
changed[1][1]++
assert(!surveyedYard(world,{...m,r:changed},q.f))
assert.equal(q.yard.walls.length,2)
for(const w of q.yard.walls)assert(boundaryRuns(yard).some(p=>
  Math.hypot(p.ax-w.ax,p.az-w.az,p.bx-w.bx,p.bz-w.bz)<.01))
const edge=q.drive
assert(q.road.id===318180314&&edge&&sealDistance(world,edge.bx,edge.bz,2)<-.12)
assert(!trunkInPath(edge.ax,edge.az,edge.bx,edge.bz,edge.half,world))
const {kerbs}=roadLayers(yard,3)
assert(kerbs.some(({x,z,rings})=>rings.some((path,j)=>
  kerbOutline(yard,x,z,path,!!j,[edge],[]).events.some(v=>v.w>edge.half))))
for(const p of q.paths)assert(p.observed&&paths.includes(p))
assert.equal(q.paths.filter(p=>p.drive&&!p.deck).length,1)
assert(q.paths.slice(1,4).every(p=>p.drive&&p.deck))
const camera={position:{}}
const app=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),groups:new Map(),
  gardenSteps:new GardenSteps(),view:{camera}
})
// Retain the one palm actually supported by both views and the laser.
function checkPalm(level){
  const [a,b]=location(-.306,-1.98)
  const span=level===2?120:60
  const block=new District(world,Math.floor(a/span)*span,Math.floor(b/span)*span,span,level,1)
  const crowns=[...correctedTrees(block)].filter(t=>Math.hypot(t.x-a,t.z-b)<1.6)
  assert.equal(crowns.length,1)
  const palm=crowns[0]
  assert(Math.hypot(palm.x-a,palm.z-b)<.036&&Math.abs(palm.y-world.terrain(a,b))<.035)
  assert.equal(palm.palmSource,3)
  const [{form,data:q}]=treePacket(crowns,2)
  assert.equal(form,'palm')
  let peak=0
  for(const [geometry] of plant(form,level)){
    const p=geometry.attributes.position
    for(let i=0;i<p.count;i++){
      const dx=p.getX(i),h=p.getY(i),dz=p.getZ(i)
      const x=q[12]+q[0]*dx+q[4]*h+q[8]*dz,z=q[14]+q[2]*dx+q[6]*h+q[10]*dz
      assert(!world.blocked(x,z,.075),'Palm frond inside neighbouring house')
      const [u,w]=local(x,z)
      assert(!(h*q[5]<2.2&&w<.5&&u>1.67),'Shaft in garage approach')
      peak=Math.max(peak,q[13]+h*q[5]-palm.y)
    }
    geometry.dispose()
  }
  assert(Math.abs(peak-5.64)<.165)
}

function measure(b,local,base){
  const panels=[],cover=[]
  const face=b.face.bind(b)
  b.face=(kind,col,...args)=>{
    const points=args.slice(0,4).filter(Boolean).map(([a,y,h])=>{
      const v=b.worldPoint(a,y,h)
      return [...local(v.x,v.z),v.y-base]
    })
    if(kind==='archIron')cover.push(points)
    const [us,ws,ys]=[0,1,2].map(i=>points.map(p=>p[i]))
    panels.push({kind,col,l:Math.min(...us),r:Math.max(...us),a:Math.min(...ys),h:Math.max(...ys),
      near:Math.min(...ws),far:Math.max(...ws)})
    return face(kind,col,...args)
  }
  homes(b)
  const data=b.finish()
  return {panels,cover,data}
}

const stats={levels:0,walked:0,rise:0}
for(const level of [0,1,2]){
  checkPalm(level)
  const b=new District(world,m.x-.02,m.z-.02,.04,level,1)
  const f=frontage(b,m)
  assert(!f.garage&&!f.wing&&f.units.length===1)
  const [u,w]=local(f.door.x,f.door.z)
  assert(Math.abs(u-7.63)<.07&&Math.abs(w-.56)<.08)
  const {panels,cover,data}=measure(b,local,34.9)
  // One three-light casement has a continuous pale blind. Verify the
  // hem from the final glass vertices at all three walking distances.
  const pane=data.parts.find(p=>p.id==='housePane')
  const hems=[]
  for(let i=0;i+7<pane.u.length;i+=8){
    const code=Math.floor(pane.u[i]/2)-1,blind=code>>15
    if(blind<=0)continue
    assert.equal(code%32768>>10,3)
    assert.equal(pane.u[i]+1,pane.u[i+2])
    const j=i*1.5,h=pane.p[j+10]-pane.p[j+1]
    hems.push(pane.p[j+10]-34.9-h*(blind-1)/32)
  }
  assert.equal(hems.length,1)
  assert(Math.abs(hems[0]-4.08)<.035,'Blind hem at '+hems[0])
  const shutters=panels.filter(p=>p.kind==='paint'&&p.r-p.l>4&&p.h-p.a>2&&p.near<1&&p.far-p.near<.15)
  assert.equal(shutters.length,1,'Missing or repeated shutter')
  const shutter=shutters[0]
  assert(Math.abs(shutter.l-1.73)<.07&&Math.abs(shutter.r-6.02)<.07&&
    Math.abs(shutter.h-2.17)<.01&&Math.abs(shutter.near-.72)<.082)
  const glass=panels.filter(p=>p.kind==='housePane'&&p.near>-.04&&p.far<.89)
  assert.equal(glass.filter(p=>p.l>7.48&&p.r<7.93&&p.h<2.07).length,3)
  for(const [a,h,l,r] of [[3.82,4.98,1.62,4.53],[3.03,4.88,7.15,7.96],
    [3.81,4.97,10.83,12.59],[.87,2.11,10.83,12.59]]){
    assert(glass.some(p=>p.l>=l-.09&&p.r<=r+.09&&p.a>a-.1&&p.h<h+.1))
  }
  const faceAt=(kind,u,h,w)=>panels.some(p=>p.kind===kind&&p.l<=u&&p.r>=u&&p.a<=h&&p.h>=h&&
    Math.abs(p.near-w)<.11&&Math.abs(p.far-w)<.11)
  if(level<2){
    assert(faceAt('homeBrick',1.36,3.1,.56))
    assert(faceAt('siding',5.41,3.1,.56))
    assert(faceAt('siding',8.3,5.43,-.743))
    assert(faceAt('siding',11.4,3.06,.16))
    assert(faceAt('homeBrick',13.11,3.2,.16))
  }
  assert(!faceAt('siding',3.4,1.08,.56)&&!faceAt('homeBrick',3.4,1.08,.56))
  // One shared pitch, then two distinct roofs where the lower gable
  // slips under the eave. A plaster wall at the drip would fight the rim.
  const layers=(u,w)=>cover.filter(p=>{
    const signs=p.map(([x,z],i)=>{
      const [a,h]=p[(i+1)%p.length]
      return (u-x)*(h-z)-(w-z)*(a-x)
    })
    return signs.every(v=>v>0)||signs.every(v=>v<0)
  }).length
  assert.equal(layers(7.921,-.154),1)
  assert.equal(layers(9.279,-.153),2)
  assert(!faceAt('plaster',9.19,6.12,-.41))
  stats.levels++
  if(level)continue
  const routes=[]
  for(const d of [-.24,0,.24]){
    routes.push([[7.603+d,.245],[8.06+d,-.47],[8.06+d,-1.14],[5.87+d,-3.57],[5.68+d,-6.74]])
    routes.push([[3.91+6*d,.204],[4.18+6*d,-4.62],[4.52+6*d,-10.75]])
  }
  const objects=walk(yard,data,location,routes)
  for(const u of [7.08,9.54])assert(objects.some(p=>Math.hypot(...local(p.x,p.z).map((v,i)=>v-[u,-.55][i]))<.03))
}

function walk(yard,data,location,routes){
  boundaries(yard,survey(yard,32))
  const boundary=yard.finish()
  app.gardenSteps.rebuild([data,boundary])
  const objects=[...data.solids,...boundary.solids].map(([x,z,w,d,a])=>({x,z,w,d,s:Math.sin(a),c:Math.cos(a)}))
  for(const route of routes)for(const path of [route,route.slice().reverse()]){
    let prior=null
    for(let k=1;k<path.length;k++){
      const [a,b]=path[k-1],[d,h]=path[k]
      const count=Math.ceil(Math.hypot(a-d,b-h)/.047)
      for(let i=0;i<=count;i++){
        const u=a+(d-a)*i/count,w=b+(h-b)*i/count
        const [x,z]=location(u,w),[X,Z]=toVilla(x,z),y=app.floor(X,Z,prior)
        app.obstacles.set(Math.floor(x/12)*65536+Math.floor(z/12),objects)
        if(prior!=null){
          stats.rise=Math.max(stats.rise,Math.abs(y-prior))
          assert(!app.blocked(X,Z,prior),'Obstructed approach '+[u,w])
        }
        camera.position.x=X
        camera.position.z=Z
        prior=y
        stats.walked++
      }
    }
  }
  return objects
}

console.log('Measured paired wings',stats)
assert(stats.walked>2200&&stats.rise<.204)

// A recessed shutter and the white room above it have distinct wall
// lines. One return belongs to a separate pitched garage roof.
{
  const {id,stamp,sections:{base:[x,z,c,s]}}=bandPages['12_11'].plans.find(p=>p.id===4100440)
  const point=(u,w)=>[x+c*u+s*w,z+s*u-c*w]
  const local=(a,b)=>[(a-x)*c+(b-z)*s,(a-x)*s-(b-z)*c]
  area(x,z,196)
  const m=[...world.houses(x,z,40)].find(p=>p.id===id)
  const seen=recordedWalls({id,stamp,evidence:{stamp}})
  assert.deepEqual(seen.photo.frames,[25,23])
  assert.equal(seen.walls,3)
  assert.equal(seen.glass.length,1,'Screened jamb counted as measured')
  const yard=new District(world,x-26,z-26,52,0,1),q=frontagePlan(yard,m)
  assert(q.drive&&q.road.id===132604887&&sealDistance(world,q.drive.bx,q.drive.bz,2)<-.12)
  assert.equal(q.paths.filter(p=>p.drive&&!p.deck).length,1)
  const {kerbs}=roadLayers(yard,3)
  assert(kerbs.some(({x,z,rings})=>rings.some((path,j)=>
    kerbOutline(yard,x,z,path,!!j,[q.drive],[]).events.some(v=>v.w>q.drive.half))))
  const path=q.paths.find(p=>p.slabs)
  for(const close of [true,false]){
    const centres=[]
    const g={save(){},restore(){},transform(){},
      fillRect(l,a,width,depth){
        if(depth>.4&&depth<.53&&width>1.67)centres.push(a+depth*.5)
      }}
    accessFinish(g,path,close)
    assert.equal(centres.length,7)
    for(let i=0;i<centres.length;i++)assert(Math.abs(centres[i]-.355-.69*i)<.01)
  }
  const before=stats.walked
  for(const level of [0,1,2]){
    const b=new District(world,m.x-.02,m.z-.02,.04,level,1)
    const f=frontage(b,m)
    assert(!f.garage&&!f.wing&&f.units.length===1)
    const [u,w]=local(f.door.x,f.door.z)
    assert(Math.abs(u-6.30)<.06&&Math.abs(w-2.04)<.07)
    const {panels,data}=measure(b,local,43.3)
    const face=(kind,u,h,w)=>panels.filter(p=>p.kind===kind&&p.l<=u&&p.r>=u&&p.a<=h&&p.h>=h&&
      Math.abs(p.near-w)<.105&&Math.abs(p.far-w)<.105)
    const shutters=panels.filter(p=>p.kind==='paint'&&p.r-p.l>4.5&&p.h-p.a>2&&p.near<2.3&&p.far-p.near<.15)
    assert.equal(shutters.length,1)
    const shutter=shutters[0]
    assert(Math.abs(shutter.l-7.97)<.07&&Math.abs(shutter.r-12.76)<.07&&
      Math.abs(shutter.h-2.31)<.01&&Math.abs(shutter.near-2.17)<.082)
    for(const [u,h,w] of [[3.14,4.48,.66],[3.04,1.77,.66],[9.16,4.57,2.09]]){
      const panes=panels.filter(p=>p.kind==='housePane'&&p.l<u&&p.r>u&&p.a<h&&p.h>h&&Math.abs(p.near-w)<.24)
      assert.equal(panes.length,1,'Missing or duplicated glazing at '+[level,u,h,w])
    }
    assert(f.units[0].opening.estimated)
    for(const u of [2.45,3.57])assert(face('paint',u,4.41,.66).some(p=>
      Math.abs(p.r-p.l-.096)<.002),'Missing broad upright')
    const leaf=face('paint',6.29,1.16,2.25).filter(p=>p.col===0xdeddd6)
    assert.equal(leaf.length,1,'A single solid leaf behind the masonry')
    assert(leaf[0].near-w>.18&&leaf[0].near-w<.25)
    assert(!face('homeBrick',6.29,1.16,2.04).length)
    assert(!face('housePane',6.29,1.16,2.25).length)
    if(level<2){
      assert(face('homeBrick',6.29,2.92,2.04).length)
      for(const at of [1.12,1.79])assert(panels.some(p=>p.kind==='homeBrick'&&
        p.near<at&&p.far>at&&Math.abs(p.l-7.13)<.07&&p.a<1.51&&p.h>1.51),'Missing brick return')
      assert(panels.some(p=>p.col===0xecebdc&&Math.abs(p.l-6.96)<.08&&
        Math.abs((p.near+p.far)*.5-1.14)<.043&&p.a<2.34&&p.h>2.34),'Missing wall light')
      assert(face('homeBrick',1.37,3.29,.66).length)
      assert(face('siding',3.18,3.16,.66).length)
      assert(face('siding',9.73,3.53,2.09).length)
      assert(face('homeBrick',13.11,1.34,2.01).length)
      assert(!face('siding',9.16,4.57,2.09).length)
    }
    if(level)continue
    const routes=[]
    for(const d of [-.24,0,.24]){
      routes.push([[6.30+d,1.67],[6.19+d,-.14],[6.19+d,-6.22]])
      routes.push([[10.39+7*d,1.68],[10.41+7*d,-5.21],[10.39+7*d,-10.39]])
    }
    walk(yard,data,point,routes)
  }
  console.log('Garage under a separate hip',stats.walked-before,'samples, max rise',stats.rise)
  assert(stats.walked-before>2290&&stats.rise<.204)
}

// A projecting entry gable meets a recessed garage at a right angle.
// The upper side lights are partly screened in one of the two frames.
{
  const {id,stamp,sections:{base:[x,z,c,s]}}=bandPages['12_11'].plans.find(p=>p.id===4100409)
  const point=(u,w)=>[x+c*u+s*w,z+s*u-c*w]
  const local=(a,b)=>[(a-x)*c+(b-z)*s,(a-x)*s-(b-z)*c]
  area(x,z,196)
  const m=[...world.houses(x,z,40)].find(p=>p.id===id)
  const seen=recordedWalls({id,stamp,evidence:{stamp}})
  assert.deepEqual(seen.photo.frames,[24,23])
  assert.equal(seen.walls,2)
  assert.equal(seen.glass.length,1)
  const yard=new District(world,x-26,z-26,52,0,1),q=frontagePlan(yard,m)
  assert(q.drive&&q.road.id===225879049&&sealDistance(world,q.drive.bx,q.drive.bz,2)<-.12)
  assert.equal(q.paths.filter(p=>p.drive&&!p.deck).length,1)
  const {kerbs}=roadLayers(yard,3)
  assert(kerbs.some(({x,z,rings})=>rings.some((path,j)=>
    kerbOutline(yard,x,z,path,!!j,[q.drive],[]).events.some(v=>v.w>q.drive.half))))
  const before=stats.walked
  for(const level of [0,1,2]){
    const b=new District(world,m.x-.02,m.z-.02,.04,level,1)
    const f=frontage(b,m)
    assert(!f.garage&&!f.wing&&f.units.length===1&&f.units[0].opening.estimated)
    const [u,w]=local(f.door.x,f.door.z)
    assert(Math.abs(u-7.15)<.053&&Math.abs(w+.77)<.061)
    const {panels,data}=measure(b,local,43)
    assert(!panels.some(p=>['archIron','panTiles'].includes(p.kind)&&
      p.l<11.55&&p.r>9.77&&p.near<.08&&p.far> -1.1&&p.a>2.4&&p.h<3.7),
      'A small crown beside the gable is not a second roof')
    const face=(kind,u,h,w)=>panels.filter(p=>p.kind===kind&&p.l<=u&&p.r>=u&&p.a<=h&&p.h>=h&&
      Math.abs(p.near-w)<.081&&Math.abs(p.far-w)<.081)
    const shutters=panels.filter(p=>p.kind==='paint'&&p.r-p.l>4.5&&p.h-p.a>2&&
      p.near<2.38&&p.far-p.near<.15)
    assert.equal(shutters.length,1)
    const shutter=shutters[0]
    assert(Math.abs(shutter.l-.9)<.062&&Math.abs(shutter.r-5.72)<.062&&
      Math.abs(shutter.h-2.39)<.01&&Math.abs(shutter.near-2.03)<.082)
    for(const [u,h,w] of [[2.11,4.62,1.87],[5.38,4.42,1.87],[7.66,4.43,-.77],[7.82,1.69,-.77]]){
      const panes=panels.filter(p=>p.kind==='housePane'&&p.l<u&&p.r>u&&p.a<h&&p.h>h&&Math.abs(p.near-w)<.24)
      assert.equal(panes.length,1,'Missing or duplicated glazing at '+[level,u,h,w])
    }
    for(const u of [1.63,2.63])assert(face('paint',u,4.41,1.87).some(p=>
      Math.abs(p.r-p.l-.088)<.002),'Missing broad upright')
    assert.equal(face('paint',7.11,1.38,-.64).filter(p=>p.col===0xe3e3de).length,1)
    const [fixed]=face('housePane',7.82,1.69,-.64)
    assert(fixed&&fixed.a>.128&&fixed.a<.18&&fixed.h>2.31&&fixed.h<2.39)
    assert(!face('siding',7.82,1.69,-.77).length)
    if(level<2)assert(face('paint',7.47,2.43,-.81).some(p=>p.l<6.71&&p.r>8.18),
      'The leaf and sidelight must share a head')
    if(level<2){
      assert(face('homeBrick',2.52,3.27,1.87).length)
      assert(face('siding',7.63,3.34,-.77).length)
      assert(face('homeBrick',8.87,4.14,-.77).length)
      assert(!face('homeBrick',3.15,1.54,1.87).length)
    }
    if(level)continue
    const routes=[]
    for(const d of [-.24,0,.24]){
      routes.push([[7.15+d,-1.16],[7.15+d,-2.34],[4.99+d,-2.98],[4.93+d,-6.25]])
      routes.push([[3.31+7*d,1.54],[3.41+7*d,-5.11],[3.48+7*d,-9.62]])
    }
    walk(yard,data,point,routes)
  }
  console.log('Entrance beside a recessed garage',stats.walked-before,'samples, max rise',stats.rise)
  assert(stats.walked-before>2050&&stats.rise<.204)
}

// Three upper lights, all visible in two views. The pedestrian approach
// bends behind a clipped hedge before reaching the public pavement.
{
  const {id,stamp,sections:{base:[x,z,c,s]}}=bandPages['12_11'].plans.find(p=>p.id===4100188)
  const point=(u,w)=>[x+c*u+s*w,z+s*u-c*w]
  const local=(a,b)=>[(a-x)*c+(b-z)*s,(a-x)*s-(b-z)*c]
  area(x,z,196)
  const m=[...world.houses(x,z,40)].find(p=>p.id===id)
  const seen=recordedWalls({id,stamp,evidence:{stamp}})
  assert.deepEqual(seen.photo.frames,[37,35])
  assert.equal(seen.walls,3)
  assert.equal(seen.glass.length,3)
  const yard=new District(world,x-26,z-26,52,0,1),q=frontagePlan(yard,m)
  assert(q.drive&&q.road.id===132604887&&sealDistance(world,q.drive.bx,q.drive.bz,2)<-.12)
  assert.equal(q.paths.filter(p=>p.drive&&!p.deck).length,1)
  assert.equal(q.paths.filter(p=>p.deck).length,2)
  const {kerbs}=roadLayers(yard,3)
  assert(kerbs.some(({x,z,rings})=>rings.some((path,j)=>
    kerbOutline(yard,x,z,path,!!j,[q.drive],[]).events.some(v=>v.w>q.drive.half))))
  const edge=boundaryRuns(yard).filter(p=>{
    const [u,w]=local(p.ax,p.az),[v,d]=local(p.bx,p.bz)
    return Math.max(Math.abs(u),Math.abs(v))<.24&&Math.min(w,d)<6.27&&Math.max(w,d)>-1.3
  })
  assert.deepEqual(edge.map(p=>p.kind).sort(),['brick','timber'])
  const before=stats.walked
  for(const level of [0,1,2]){
    const b=new District(world,m.x-.02,m.z-.02,.04,level,1)
    const f=frontage(b,m)
    assert(!f.garage&&!f.wing&&f.units.length===1&&f.units[0].opening.estimated)
    const [u,w]=local(f.door.x,f.door.z)
    assert(Math.abs(u-6.51)<.06&&Math.abs(w-3.60)<.06)
    const {panels,data}=measure(b,local,41.3)
    const face=(kind,u,h,w)=>panels.filter(p=>p.kind===kind&&p.l<=u&&p.r>=u&&p.a<=h&&p.h>=h&&
      Math.abs(p.near-w)<.167&&Math.abs(p.far-w)<.167)
    const shutters=panels.filter(p=>p.kind==='paint'&&p.r-p.l>4.5&&p.h-p.a>2&&
      p.near<4.25&&p.far-p.near<.15)
    assert.equal(shutters.length,1)
    const shutter=shutters[0]
    assert(Math.abs(shutter.l-8.12)<.067&&Math.abs(shutter.r-12.92)<.067&&
      Math.abs(shutter.h-2.535)<.01&&Math.abs(shutter.near-3.96)<.09)
    for(const [at,d] of [[3.03,2.08],[11.54,3.60]]){
      assert(face('paint',at,4.46,d).some(p=>Math.abs(p.r-p.l-.112)<.002))
      for(const dx of [-.25,.27])assert.equal(face('housePane',at+dx,4.46,d).length,1)
    }
    const panes=panels.filter(p=>p.kind==='housePane'&&p.a<4.46&&p.h>4.46&&
      p.near<5.36&&p.far>3.25&&Math.abs(p.l-1.2)<.16)
    assert.equal(panes.length,1)
    assert(panels.some(p=>p.kind==='paint'&&Math.abs(p.l-1.2)<.16&&
      Math.abs(p.far-p.near-.112)<.003&&Math.abs((p.far+p.near)*.5-4.57)<.065&&p.a<4.46&&p.h>4.46))
    // The pole hides the far jamb of this light. Draw the estimated
    // extent but leave it out of the three measured atlas records.
    assert.equal(face('housePane',9.41,4.44,3.6).length,1)
    if(level<2){
      for(const u of [5.386,7.438])assert(face('homeBrick',u,3.19,1.734).length)
      const lintel=panels.filter(p=>p.kind==='paint'&&p.a>=2.53&&p.h>2.7&&p.h<2.76&&
        Math.abs(p.near-3.6)<.08&&p.l>8.01&&p.r<13.12&&p.r-p.l>.099&&p.r-p.l<.14)
      assert.equal(lintel.length,38)
      for(const u of [8.12,12.92])
        assert(panels.some(p=>p.kind==='homeBrick'&&
          Math.abs(p.l-u)<.06&&p.a<1.28&&p.h>1.28&&p.near<3.7&&p.far>3.91))
      assert(face('siding',3.28,3.07,2.08).length)
      assert(face('siding',6.35,5.64,1.776).length)
      assert(face('homeBrick',12.77,3.18,3.6).length)
      const block=new District(world,14760,13320,120,level,1)
      treesIn(block)
      const hedge=block.crowns.filter(t=>{
        const [v,d]=local(t.x+block.ox,t.z+block.oz)
        return t.form==='hedge'&&v>0&&v<7.51&&d> -2.61&&d<0
      })
      assert.equal(hedge.length,18)
    }
    if(level)continue
    const routes=[]
    for(const d of [-.24,0,.24]){
      routes.push([[6.53+d,3.24],[6.54+d,1.21],[8.31+d,-.31],[8.43+d,-4.07]])
      routes.push([[10.5+7*d,3.27],[10.49+7*d,-3.11],[10.54+7*d,-7.68]])
    }
    const objects=walk(yard,data,point,routes)
    for(const u of [5.386,7.438])assert(objects.some(p=>Math.abs(local(p.x,p.z)[0]-u)<.024))
  }
  console.log('Path beneath a projecting gable',stats.walked-before,'samples, max rise',stats.rise)
  assert(stats.walked-before>2230&&stats.rise<.204)
}

// On a corner the gate and garage open onto the shorter side road.
{
  const {id,stamp,sections:{base:[x,z,c,s]}}=bandPages['12_11'].plans.find(p=>p.id===4100585)
  const point=(u,w)=>[x+c*u+s*w,z+s*u-c*w]
  const local=(a,b)=>[(a-x)*c+(b-z)*s,(a-x)*s-(b-z)*c]
  area(x,z,196)
  const m=[...world.houses(x,z,40)].find(p=>p.id===id)
  const seen=recordedWalls({id,stamp,evidence:{stamp}})
  assert.deepEqual(seen.photo.frames,[22,17])
  assert.equal(seen.walls,3)
  assert.equal(seen.glass.length,3)
  const yard=new District(world,x-26,z-26,52,0,1),q=frontagePlan(yard,m)
  assert(q.drive&&q.road.id===225879049&&sealDistance(world,q.drive.bx,q.drive.bz,2)<-.12)
  assert(q.yard.shed)
  const terrace=q.paths.filter(p=>p.enclosed)
  assert.equal(terrace.length,4)
  assert.deepEqual(terrace.find(p=>p.slabs).slabs,[5,2.542,.704,-.201])
  assert(terrace.every(p=>!p.drive))
  const screens=boundaryRuns(yard)
  assert.equal(screens.filter(p=>p.kind==='shed').length,4)
  // Neither the dark paving nor its end clearances cut a second gate.
  assert(screens.some(p=>p.kind==='timber'&&local(p.ax,p.az)[1]< -9.6&&
    local(p.bx,p.bz)[1]< -9.6&&p.length>14.8))
  assert(screens.some(p=>p.kind==='timber'&&Math.abs(local(p.ax,p.az)[0]-14.4)<.1&&
    local(p.bx,p.bz)[1]< -10&&Math.hypot(p.bx-p.ax,p.bz-p.az)>14.8))
  const {kerbs}=roadLayers(yard,3)
  assert(kerbs.some(({x,z,rings})=>rings.some((path,j)=>
    kerbOutline(yard,x,z,path,!!j,[q.drive],[]).events.some(v=>v.w>q.drive.half))))
  const before=stats.walked
  for(const level of [0,1,2]){
    const b=new District(world,m.x-.02,m.z-.02,.04,level,1)
    const f=frontage(b,m)
    assert(!f.garage&&!f.wing&&f.units.length===1&&f.units[0].opening.estimated)
    const [u,w]=local(f.door.x,f.door.z)
    assert(Math.abs(u-7.152)<.06&&Math.abs(w-13.962)<.06)
    const {panels,data}=measure(b,local,43.2)
    const {steps}=f.units[0]
    assert(steps&&steps.y>.12&&!steps.count)
    for(const at of [steps.l,steps.x,steps.r])for(const z of [0,steps.depth*.5,steps.depth]){
      const {cx,cz,nx,nz}=steps.e
      const ground=groundAt(b,cx+at*nz+z*nx,cz-at*nx+z*nz)-43.2+.132
      assert(steps.y-ground>.029&&steps.y-ground<.176,'Landing meets the paved terrain')
    }
    const face=(kind,u,h,w)=>panels.filter(p=>p.kind===kind&&p.l<=u&&p.r>=u&&p.a<=h&&p.h>=h&&
      Math.abs(p.near-w)<.167&&Math.abs(p.far-w)<.167)
    const side=(kind,w,h,u)=>panels.filter(p=>p.kind===kind&&p.near<=w&&p.far>=w&&p.a<=h&&p.h>=h&&
      Math.abs(p.l-u)<.167&&Math.abs(p.r-u)<.167)
    const shutters=panels.filter(p=>p.kind==='paint'&&p.r-p.l>4.47&&p.h-p.a>2&&
      p.near>12.96&&p.far-p.near<.15)
    assert.equal(shutters.length,1)
    const shutter=shutters[0]
    assert(Math.abs(shutter.l-.8)<.067&&Math.abs(shutter.r-5.33)<.067&&
      Math.abs(shutter.a-.23)<.01&&Math.abs(shutter.h-2.39)<.01&&Math.abs(shutter.near-13.107)<.10)
    for(const [at,size] of [[2.29,level===2?.068:.034],[7.1,.122]]){
      assert(face('paint',at,4.46,1.61).some(p=>Math.abs(p.r-p.l-size)<.002))
      for(const dx of [-.25,.27])assert.equal(face('housePane',at+dx,4.46,1.61).length,1)
    }
    assert(side('paint',3.495,4.46,.46).some(p=>Math.abs(p.far-p.near-.118)<.003))
    for(const d of [3.24,3.87])assert.equal(side('housePane',d,4.46,.46).length,1)
    // Estimated upper lights show in the earlier oblique views.
    // Neither adds a measured face or opening to the survey map.
    assert.equal(side('housePane',6.78,4.45,.46).length,1)
    assert.equal(face('housePane',10.95,4.34,3.84).length,1)
    const cover=panels.filter(p=>p.kind==='balustrade'&&p.near< -2.92)
    assert.equal(cover.length,1)
    assert(Math.abs(cover[0].l-4.06)<.01&&Math.abs(cover[0].r-12.33)<.01)
    // The perpendicular return was not resolved in the photographs.
    // Keep the inferred joinery separate from all measured windows.
    for(const [at,d] of [[3.197,13.265],[8.538,14]])assert.equal(face('housePane',at,4.44,d).length,1)
    assert.equal(face('housePane',7.84,1.21,13.81).length,1)
    for(const d of [10.88,8.51,5.64,3.46])assert.equal(side('housePane',d,1.90,.46).length,1)
    if(level<2){
      assert(face('homeBrick',3.3,1.95,-2.64).length)
      assert(face('siding',4.82,3.41,13.265).length)
      assert(face('siding',8.68,3.78,14).length)
      assert(side('homeBrick',5,1.98,.46).length)
      assert(side('siding',5,3,.46).length)
      assert(face('siding',4.95,4.45,1.61).length)
      const heads=panels.filter(p=>p.kind==='metal'&&Math.abs(p.h-2.4525)<.004&&
        p.h-p.a<.001&&p.r-p.l>.16&&p.r-p.l<.19&&p.near>1.69)
      assert.equal(heads.length,4)
      const bowl=panels.filter(p=>p.col===0x504f50)
      assert.equal(bowl.length,level===1?12:60)
      assert(bowl.every(p=>p.near> -1.17&&p.far< -.38&&p.a>3.26&&p.h<4.05))
    }
    if(level)continue
    const routes=[]
    for(const d of [-.24,0,.24]){
      routes.push([[7.18+d,14.34],[7.2+d,15.89],[6.73+d,19.5],[7.89+d,22.07]])
      routes.push([[3+6*d,13.64],[3+6*d,16.3],[6.22+6*d,19.59],[8.7+6*d,24.68]])
    }
    routes.push([[1.39,-6.808],[10.95,-6.808],[10.95,-7.791]])
    const roof=[]
    const faceOf=yard.face.bind(yard)
    yard.face=(kind,colour,...vertices)=>{
      if(kind==='archIron'&&colour===q.yard.shed[2])roof.push(...vertices.slice(0,3))
      return faceOf(kind,colour,...vertices)
    }
    const objects=walk(yard,data,point,routes)
    assert.equal(roof.length,6)
    for(const [x,y,z] of roof){
      const [u,w]=local(x,z)
      assert(Math.abs(y-43.2-(2.66927-.05634*u+.0192*w))<.001)
    }
    assert(objects.some(p=>Math.abs(local(p.x,p.z)[0]-12.487)<.003&&
      Math.abs(p.w-.9745)<.004&&Math.abs(p.d-1.1195)<.004))
    for(const [u,w] of [[12.493,-7.56],[13.3,-6.72],[6.26,-10.08]]){
      const [x,z]=point(u,w),[X,Z]=toVilla(x,z)
      app.obstacles.set(Math.floor(x/12)*65536+Math.floor(z/12),objects)
      assert(app.blocked(X,Z,app.floor(X,Z)),'Open garden wall or shed')
    }
  }
  console.log('Corner house to perpendicular street',stats.walked-before,'samples, max rise',stats.rise)
  assert(stats.walked-before>2230&&stats.rise<.204)
}

// The visible upper wall stands over a dark single-storey roof. The
// street entrance is on a perpendicular elevation, hidden in both views.
{
  const {id,stamp,sections:{base:[x,z,c,s]}}=bandPages['12_11'].plans.find(p=>p.id===4100583)
  const point=(u,w)=>[x+c*u+s*w,z+s*u-c*w]
  const local=(a,b)=>[(a-x)*c+(b-z)*s,(a-x)*s-(b-z)*c]
  area(x,z,169)
  const m=[...world.houses(x,z,40)].find(p=>p.id===id)
  const seen=recordedWalls({id,stamp,evidence:{stamp}})
  assert.deepEqual(seen.photo.frames,[19,20])
  assert.equal(seen.walls,1)
  assert.equal(seen.glass.length,2)
  const [sx,sz,ex,ez]=seen.lines[0]
  assert(Math.abs(local(sx,sz)[0]-8.28)<.002&&Math.abs(local(ex,ez)[0]-8.28)<.002)
  const yard=new District(world,x-26,z-26,52,0,1),q=frontagePlan(yard,m)
  const drive=q.drive
  assert(drive&&q.road.id===225879049&&sealDistance(world,drive.bx,drive.bz,2)<-.12)
  assert.equal(q.paths.filter(p=>p.drive&&!p.deck).length,1)
  assert.equal(q.paths.filter(p=>p.drive&&p.deck).length,2)
  assert.equal(q.yard.walls.length,1)
  assert(boundaryRuns(yard).some(p=>p.kind==='sleeper'&&p.height<.34&&p.length>6.5&&
    Math.abs(local(p.bx,p.bz)[1]+6.38)<.02))
  const {kerbs}=roadLayers(yard,3)
  assert(kerbs.some(({x,z,rings})=>rings.some((path,j)=>
    kerbOutline(yard,x,z,path,!!j,[drive],[]).events.some(v=>v.w>3.57&&v.w<3.76))))
  for(const close of [true,false]){
    const strokes=[]
    let line=[]
    const g={save(){},restore(){},transform(){},setLineDash(){},closePath(){},
      beginPath(){line=[]},moveTo(...p){line.push(p)},lineTo(...p){line.push(p)},
      bezierCurveTo(){},fill(){strokes.push(line)},stroke(){strokes.push(line)}}
    accessFinish(g,drive,close)
    for(const sign of [-1,1]){
      assert(strokes[0].some(([u,d])=>u===sign*2.314&&d===0))
      assert(strokes[0].some(([u,d])=>u===sign*3.565&&Math.abs(d-5.535)<.16))
    }
    if(close)assert(strokes.at(-1).some(([u,d])=>Math.abs(u)>2.78&&d>2&&d<3.1))
  }
  const before=stats.walked
  for(const level of [0,1,2]){
    const b=new District(world,m.x-.02,m.z-.02,.04,level,1)
    const f=frontage(b,m)
    assert(!f.garage&&!f.wing&&f.units.length===1&&f.units[0].opening.estimated)
    const [u,w]=local(f.door.x,f.door.z)
    assert(Math.abs(u-4.09)<.06&&Math.abs(w)<.055)
    const drains=[]
    const pipe=b.pipe.bind(b)
    b.pipe=(p,q,r,...etc)=>{
      if(r===.049)drains.push([p,q].map(v=>{
        const h=b.worldPoint(...v)
        return [...local(h.x,h.z),h.y-43.2]
      }))
      return pipe(p,q,r,...etc)
    }
    const {panels,data}=measure(b,local,43.2)
    if(level<2){
      assert.equal(drains.length,7)
      // Each elbow reaches the underside of its own horizontal drip,
      // clear of the roof above. Test both levels of the stepped hip.
      const {roofs}=bandPages['12_11'].plans.find(p=>p.id===id).sections
      for(const [i,k] of [0,2,1,3,3,4,5].entries()){
        const [[a,,low],[u,w,h]]=drains[i],[[l,r],planes]=roofs[k]
        assert(Math.abs(a-u)>.4&&Math.min(Math.abs(u-l),Math.abs(u-r))<.01)
        const high=Math.min(...planes.map(([v,c,s])=>v+c*u+s*w))
        assert(h>low&&Math.abs(h-high+.096)<.013)
      }
    }else assert.equal(drains.length,0)
    const shutter=panels.filter(p=>p.kind==='paint'&&p.r-p.l>4.63&&p.h-p.a>2&&
      Math.abs(p.near-1.343)<.11&&p.far-p.near<.15)
    assert.equal(shutter.length,1)
    const side=panels.filter(p=>p.l>8.02&&p.r<8.58&&p.h>3.59&&p.a<4.5)
    const lights=side.filter(p=>p.kind==='housePane')
    assert.equal(lights.length,2)
    for(const [i,[a,b,c,d]] of seen.glass.entries()){
      const l=local(a,b)[1],r=local(c,d)[1]
      assert(lights.some(p=>Math.abs(p.near-l)<.046&&Math.abs(p.far-r)<.046))
      for(const post of i?[10.303,10.905]:[3.702,4.295]){
        const width=level===2?.068:.034
        assert(side.some(p=>p.kind==='paint'&&Math.abs((p.near+p.far)*.5-post)<.002&&
          p.h-p.a>.89&&Math.abs(p.far-p.near-width)<.002))
      }
    }
    if(level<2)for(const w of [6.48,15.10]){
      assert(side.some(p=>p.kind==='siding'&&p.near<w&&p.far>w&&p.col===0xdfd6d3))
    }
    if(level)continue
    const routes=[]
    for(const d of [-.24,0,.24]){
      routes.push([[4.09+d,-.31],[4.53+d,-2.46],[6.4+d,-6.18],[6.44+d,-9.51]])
      routes.push([[7.66+d*7,.84],[7.66+d*7,-2],[7.81+d*7,-6.19],[7.87+d*12,-12.38]])
    }
    routes.push([[1.34,-1.26],[9.99,-1.26],[11.277,-1.75],[11.64,8.72]])
    routes.push([[11.806,8.65],[11.821,19.87],[8.51,19.87],[6.43,19.64]])
    routes.push([[.62,16.73],[2.92,16.78],[2.92,19.29],[6.46,19.36]])
    const objects=walk(yard,data,point,routes)
    for(const [a,d] of [[7.862,20.907],[11.239,20.907],[-.18,18.58],[-.18,15.64],[1.963,18.58]])
      assert(objects.some(p=>Math.hypot(...local(p.x,p.z).map((v,i)=>v-[a,d][i]))<.021))
  }
  console.log('Shared upper wall and splayed driveway',stats.walked-before,'samples, max rise',stats.rise)
  assert(stats.walked-before>4900&&stats.rise<.204)
}
