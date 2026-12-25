// Rebuild after this edit with node scripts/auckland/night-lamps.mjs --cells=2_0
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {survey,junctions} from '../src/auckland/streetscape-survey.js'
import {signposts} from '../src/auckland/streetscape-signs.js'
import {utilities} from '../src/auckland/streetscape-power.js'
import {nathanPlan} from '../src/auckland/architecture-nathan-plan.js'
import {decodeLamps} from '../src/auckland/night-lamps-data.js'

const {area,world,get}=district()
area(2748,731,170)
const s=get('2_0'),r=s.b.find(nathanPlan)
assert(r)
function positions(){
  const result=[]
  for(const [i,j] of [[45,11],[45,12],[46,12]]){
    const b=new District(world,i*60,j*60,60,0,2)
    const entries=survey(b,31)
    entries.nodes=junctions(b)
    signposts(b,entries)
    utilities(b,entries)
    result.push(...entries.columns)
  }
  return (x,z)=>result.some(q=>Math.hypot(x-q.x,z-q.z)<.05)
}
const checked=positions()
const saved=r[9]
r[9]='Revised frontage'
const original=positions()
r[9]=saved
for(const [x,z] of [[2746.576,752.732],[2755.838,728.25]]){
  assert(original(x,z))
  assert(!checked(x,z))
}
assert(checked(2747.211,703.384)&&original(2747.211,703.384))

const source=new URL('../public/assets/light/night-lamps.bin',import.meta.url)
const {v,pages}=decodeLamps(gunzipSync(readFileSync(source)))
const {start,length}=pages.find(p=>p.ox===2400&&p.oz===0)
function present(x,z){
  for(let k=start;k<start+length*9;k+=9){
    const u=v.getUint16(k,true)/50+2345,w=v.getUint16(k+2,true)/50-55
    if(Math.hypot(u-x,w-z)<.04)return true
  }
  return false
}
assert(!present(2749,754.86)&&!present(2757.28,726.68))
assert(present(2745.78,704.96))
