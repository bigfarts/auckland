// node test/architecture-gable-finishes.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {pathBounds} from '../src/auckland/world.js'
import {edges} from '../src/auckland/roofs.js'
import {gableFinish} from '../src/auckland/architecture-residence.js'
import {gableLaps,gablePanel} from '../src/auckland/architecture-gables.js'
import {veneerUV} from '../src/auckland/architecture-veneer.js'
import {cutWall} from '../src/auckland/architecture-panelling.js'
import {measuredSides,sideFinish} from '../src/auckland/architecture-street-cladding.js'

const low=42.7,y=low+3.26
const wall={salt:7,brick:true,material:'archBrick',body:0xc28770,trim:0xe3ded2}
const recent={...wall,modern:true}
const match=(x,u)=>assert(Math.abs(x-u)<1e-6,x+' ≠ '+u)
const older=gableFinish(wall,low)
assert.equal(older.material,'batten')
assert.equal(older.course.apron,wall.trim)
assert.notEqual(older.body,0xf2efe6)
assert.equal(gableFinish({...wall,eraStyle:'colonial'},low).material,'siding')
for(const p of [recent,{...wall,eraStyle:'recent'},{...wall,mappedWall:true}]){
  const q=gableFinish(p,low)
  assert.equal(q.material,wall.material)
  assert.equal(q.body,wall.body)
  assert.equal(q.course.veneer,p)
}
for(const material of ['archBrick','batten','siding','plaster']){
  const p={...wall,material,wallCourse:0}
  const q=gableFinish(p,low,true)
  assert.equal(q.material,material)
  assert.equal(q.body,p.body)
}

// Both taper directions plus a trapezoid at a skewed wall. UV on
// either side of the joint must give the same bond and lot code.
const [e]=edges([[-3,7],[3,15]])
const along=([x,,z])=>(x-e.x)*e.nz-(z-e.z)*e.nx
const point=(s,rise)=>({x:e.x+s*e.nz,z:e.z-s*e.nx,y:y+rise,bottom:.198})
const marks=[[0,0],[4.37,1.81],[6.8,.94],[10,0]]
function panels(q,clear=true,level=0){
  const faces=[]
  const b={level,face(...args){faces.push(args)}}
  for(let i=1;i<marks.length;i++){
    const [l,u]=marks[i-1],[r,v]=marks[i]
    gablePanel(b,e,l,r,point(l,u),point(r,v),y,q.body,q.course,level<2,clear)
  }
  return faces
}

for(const [material,wallCourse] of [['archBrick',.078],['batten',.164]]){
  const p={...recent,material,wallCourse,brick:material==='archBrick'}
  const q=gableFinish(p,low,true)
  let offset
  cutWall({face(name,col,a,u,v,s,uv){
    if(name==='batten')offset=uv[0]
  }},e,p,-5,5,.2,y-low,false,false,[],false)
  let area=0
  const faces=panels(q)
  assert.equal(faces.length,3)
  for(const [name,col,A,B,C,D,uv] of faces){
    assert.equal(name,p.brick?'homeBrick':'batten')
    assert.equal(col,p.body)
    const points=[A,B,C,D].filter(Boolean)
    for(const [i,r] of points.entries()){
      const s=along(r)
      if(p.brick){
        const sample=veneerUV(p,s-5,0,r[1]-low,0)
        match(uv[i*2],sample[0])
        match(uv[i*2+1],sample[1])
      }else match((uv[i*2]-offset)*wallCourse/.135,s)
    }
    const width=along(B)-along(A)
    assert(width>0&&C[1]>A[1])
    area+=.5*width*(C[1]+(D?.[1]??y)-2*y)
  }
  match(area,.5*(6.8*1.81+5.63*.94))
  assert(panels(q,true,2).every(([mat])=>mat==='far'))
}
const aprons=(clear,level)=>panels(older,clear,level).filter(([mat])=>mat==='paint')
assert.equal(aprons(false,0).length,0)
assert.equal(aprons(true,1).length,0)
const caps=aprons(true,0)
assert.equal(caps.length,6)
for(const [,col,...face] of caps){
  assert.equal(col,wall.trim)
  for(const p of face.slice(0,4)){
    const s=along(p)
    assert(s>0&&s<10&&p[1]>=y-.038&&p[1]<=y+.011)
    const [l,u]=marks.findLast(([x])=>x<s+1e-8)
    const [r,v]=marks.find(([x])=>x>s+1e-8)
    assert(p[1]<=y+u+(s-l)*(v-u)/(r-l)-.198)
  }
}

// A measured timber cover takes precedence even on a bungalow that
// would otherwise suggest decorative shingles.
const laps=[]
const front={...wall,craft:true,old:true,material:'siding',wallCourse:.124}
assert(gableLaps({face(name,col,A,B,C,D,uv){
  if(name==='paint')return
  assert.equal(name,'siding')
  assert(uv.every(Number.isFinite))
  laps.push(A[1])
}},e,0,9,y,y+1.94,y,front,front.body,gableFinish(front,low,true).course))
assert(laps.length>12)
// The first course is split at the low end of the rake.
match(laps[2]-laps[0],front.wallCourse)
for(let i=3;i<laps.length;i++)match(laps[i]-laps[i-1],front.wallCourse)

const live=district()
const examples=[
  ['10_15',4174123,'batten'],
  ['-8_-1',-156254874328,'batten'],
  ['-4_-10',3875643,'homeBrick'],
  ['-11_2',3749600,'siding'],
  ['-3_-8',3912728,'batten']
]
let builds=0
for(const [key,id,wall] of examples){
  const s=live.get(key),r=s.b.find(q=>q[0]===id)
  const {x,z}=pathBounds(r[1],.1,s.x,s.z)
  live.area(x,z,151)
  for(const level of [0,1,2]){
    const b=new District(live.world,x-.01,z-.01,.02,level,1)
    const emit=b.face
    let area=0
    b.face=function(name,col,A,B,C,D,...rest){
      // Upper panels are emitted in world axes and the rectangular
      // wall below is emitted in local axes.
      if(name===(level===2?'far':wall)&&Math.abs(A[0]-x)<19&&Math.abs(A[2]-z)<19&&
          A[1]>r[2]*.1+2.1&&C[1]>A[1]){
        area+=.5*Math.hypot(A[0]-B[0],A[2]-B[2])*(C[1]-A[1]+(D?D[1]-A[1]:0))
      }
      return emit.call(this,name,col,A,B,C,D,...rest)
    }
    homes(b)
    assert(area>1.5,'missing raking panels '+[key,id,level,area])
    for(const p of b.finish().parts){
      assert(p.p.every(Number.isFinite)&&p.u.every(Number.isFinite)&&p.n.every(Number.isFinite))
      assert(p.i.every(i=>i<p.p.length/3))
    }
    builds++
  }
}
const sheet=live.get('12_11')
let photographed=0
for(const r of sheet.b){
  const sides=measuredSides({id:r[0],s:sheet,r})
  if(sides)for(const e of sides)if(e.gable){
    const q=sideFinish(sides,e,wall)
    assert(!q.wall)
    const face=gableFinish(q.gable,low,true)
    assert.equal(face.material,e.centre.material)
    assert.equal(face.body,e.centre.body)
    photographed++
  }
}
assert(photographed>=3)
console.log({builds,photographed,apronQuads:caps.length,laps:laps.length})
