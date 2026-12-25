// Exercise generic campus entrances, transoms and classrooms separately
// from the survey-facet sample in survey-glazing.mjs.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {pathBounds} from '../src/auckland/world.js'
import {schoolTitle} from '../src/auckland/architecture-schools.js'
import {surveyFacets} from '../src/auckland/architecture-roof-survey-data.js'
import {campusCoverage} from './campus-coverage.mjs'

const controls=new Map([
  [3715432,['-10_0',5]],[2666007,['-12_-2',25]],[3914905,['-7_-43',12]],
  [3821501,['-5_-11',19]],[3965464,['-1_2',191]],[5217310,['-17_-54',28]]
])
const {world,get,area,keys}=district()
const coverage=process.argv.includes('--contacts')?campusCoverage():null
const all=!!coverage||process.argv.includes('--all')
const tiles=all?keys.sort((a,b)=>{
  const [i,j]=a.split('_'),[x,z]=b.split('_')
  return i-x||j-z
}):[...controls.values()].map(a=>a[0])
const stats={pages:tiles.length,candidates:0,buildings:0,domestic:0,teaching:0,hall:0}
const seen=new Set()
for(const tile of tiles){
  const s=get(tile)
  world.tiles.clear()
  world.tiles.set(tile,s)
  for(const r of s.b){
    const id=r[0],kind=r[6]
    if(!all&&!controls.has(id)||surveyFacets[id]||![1,2,7,8].includes(kind))continue
    const m={...pathBounds(r[1],.1,s.x,s.z),r,s,id}
    const {x,z}=m
    if(kind<3&&!r[9]&&world.zone(x,z)!==10)continue
    if(kind<3&&x>s.x+85&&z>s.z+85&&x<s.x+1115&&z<s.z+1115&&!schoolTitle(m,world))continue
    area(x,z,125)
    if(kind<3&&!schoolTitle(m,world))continue
    stats.candidates++
    const b=new District(world,x-.01,z-.01,.02,0,1)
    const face=b.face.bind(b),tags=new Set()
    let teaching=0,hall=0
    b.face=(name,tint,a,c,d,h,uv,...extra)=>{
      if(name==='urbanGlass'){
        const tag=Math.floor(uv[0]/512),seed=Math.floor(uv[1]/128)
        if((tag===2||tag===3)&&seed<0){
          if(seed< -512)hall++
          else teaching++
          tags.add(seed)
          assert(uv.every(Number.isFinite))
        }
      }
      return face(name,tint,a,c,d,h,uv,...extra)
    }
    homes(b)
    if(controls.has(id)){
      seen.add(id)
      assert.equal(controls.get(id)[1],id===3821501?hall:teaching)
    }
    if(!teaching&&!hall)continue
    coverage?.visit(b,id)
    if(hall)assert.equal(tags.size,1,'Open hall has independent office lighting at '+id)
    stats.buildings++
    if(kind<3)stats.domestic++
    stats.teaching+=teaching
    stats.hall+=hall
  }
}
assert.equal(seen.size,controls.size)
if(all){
  assert(stats.buildings>6150&&stats.domestic>1900)
  assert(stats.teaching>126000&&stats.hall>1100)
}
console.log(stats)
coverage?.report()
