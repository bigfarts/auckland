// node test/corner-lights.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {treesIn} from '../src/auckland/forest.js'
import {streetParking} from '../src/auckland/parking.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {homes,roofColour} from '../src/auckland/homes.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {stepPlan,stoopHeight} from '../src/auckland/architecture-steps.js'
import {residence} from '../src/auckland/architecture-residence.js'
import {cornerRows,cornerFace,cornerEntry} from '../src/auckland/architecture-corner-rows.js'
import {entranceModel} from '../src/auckland/architecture-entry-facets.js'
import {sampledTones} from '../src/auckland/architecture-street-cladding.js'
import {cornerOpenings} from '../src/auckland/architecture-corner-lights.js'
import {withSeed} from '../src/mesh.js'
import {hash} from '../src/auckland/world.js'

const {world,area}=district(),eye={x:0,z:0}
const app=Object.assign(Object.create(Stream.prototype),{
  world,groups:new Map(),marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
  gardenSteps:new GardenSteps(),view:{camera:{position:eye}},ready:[],stats:{compile:0}
})
const totals={soffits:0,lights:0,faces:0,probes:0,worst:0,triangles:[0,0,0]}

// Use the worker geometry and walk both ways over landings and stairs.
function approach(m){
  const f=frontage({region:world},m)
  const d=f.door,s=stepPlan(world,m,f),e=f.front
  if(m.id===3746508){
    assert.equal(d.observed,cornerEntry(m,e))
    assert(Math.abs(d.t+e.w*.5-2.27)<.001&&Math.abs(d.y-.15)<.001)
    assert(!s.canopy&&s.count===2&&s.rise<.15)
  }else assert(f.garage&&!d.observed)
  const paths=[]
  for(const offset of [-.17,0,.17]){
    const path=[]
    for(let j=0;j<=48;j++){
      const t=.31+j*.048
      const x=d.x+e.nx*t+offset*e.nz,z=d.z+e.nz*t-offset*e.nx
      const key=Math.floor(x/60)+'_'+Math.floor(z/60)
      if(!app.groups.has(key)){
        const b=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,0,1)
        homes(b)
        streetscape(b)
        streetParking(b)
        treesIn(b,true)
        app.groups.set(key,{solids:b.obstacles,gardenSteps:b.gardenSteps})
      }
      path.push([x,z,stoopHeight(world,m,x,z)])
    }
    paths.push(path,[...path].reverse())
  }
  app.reindex=true
  app.apply(1)
  for(const line of paths){
    let prior
    for(const [x,z,want] of line){
      const [u,v]=toVilla(x,z),y=app.floor(u,v,prior)
      if(prior!=null){
        assert(!app.blocked(u,v,prior),m.id)
        totals.worst=Math.max(totals.worst,Math.abs(y-prior))
      }
      if(want!=null)assert(Math.abs(y+home.alt-want)<.002)
      prior=y
      eye.x=u
      eye.z=v
      totals.probes++
    }
  }
}

// Unbroken veneer must retain the same UV origin and firing lot
// above the eaves and up to the cap. Ignore projecting sills.
function bond(b,m,e){
  const {p,n,u}=b.batches.get('homeBrick'),phase=new Set()
  for(let k=0;k<p.length;k+=3){
    const x=p[k]+b.ox-e.x,z=p[k+2]+b.oz-e.z
    const s=x*e.nz-z*e.nx,h=p[k+1]-m.r[2]*.1
    if(h<4.4||s<-.001||s>e.w+.001||Math.abs(x*e.nx+z*e.nz)>.0001||
       n[k]*e.nx+n[k+2]*e.nz<.999)continue
    assert(Math.abs(u[2*k/3]-s+e.w*.5)<.001)
    phase.add(Math.round(1000*(u[2*k/3+1]-h)))
  }
  assert.equal(phase.size,1)
}

// Cull-aware check for the underside of each recessed opening.
// Find the full return in the street mesh, including the back corners.
function soffit(b,m,e,rectangle){
  const [l,r,,top,deep]=rectangle
  const {p,n,i,c}=b.batches.get('paint')
  const corner=k=>{
    const x=p[k]+b.ox-e.x,z=p[k+2]+b.oz-e.z
    const a=Math.round(100*(x*e.nz-z*e.nx)),d=Math.round(-100*(x*e.nx+z*e.nz))
    if(Math.abs(p[k+1]-m.r[2]*.1-top*.01)>.001||n[k+1]>-.999)return
    if((a===l||a===r)&&(d===0||d===deep))return {a,d,v:c[k]}
  }
  let area=0
  for(let j=0;j<i.length;j+=3){
    const a=corner(i[j]*3)
    if(!a)continue
    const u=corner(i[j+1]*3),v=corner(i[j+2]*3)
    if(!u||!v)continue
    const rear=[a,u,v].find(q=>q.d===deep),front=[a,u,v].find(q=>!q.d)
    assert(front.v>rear.v&&rear.v>0)
    area+=((u.d-a.d)*(v.a-a.a)-(u.a-a.a)*(v.d-a.d))*.5
  }
  assert.equal(area,(r-l)*deep)
  totals.soffits++
}

// Each glass quad extends 1 cm behind the inner edges of its frame.
// Detect spurious bays as well as displaced or missing observations.
function lights(b,m,e,record){
  const glass=b.batches.get('housePane')?.p??[],rows=[]
  for(let k=0;k<glass.length;k+=12){
    const u=[],y=[],depth=[]
    for(let j=k;j<k+12;j+=3){
      const x=glass[j]+b.ox-e.x,z=glass[j+2]+b.oz-e.z
      u.push(Math.round(100*(x*e.nz-z*e.nx)))
      y.push(Math.round(100*(glass[j+1]-m.r[2]*.1)))
      depth.push(x*e.nx+z*e.nz)
    }
    if(Math.max(...depth)>.1||Math.min(...depth)<-.35)continue
    const [l,r]=record.extent??[0,e.w*100]
    if(Math.max(...u)<l||Math.min(...u)>r)continue
    rows.push([Math.min(...u)+1,Math.max(...u)-1,Math.min(...y)+1,Math.max(...y)-1])
  }
  const expected=[...record.windows,...record.ground].map(w=>w.slice(0,4))
  assert.deepEqual(rows,expected,m.id+' edge '+e.x+' level '+b.level)
  totals.lights+=rows.length
  totals.faces++
}
area(-7478,-7184,210)
for(const id of [3746487,3746508]){
  const m=[...world.houses(-7478,-7184,90)].find(q=>q.id===id)
  const profile=cornerRows(m)
  assert(profile)
  assert(!cornerRows({...m,s:{...m.s,j:m.s.j+1}}))
  for(const [index,value] of [[1,m.r[1].map(v=>v+1)],[3,m.r[3]+1],[6,1],[9,'shop'],[12,[9]]]){
    const r=m.r.slice()
    r[index]=value
    assert(!cornerRows({...m,r}))
  }
  if(id===3746508){
    // The new shallow roof must keep both the earlier entrance survey
    // and the photographed wall tone. A changed plane loses the fit.
    const source=entranceModel(m)
    assert.notEqual(source.r,m.r)
    assert.equal(cornerRows(source),profile)
    assert.equal(sampledTones(m)?.[0].tone,9732189)
    const r=m.r.slice()
    r[12]=m.r[12].slice()
    r[12][3]++
    assert(!cornerRows({...m,r}))
    assert(!sampledTones({...m,r}))
  }
  approach(m)
  const outline=corners(m.r[1],m.s),lines=edges(outline)
  for(const level of [0,1,2]){
    const b=new District(world,m.x-30,m.z-30,60,level,1)
    withSeed(hash(m.x,m.z,id),()=>residence(b,m,outline,lines,m.r[2]*.1,null,roofColour(m.r[5])))
    if(level<2)for(const e of lines){
      const coat=cornerFace(profile,e,{id})
      if(!coat)continue
      assert(!cornerFace(profile,{...e,x:e.u,z:e.v,u:e.x,v:e.z},{id}))
      assert(!cornerFace(profile,e,{id,observedWindows:{}}))
      if(!coat.observedWindows){
        assert.equal(coat.material,'siding')
        assert(Math.abs(coat.wallCourse-.143)<.0001)
        continue
      }
      const plan={windows:[],cuts:[]}
      assert(!cornerOpenings(plan,coat,e,0,2,()=>0,true))
      assert.deepEqual(plan,{windows:[],cuts:[]})
      lights(b,m,e,coat.observedWindows)
      bond(b,m,e)
      if(coat.observedWindows.recess)soffit(b,m,e,coat.observedWindows.recess)
    }
    if(profile.coping){
      // Every roof vertex stays on the fitted plane below the coping.
      const {p}=b.batches.get('archIron')
      const x0=Math.min(...outline.map(q=>q[0])),z0=Math.min(...outline.map(q=>q[1]))
      let lo=Infinity,hi=-Infinity
      for(let k=0;k<p.length;k+=3){
        const x=p[k]+b.ox-x0,z=p[k+2]+b.oz-z0,h=p[k+1]-m.r[2]*.1
        assert(Math.abs(h-(6.5818-.0487*x-.0182*z))<.001)
        lo=Math.min(lo,h)
        hi=Math.max(hi,h)
      }
      assert(hi-lo>.61&&hi<profile.coping-.19)
    }
    let top=-Infinity
    for(const part of b.finish().parts){
      assert(part.p.every(Number.isFinite)&&part.u.every(Number.isFinite))
      for(let k=1;k<part.p.length;k+=3)top=Math.max(top,part.p[k])
      totals.triangles[level]+=part.i.length/3
    }
    if(profile.coping)assert(Math.abs(top-profile.coping-m.r[2]*.1)<.02)
  }
}
assert.equal(totals.soffits,6)
assert.equal(totals.faces,14)
assert.equal(totals.lights,24)
assert(totals.worst<.19)
assert(totals.triangles.every((t,i)=>t<[10000,2700,700][i]))
console.log(totals)
