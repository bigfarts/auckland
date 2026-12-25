// Validate the published groups with a fresh set of cross sections.
// --profiles writes terrain patches for comparison with raw ground returns.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {readFootways} from './district-footways.mjs'
import {gradeFootways} from '../src/auckland/terrain-footways.js'
import {datum,edge,onSlope} from '../src/auckland/contours.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {trackNear} from '../src/auckland/streetscape-track-grade.js'
import {nearCut} from '../src/auckland/streetscape-retaining.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {observedLanes} from '../scripts/auckland/walk-observations.mjs'
import records from '../scripts/auckland/walk-grade-data.js'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {homes} from '../src/auckland/homes.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {streetParking} from '../src/auckland/parking.js'
import {treesIn} from '../src/auckland/forest.js'
import {toVilla} from '../src/auckland/archive.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'

const {get,world,area}=district(),profiles=process.argv.includes('--profiles')
const grades=new Int16Array(edge*edge)
const totals={pages:0,runs:0,points:0,metres:0,sections:0,prior:0,current:0,peak:0,rise:0}
const routes=[]
const check=new Set([-1051170579,8378061,-1342607249,7637073,736943415,
  1110704640,-51760153,-40724374,-61378417,-116923463,675981570,61377007,-1106253121])
for(const [key,data] of Object.entries(records)){
  const s=get(key),seen=new Set()
  world.tiles.clear()
  world.tiles.set(key,s)
  totals.pages++
  const rows=observedLanes(world,s)
  assert.equal(rows.length,data.length,'Path geometry changed on '+key)
  grades.fill(0)
  gradeFootways(grades,s.i,s.j,readFootways(key))
  for(const {lane,first,end,points} of rows){
    totals.runs++
    const {ax,az,tx,tz,step,half,id}=lane
    const length=(end-first)*step,radius=Math.min(half*.84,.713)
    const x=ax+tx*step*first,z=az+tz*step*first
    if(check.has(id)&&length>8)routes.push({x,z,length,tx,tz,id})
    totals.metres+=length
    const count=Math.ceil(length/.093)
    const sample=(u,v=0)=>onSlope(s.mesh,x-s.x+tx*u+tz*v,z-s.z+tz*u-tx*v)
    function section(){
      let sum=0,max=0,rise=0
      for(let n=0;n<count;n++){
        const u=(n+.5)*length/count
        const slope=Math.abs(sample(u,-radius)-sample(u,radius))/(2*radius)
        sum+=slope
        max=Math.max(max,slope)
        rise=Math.max(rise,Math.abs(sample(u+.125)-sample(u-.125)))
      }
      return {sum,max,rise}
    }
    const X=Math.floor(Math.min(x,x+tx*length))-2,Z=Math.floor(Math.min(z,z+tz*length))-2
    const w=Math.ceil(Math.max(x,x+tx*length))-X+3,h=Math.ceil(Math.max(z,z+tz*length))-Z+3
    function grid(){
      const values=[]
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        values.push(s.mesh[(Z+j-s.z)*edge+X+i-s.x]+datum*64)
      }
      return values
    }
    const after=profiles&&grid()
    const current=section()
    for(let i=0;i<points.length;i+=3){
      const k=points[i],prior=points[i+1],delta=points[i+2]
      const u=k%edge,v=Math.floor(k/edge)
      assert(u>4&&u<1196&&v>4&&v<1196)
      assert(!seen.has(k)&&delta&&Math.abs(delta)<=8)
      seen.add(k)
      assert.equal(grades[k],delta,'Missing grade '+[key,k])
      assert.equal(s.mesh[k]+datum*64,prior+delta)
      const a=u+s.x,b=v+s.z
      assert(sealDistance(world,a,b,3)>=.3)
      assert(!trackNear(world,a,b,4.2)&&!world.blocked(a,b,1.3))
      assert(!nearCut(world,a,b,1.18)&&!trunkInPath(a,b,a,b,.43,world))
      totals.points++
    }
    for(let i=0;i<points.length;i+=3)s.mesh[points[i]]-=points[i+2]
    const prior=section()
    if(profiles)console.log(JSON.stringify([id,[x,z,tx,tz,length,half],[X,Z,w,h],grid(),after]))
    for(let i=0;i<points.length;i+=3)s.mesh[points[i]]+=points[i+2]
    assert(current.sum<prior.sum*.8&&current.max<prior.max,'Crossfall '+[id,x,z])
    totals.peak=Math.max(totals.peak,current.max)
    totals.sections+=count
    totals.prior+=prior.sum
    totals.current+=current.sum
    totals.rise=Math.max(totals.rise,current.rise)
  }
}
totals.prior/=totals.sections
totals.current/=totals.sections
assert(totals.runs>930&&totals.points>22000&&totals.metres>5900)
assert(totals.current<totals.prior*.68&&totals.peak<.20&&totals.rise<.1)

if(!profiles){
  // Build real walking obstacles in representative long runs, including
  // both directions where the path crosses a render tile boundary.
  const eye={x:0,z:0}
  let steps=0,worst=0
  for(const {x,z,length,tx,tz,id} of routes){
    area(x,z,190)
    const app=Object.assign(Object.create(Stream.prototype),{
      world,groups:new Map(),marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
      gardenSteps:new GardenSteps(),view:{camera:{position:eye}},ready:[],stats:{compile:0}
    })
    const course=[]
    for(let i=0,n=Math.ceil(length/.127);i<=n;i++){
      const a=x+tx*length*i/n,b=z+tz*length*i/n
      course.push(toVilla(a,b))
      const c=Math.floor(a/60),d=Math.floor(b/60),name=c+'_'+d
      if(app.groups.has(name))continue
      const block=new District(world,c*60,d*60,60,0,1)
      for(const build of [homes,streetscape,streetParking])build(block)
      treesIn(block,true)
      app.groups.set(name,{solids:block.obstacles,gardenSteps:block.gardenSteps})
    }
    app.reindex=true
    app.apply(1)
    for(const pass of [course,course.slice().reverse()]){
      let last
      for(const [u,v] of pass){
        const floor=app.floor(u,v,last)
        if(last!=null){
          assert(!app.blocked(u,v,last),'Blocked '+[id,x,z])
          worst=Math.max(worst,Math.abs(last-floor))
          steps++
        }
        eye.x=u;eye.z=v;last=floor
      }
    }
  }
  assert(routes.length>=14&&steps>3000&&worst<.215)
  console.log('Pedestrian relief',{...totals,routes:routes.length,steps,worst})
}
