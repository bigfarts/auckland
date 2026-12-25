// Verify the registered roof window, door and stair against the emitted
// buffers and actual walking surface, independently of the source archive.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {height} from './terrace-rays.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {boundaries,frontageFixtures} from '../src/auckland/streetscape-fronts.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {stepPlan,stoopHeight,porchHeight} from '../src/auckland/architecture-steps.js'
import {bandPages} from '../src/auckland/architecture-veranda-data.js'
import {recordedWalls} from '../src/survey/evidence.js'

const {world,area}=district()
const count={elevations:0,probes:0,hits:0,rise:0}
for(const {plans} of Object.values(bandPages))for(const plan of plans){
  if(!plan.trace.some(([,rows])=>rows.some(o=>o.veranda)))continue
  const {id,stamp,sections:{base:[ox,oz,c,s]}}=plan
  area(ox,oz,194)
  const m=[...world.houses(ox,oz,48)].find(q=>q.id===id)
  assert(m)
  const observed=recordedWalls({id,stamp,evidence:{stamp}})
  assert(observed)
  assert.equal(observed.walls,2)
  assert.equal(observed.lines.length,2)
  assert.equal(observed.glass.length,2)
  assert.deepEqual(observed.photo.frames,[131,128])
  assert(!recordedWalls({id,stamp:stamp+1,evidence:{stamp}}))
  const local=(x,z)=>[(x-ox)*c+(z-oz)*s,(x-ox)*s-(z-oz)*c]
  const [[left,right],[u,w]]=observed.glass.map(([x,z])=>local(x,z))
  assert(Math.abs(left-1.09)<.053&&Math.abs(right+.18)<.057)
  assert(Math.abs(u-2.38)<.002&&Math.abs(w-7.59)<.002)
  count.elevations+=2
  for(const level of [0,1,2]){
    const b=new District(world,m.x-.012,m.z-.012,.024,level,1)
    const f=frontage(b,m),steps=stepPlan(world,m,f),lot=frontagePlan(b,m)
    assert(lot.foot.maskOnly&&!lot.drive&&lot.yard.walls.length===0)
    assert(steps.veranda&&steps.count===3&&steps.rise>0&&steps.rise<.188)
    assert(Math.abs(f.door.t-steps.x-2.36)<.022)
    const {e,x,depth,base,y,r}=steps
    const pos=(at,d)=>[e.cx+e.nz*at+e.nx*d,e.cz-e.nx*at+e.nz*d]
    const [a,h]=pos(x,0)
    assert(Math.hypot(lot.foot.ax-a,lot.foot.az-h)<.002)
    homes(b)
    if(level===0){
      const yard=new District(world,ox-22,oz-28,56,level,1)
      const [u,w]=lot.yard.box
      const [i,j]=local(u,w)
      assert(Math.hypot(i-5.98,j+1.945)<.022)
      assert(frontageFixtures(yard,2).some(q=>q.kind==='letterbox'&&Math.hypot(q.x-u,q.z-w)<.02))
      boundaries(yard,survey(yard,21))
      const post=yard.obstacles.find(([x,z])=>Math.hypot(x-u,z-w)<.03)
      assert(post,'No support for the measured box')
      b.obstacles.push(post)
      const skin=yard.finish().parts.find(q=>q.id==='paint')
      let n=0
      for(let k=0;k<skin.p.length;k+=3)
        if(Math.hypot(skin.p[k]+yard.ox-u,skin.p[k+2]+yard.oz-w)<.291&&
          Math.abs(skin.p[k+1]-base-1.928)<.033)n++
      assert(n>=4,'Lost the box cap at the surveyed height')
    }
    const data=b.finish()
    const glass=data.parts.find(q=>q.id==='housePane')
    const paint=data.parts.find(q=>q.id==='paint')
    function vertices(q){
      const out=[]
      for(let k=0;k<q.p.length;k+=3)out.push([
        ...local(b.ox+q.p[k],b.oz+q.p[k+2]),q.p[k+1]-base])
      return out
    }
    const panes=vertices(glass)
    function opening(a,b,c,d,l,t,eps=.13){
      for(const [u,w] of [[a,b],[c,d]])for(const v of [l,t])
        assert(panes.some(([x,z,y])=>Math.hypot(x-u,z-w)<eps&&Math.abs(v-y)<.056),
          'Missing pane at '+[id,level,u,w,v])
    }
    opening(1.09,-.18,3.52,-.18,1.99,3.83)
    opening(2.38,7.59,2.38,6.45,6.13,6.83)
    opening(7.01,1.86,8.01,1.86,1.23,3.85,.169)
    const timber=vertices(paint)
    assert(timber.some(([u,w,v])=>Math.abs(u-2.25)<.09&&Math.abs(w+.94)<.095&&v>6.6))
    assert(timber.some(([u,w,v])=>Math.abs(u-9.47)<.05&&Math.abs(w-7.08)<.09&&v>8.04))
    if(level<2){
      const rods=vertices(data.parts.find(q=>q.id==='metal'))
      assert(rods.some(([u,w,v])=>Math.abs(u-2.65)<.045&&Math.abs(w-7.02)<.07&&v>9.36))
      for(const z of [6.286,7.754])assert(rods.some(([u,w,v])=>
        Math.abs(u-2.65)<.04&&Math.abs(w-z)<.048&&Math.abs(v-7.05)<.12))
      const beads=timber.filter(([u,w,v])=>u>1.12&&u<3.51&&Math.abs(w+.162)<.085&&Math.abs(v-3.62)<.024)
      assert(beads.length>7,'Lost the extra row of divided lights')
    }
    const rail=(x,z)=>b.obstacles.some(([a,h,l,r,yaw])=>{
      const c=Math.cos(yaw),s=Math.sin(yaw)
      return Math.abs((x-a)*c-(z-h)*s)<l+.191&&Math.abs((x-a)*s+(z-h)*c)<r+.191
    })
    assert(rail(...pos(f.door.t,depth-.07)))
    assert(rail(...pos(r-.13,-3)))
    // Limit the downward ray to the tread and deck. Exclude canopy,
    // upper trim and rails that would shadow the walking surface.
    const index=[]
    for(let j=0;j<paint.i.length;j+=3){
      const face=paint.i.slice(j,j+3)
      if(face.every(k=>paint.p[k*3+1]<base+y+.022))index.push(...face)
    }
    const floor=[{i:index,p:paint.p}]
    function path(a,h,c,d){
      const stepsAlong=Math.ceil(Math.hypot(c-a,d-h)/.035)
      let last
      for(let k=0;k<=stepsAlong;k++){
        const t=k/stepsAlong,[X,Z]=pos(a+(c-a)*t,h+(d-h)*t)
        assert(!world.blocked(X,Z,.191)&&!rail(X,Z),'Obstructed '+[X,Z])
        const stair=stoopHeight(world,m,X,Z)
        assert.equal(porchHeight(world,X,Z),stair)
        const walk=stair??world.terrain(X,Z)
        count.rise=Math.max(count.rise,Math.abs((last??walk)-walk))
        last=walk
        // The nosing projects 23 mm beyond its riser. A single vertical
        // ray within that overlap can hit either neighbouring tread.
        const run=h+(d-h)*t-depth
        const nose=run>=-.027&&Math.abs(run-Math.round(run/steps.run)*steps.run)<.028
        if(stair!=null&&level<2&&k%5===0&&!nose){
          const drawn=height(floor,X-b.ox,Z-b.oz)
          assert(Math.abs(drawn-walk)<.015,'Tread mismatch '+[X,Z,drawn,walk])
          count.hits++
        }
        count.probes++
      }
    }
    for(const t of [-.303,0,.303]){
      path(x+t,depth+5,x+t,.82)
      path(x+t,.82,f.door.t,.82)
      path(f.door.t,.82,f.door.t,.294)
      path(f.door.t,.82,r-1.21+t,.82)
      path(r-1.21+t,.82,r-1.21+t,-steps.veranda.return+.384)
    }
  }
}
assert(count.rise<=.19&&count.probes>3600&&count.hits>200)
console.log('Measured veranda',count)

// The low street gable has a partial rail. Inspect triangles emitted on
// each side of the first post, including the medium and far walking pass.
const gable=bandPages['14_3'].plans.find(q=>q.id===4075739)
const {id,stamp,sections:{base:[ox,oz,c,s]}}=gable
area(ox,oz,190)
const house=[...world.houses(ox,oz,48)].find(q=>q.id===id)
const wall=recordedWalls({id,stamp,evidence:{stamp}})
assert.equal(wall.walls,1)
assert.equal(wall.glass.length,2)
assert.deepEqual(wall.photo.frames,[125,123])
const local=(x,z)=>[(x-ox)*c+(z-oz)*s,(x-ox)*s-(z-oz)*c]
const site=(u,w)=>[ox+u*c+w*s,oz+u*s-w*c]
for(const [i,[x,z,a,b]] of wall.glass.entries()){
  const [l,d]=local(x,z),[r,h]=local(a,b)
  assert(Math.abs(l-[5.30,9.13][i])<.053&&Math.abs(r-[7.46,11.19][i])<.053)
  assert(Math.max(Math.abs(d-1.19),Math.abs(h-1.19))<.053)
}
const rails={passes:0,probes:0,rise:0}
for(const level of [0,1,2]){
  const b=new District(world,house.x-.02,house.z-.02,.04,level,1)
  const {door}=frontage(b,house)
  const [u,d]=local(door.x,door.z)
  assert(Math.abs(u-13.05)<.06&&Math.abs(d-4.15)<.06)
  homes(b)
  const q=b.finish().parts.find(q=>q.id==='paint')
  const at=k=>[...local(b.ox+q.p[k*3],b.oz+q.p[k*3+2]),q.p[k*3+1]-16.7]
  let short=0,garage=0
  for(let i=0;i<q.i.length;i+=3){
    const T=[at(q.i[i]),at(q.i[i+1]),at(q.i[i+2])]
    const left=Math.min(...T.map(t=>t[0])),right=Math.max(...T.map(t=>t[0]))
    if(T.every(([x,z,y])=>x>5.1&&x<7.6&&Math.abs(z-1.19)<.18&&Math.abs(y-2.07)<.044)&&right-left>.6){
      assert(Math.abs(left-5.3)<.073&&Math.abs(right-6.23)<.047)
      short++
    }
    if(T.every(([x,z,y])=>Math.abs(z-4.33)<.065&&y>.31&&y<2.54)&&
       Math.abs(left-14.31)<.052&&Math.abs(right-16.78)<.052)garage++
  }
  assert(short>=2&&garage>=2,'Front rail or lean-to shutter missing at '+level)
  rails.passes++
}
for(const [target,spread] of [[13.07,.32],[15.58,.76]]){
  for(const offset of [-spread,0,spread]){
    let last
    for(let i=0;i<=250;i++){
      const [x,z]=site(target+offset,-2.42+i*.025)
      const y=stoopHeight(world,house,x,z)??world.terrain(x,z)
      assert(!world.blocked(x,z,.189))
      rails.rise=Math.max(rails.rise,Math.abs((last??y)-y))
      last=y
      rails.probes++
    }
  }
}
assert(rails.rise<.188)
console.log('Recessed wing and partial rail',rails)
