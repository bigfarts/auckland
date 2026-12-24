// Inspect actual UV tags sent by the walking renderer. An upstairs
// opening must never synthesize a sales rack beside its reveal.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {pathBounds} from '../src/auckland/world.js'
import {homes} from '../src/auckland/homes.js'
import {roomUV} from '../src/auckland/architecture-survey-wall.js'
import {surveyFacets} from '../src/auckland/architecture-roof-survey-data.js'
import {finishSources} from './wgsl-finish.mjs'
import {registeredPages} from '../src/auckland/architecture-registration-data.js'

function check(uv){
  const [l,b,r,,,t]=Float32Array.from(uv)
  const form=Math.floor(l/512),seed=Math.floor(b/128)
  assert(form===2||form===3)
  assert.equal(form,Math.floor(r/512))
  assert.equal(seed,Math.floor(t/128))
  const width=form===2?.486:.367
  const sill=form===2?.535:.515,height=form===2?.272:.406
  assert(l-.5-form*512> -width&&r-.5-form*512<width&&r>l)
  assert(b-sill-seed*128> -height&&t-sill-seed*128<height&&t>b)
  return seed
}

// A smaller opening must reveal less of the same room. Do not squeeze
// a complete office or a floor of the building into the transom.
for(const salt of [0,511,1024,4294967295]){
  for(const [width,height] of [[.71,.58],[1.06,2.47],[1.83,1.39],[2.92,1.67],[2.5,2.7]]){
    const uv=roomUV(salt,width,height)
    check(uv)
    const roomWidth=2*width/(uv[2]-uv[0]),roomHeight=.956*height/(uv[5]-uv[1])
    assert(roomWidth>6&&roomWidth<7.5)
    assert(roomHeight>3&&roomHeight<3.52)
    assert.equal(check(roomUV(salt,width,height,{kind:7,teaching:true})),-1-(salt&511))
    assert.equal(check(roomUV(salt,width,height,{kind:7,teaching:true,hall:true})),-513-(salt&511))
    assert.equal(check(roomUV(salt,width,height,{kind:8})),-513-(salt&511))
  }
}

// Both compiled finishes use the board and desk layers rather than a
// pharmacy or dairy. The hall retains its own illumination and reflection.
for(const {fragment} of finishSources('Auckland bays and shopfronts')){
  assert(fragment.includes('institution && salt < -512f'))
  assert(fragment.includes('institution && !hall'))
  assert(fragment.includes('plan = 16f;')&&fragment.includes('17f, classroom'))
  assert(fragment.includes('else if (!hall)')&&fragment.includes('if (hall)'))
  assert(!fragment.includes('stock = select(0f, 1f, key > 0.546f)'))
}

const {area,get,world}=district()
const full=process.argv.includes('--all')
const samples=new Map([
  [3926812,'1_1'],[3924922,'1_1'],[3714540,'-10_0'],[3926710,'0_0'],
  [3973364,'1_-1'],[3973418,'1_-1'],[3973416,'1_-1'],[3922228,'0_-1']
])
const tiles=full?Object.keys(registeredPages):new Set(samples.values())
const stats={buildings:0,withRooms:0,windows:0,teaching:0,halls:0,offices:0,otherStock:0,displays:0}
const seen=new Set()
for(const tile of tiles){
  const s=get(tile)
  for(const r of s.b){
    const id=r[0],kind=r[6]
    if(!surveyFacets[id]||!full&&!samples.has(id))continue
    const m={...pathBounds(r[1],.1,s.x,s.z),r,s,id}
    area(m.x,m.z,160)
    const b=new District(world,m.x-.01,m.z-.01,.02,0,1)
    const face=b.face.bind(b)
    let rooms=0,displays=0
    b.face=(name,tint,a,c,d,h,uv,...extra)=>{
      if(name==='urbanGlass'){
        const tag=Math.floor(uv[0]/512)
        if(tag===2||tag===3){
          const salt=check(uv)
          if(salt< -512)stats.halls++
          else if(salt<0)stats.teaching++
          else stats.offices++
          if(kind===8)assert(salt< -512)
          if(id===3926812||id===3924922||id===3714540)assert(salt<0&&salt>=-512)
          if(id===3973364||id===3973418)assert(salt>=0)
          rooms++
        }else if(tag===24){
          assert(kind!==7&&kind!==8,'Shop display at institution '+id)
          displays++
        }else if(tag>=16)stats.otherStock++
      }
      return face(name,tint,a,c,d,h,uv,...extra)
    }
    homes(b)
    if(samples.has(id)){
      assert(rooms>40)
      seen.add(id)
    }
    // These office screens have an explicit stock assignment. Their
    // display zones include a high threshold on the sloping frontage.
    if(id===3973416||id===3973418)assert(displays>20)
    stats.windows+=rooms
    stats.displays+=displays
    if(rooms)stats.withRooms++
    stats.buildings++
  }
}
assert.equal(seen.size,samples.size)
if(full){
  assert(stats.withRooms>=300&&stats.windows>=25000)
  assert(stats.teaching>=20000&&stats.halls>=2100&&stats.offices>=2600)
  assert(stats.otherStock>=600)
}
console.log(stats)
