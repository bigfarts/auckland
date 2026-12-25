// Fit occupied bays from the inspected orthophoto controls. Do not pack
// any slot failing grade, wheel, body, adjacent car, aisle or tree tests.
// Usage: node scripts/auckland/landing-bays.mjs [--write]
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {officeCourt,places,spaceRing} from '../../src/auckland/architecture-landing-bays.js'
import {bankPlants} from '../../src/auckland/architecture-landing-bank.js'
import {common,fits,conflict,overlaps,support} from './parking_rules.mjs'
import source from './landing-bays.json' with {type:'json'}

const {world,area,get}=district()
area(1422,14634,308)
const s=get('1_12')
assert(officeCourt(s))
const rows=source.map(([u,v,x,z,p])=>[u,v,x,z,p.length])
const blocks=new Map(),cars=[],bytes=[],stats={}
for(const [i,place] of [...places(rows)].entries()){
  const hint=source.map(r=>r[4]).join('')[i]
  const colour='xwsdbr'.indexOf(hint)
  assert(colour>=0||hint==='.')
  if(hint==='.'){bytes.push(0);continue}
  const p=spaceRing(s,place)
  const x=s.x+(p[0]+p[4])*.05,z=s.z+(p[1]+p[5])*.05
  const a=Math.floor(x/60)*60,b=Math.floor(z/60)*60,key=a+','+b
  if(!blocks.has(key)){
    const ctx=common(new District(world,a,b,60,0,1))
    bankPlants(new District(world,a-6,b-6,72,0,1),(_,[x,z],y,f,h,r)=>{
      ctx.trees.push({x,z,r:f==='verge'?.343:r*.54})
    })
    blocks.set(key,ctx)
  }
  const ctx=blocks.get(key),coarse=new District(world,a,b,60,1,1)
  let chosen=0,why='fit'
  for(const {pose,code} of fits(s,p,ctx.b,colour,0)){
    if(code>255||code<1)continue
    const q=support(ctx.b,pose)
    if(!q||!support(coarse,pose)){why='grade';continue}
    const reason=conflict(ctx,q)
    if(reason){why=reason;continue}
    if(cars.some(c=>c.id===q.id||overlaps(c,q,.079))){why='overlap';continue}
    cars.push(q)
    chosen=code
    why='parked'
    break
  }
  bytes.push(chosen)
  stats[why]=(stats[why]||0)+1
}
const result='// Fitted by scripts/auckland/landing-bays.mjs from surveyed stripes.\n'+
  'export const rows=[\n  '+rows.map(r=>JSON.stringify(r)).join(',\n  ')+'\n]\n'+
  "export const occupancy='"+Buffer.from(bytes).toString('base64')+"'\n"
const file=new URL('../../src/auckland/architecture-landing-bay-data.js',import.meta.url)
if(process.argv.includes('--write'))writeFileSync(file,result)
else assert.equal(readFileSync(file,'utf8'),result)
console.log(rows.length,'rows',bytes.length,'spaces',stats)
