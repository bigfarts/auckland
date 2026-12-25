// Check the actual walking builder with all tables in place. The detailed
// packed-byte and palette comparison lives in architecture-colour.mjs.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {pathBounds} from '../src/auckland/world.js'
import {homes} from '../src/auckland/homes.js'
import {surveyTone} from '../src/auckland/architecture-colour.js'
import {regionalPages} from '../src/auckland/architecture-regional-colour-data.js'
import {shedPages} from '../src/auckland/architecture-shed-colour-data.js'
import {interiorPages} from '../src/auckland/architecture-interior-data.js'
import {appearanceFor} from '../src/auckland/architecture-appearance.js'
import {attachedCandidate} from '../src/auckland/architecture-attached.js'

const atlas=district()
const stats={roofs:0,meshes:0,iron:0,tile:0}
const table=process.argv.includes('--regional')?regionalPages:process.argv.includes('--sheds')?shedPages:interiorPages
const keys=Object.keys(table)
const all=process.argv.includes('--all')
const complete=Symbol('main face')
for(const key of keys.filter((_,i)=>all||i%Math.max(1,Math.floor(keys.length/10))===0)){
  const s=atlas.get(key),page=table[key]
  atlas.area(s.x+600,s.z+600,725)
  const before=new Set()
  try{
    delete table[key]
    for(const r of s.b)if(surveyTone(r,s)!=null)before.add(r[0])
  }finally{table[key]=page}
  for(const r of s.b){
    const id=r[0],tone=surveyTone(r,s)
    if(tone==null||before.has(id))continue
    assert(!appearanceFor(id)&&!attachedCandidate(r))
    const altered=r.slice()
    altered[6]=r[6]===1?2:1
    assert.equal(surveyTone(altered,s),undefined)
    const {x,z}=pathBounds(r[1],.1,s.x,s.z)
    stats.roofs++
    for(const level of [0,1,2]){
      const b=new District(atlas.world,x-.05,z-.05,.1,level,level===2?0:1)
      const face=b.face
      // Stop at a metric roof triangle to avoid building all the windows
      // on each level. The renderer makes these faces before any trims.
      b.face=function(material,colour,a,d,c,e,uv,...rest){
        if(uv&&(material==='archIron'||material==='panTiles')){
          assert.equal(colour,tone,'Wrong roof '+id+' L'+level)
          stats[material==='archIron'?'iron':'tile']++
          throw complete
        }
        return face.call(this,material,colour,a,d,c,e,uv,...rest)
      }
      try{
        homes(b)
        assert.fail('Missing surface '+id+' L'+level)
      }catch(error){
        if(error!==complete)throw error
        stats.meshes++
      }
    }
  }
}
assert(stats.roofs&&stats.meshes===3*stats.roofs)
console.log('Measured walking roof colours verified',stats)
