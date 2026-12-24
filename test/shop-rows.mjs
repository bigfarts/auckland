// Exercise the walking worker. Walk each frontage both ways and
// approach its actual door.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {streetParking} from '../src/auckland/parking.js'
import {treesIn} from '../src/auckland/forest.js'
import {streetEntrances} from '../src/auckland/architecture-lobby-entry.js'
import {forecourts} from '../src/auckland/streetscape-access.js'
import {onPad} from '../scripts/auckland/shop_sites.mjs'
import {surveyedCourt} from '../src/auckland/architecture-shop-rows.js'
import {edges,corners} from '../src/auckland/roofs.js'
import {retailWalk} from '../src/auckland/architecture-walk.js'
import {toVilla} from '../src/auckland/archive.js'
import {Stream} from '../src/auckland/stream.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'

const {world,area}=district(),eye={x:0,z:0}
const app=Object.assign(Object.create(Stream.prototype),{
  world,groups:new Map(),marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
  gardenSteps:new GardenSteps(),view:{camera:{position:eye}},ready:[],stats:{compile:0}
})
let doors=0,probes=0,worst=0,paving=0
function check(points,id){
  let prior
  for(const [x,z]of points){
    const [u,v]=toVilla(x,z),floor=app.floor(u,v,prior)
    if(prior!=null){
      assert(!app.blocked(u,v,prior),'Blocked '+[id,x,z])
      worst=Math.max(worst,Math.abs(floor-prior))
      probes++
    }
    eye.x=u;eye.z=v;prior=floor
  }
}

const rows=[
  [3681610,-4917,4612,1219398968,['The Coffee Club',"Domino's",'Kiwi Roast','K Chicken']],
  [3821716,-727,-10673,1261353697,['Cheese Cake Shop','Karrot Cafe','manoah','Link Pharmacy']]
]
for(const [id,x,z,footway,names]of rows){
  area(x,z,220)
  const m=[...world.houses(x,z,7)].find(q=>q.id===id),r=m.r,row=surveyedCourt(r)
  for(const change of [{2:r[2]+1},{3:r[3]+1},{6:1},{9:'New use'},{10:[[1]]},{1:[r[1][0]+1,...r[1].slice(1)]}]){
    assert(!surveyedCourt(Object.assign(r.slice(),change)))
  }
  const walk=retailWalk(m,world),walls=edges(corners(r[1],m.s))
  const e=walk.lines[row.edge],raw=walls[row.edge]
  assert(Math.abs((raw.cx-e.cx)*e.nx+(raw.cz-e.cz)*e.nz-row.inset[row.edge])<.002)
  assert(walk.lines.every((s,i)=>s.nx*walls[i].nx+s.nz*walls[i].nz>.999))
  const targets=streetEntrances(world,m)
  assert.deepEqual(targets.map(q=>q.label.name),names)
  assert(targets.every(q=>q.e===e))
  for(const level of [0,1,2]){
    const tile=new District(world,m.x-.003,m.z-.003,.006,level,1)
    homes(tile)
    const mesh=tile.finish()
    assert(mesh.parts.every(p=>p.p.every(Number.isFinite)))
    if(level===2)continue
    for(const name of names){
      const tags=mesh.labels.filter(q=>q[0]===name)
      assert(tags.length)
      for(const [,u,,v]of tags){
        const dx=u+tile.ox-e.cx,dz=v+tile.oz-e.cz
        const depth=dx*e.nx+dz*e.nz
        assert(depth>-.57&&depth<row.inset[row.edge]+.22,name)
      }
    }
  }
  const at=(t,d)=>[e.cx+e.nz*t+e.nx*d,e.cz-e.nx*t+e.nz*d]
  // No stale concrete rectangle beneath a measured seal. Test the
  // covered walk at each shop and the seal out to its measured edge.
  const pads=[...forecourts(world,e.cx,e.cz,16)]
  assert(!pads.some(p=>p.court&&p.entrance===id))
  for(const target of targets){
    for(const shift of [-.37,0,.37]){
      const t=target.t+shift
      for(let depth=.16;depth<row.inset[row.edge]+(row.apron||0)-.06;depth+=.1){
        const [x,z]=at(t,depth)
        const exposed=depth>row.inset[row.edge]+.05
        assert(pads.some(p=>(!exposed||p.sealed)&&onPad(p,x,z)),'Bare shop walk '+[id,x,z])
        paving++
      }
    }
  }
  if(row.apronEnd){
    // Sample the turning strip beyond the end of the eave separately.
    for(let t=.05;t<3;t+=.19)for(let d=-.17;d<3.1;d+=.18){
      const x=raw.u+raw.nz*t+raw.nx*d,z=raw.v-raw.nx*t+raw.nz*d
      assert(pads.some(p=>p.sealed&&onPad(p,x,z)),'Open seam at corner '+[id,x,z])
      paving++
    }
  }
  if(row.returns){
    // The skewed street wall meets a pale public crossing. Sample the
    // final surface, including its dark roadside and car park edges.
    for(let d=-7.8;d<=7.98;d+=.31)for(let t=-22.9;t<=-13.6;t+=.17){
      const walk=t>-20.9&&t< -16.55||t>=-16.55&&t< -14.56&&d>-.91&&d<3.08
      const seal=t< -21.21||t> -16.24&&d>4.02
      if(!walk&&!seal)continue
      const x=raw.cx+raw.nz*t+raw.nx*d,z=raw.cz-raw.nx*t+raw.nz*d
      const finish=pads.findLast(p=>onPad(p,x,z))
      assert(finish&&finish.sealed===seal,'Unpaved turn '+[id,t,d])
      paving++
    }
  }
  const sign=row.end<row.edge?-1:1
  const d=row.inset[row.edge]*.56
  const [u,v]=at(sign*.5*e.w,d)
  const curb=world.roadAt(u,v,7,r=>r.k===12&&r.id===footway&&!(r.flags&6))
  assert(curb&&curb.d<6)
  const line=[]
  for(let t=.52;t<e.w;t+=.096)line.push(at(sign*(t-.5*e.w),d))
  for(let q=0;q<=1;q+=.02)line.push([u+q*(curb.x-u),v+q*(curb.z-v)])
  const courses=[line,line.slice().reverse()]
  for(const target of targets){
    const path=[]
    for(let a=d;a>.414;a-=.08)path.push(at(target.t,a))
    courses.push(path)
    doors++
  }

  app.groups.clear()
  for(const course of courses)for(const [u,v]of course){
    const i=Math.floor(u/60),j=Math.floor(v/60),key=i+'_'+j
    if(app.groups.has(key))continue
    const b=new District(world,i*60,j*60,60,0,1)
    for(const build of [homes,streetscape,streetParking])build(b)
    treesIn(b,true)
    app.groups.set(key,{solids:b.obstacles,gardenSteps:b.gardenSteps})
  }
  app.reindex=true
  app.apply(1)
  for(const course of courses)check(course,id)
}
assert(doors===8&&worst<.21)
console.log({doors,probes,worst,paving})
