// Fit the occupied-space evidence to the approved role-2 polygons and
// both grades used by the close rolling ground mesh.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {parkingSurface} from '../../src/auckland/parking-surface.js'
import {common,conflict,fits,support} from './parking_rules.mjs'

import {insert,neighbour} from './parking_collision.mjs'

const [src,dest,...subset]=process.argv.slice(2)
if(!src||!dest)throw Error('Usage: node parking_fit.mjs EVIDENCE.json FIT.json [sheet ...]')
const {world,sheet}=district()
const evidence=JSON.parse(readFileSync(src,'utf8'))
const out={},stats={},levels=[0,1]
const count=(key,n=1)=>stats[key]=(stats[key]||0)+n
const samples=['9_12','-3_-12','0_-1','1_-1','2_3']
const keys=subset.length?subset:[...new Set([...samples,...Object.keys(evidence)])]
let n=0
for(const key of keys){
  const records=evidence[key]
  if(!records?.length)continue
  const b=sheet(key),s=world.at(b.cx,b.cz),{areas}=parkingSurface(s)
  const sectors=new Map(),local=new Map(),ok=[]
  count('samples',records.length)
  for(const [index,x40,z40,e,colour,roof] of records.sort((a,b)=>b[3]-a[3])){
    const p=s.a[index][2]
    assert.equal(p[0]+p[2]+p[4]+p[6],x40,'rerun the evidence pass on '+key)
    assert.equal(p[1]+p[3]+p[5]+p[7],z40)
    if(areas[index]!==2){count('terrain');continue}
    let why
    for(const {code,pose} of fits(s,p,b,colour,roof)){
      const {x,z}=pose
      if(!b.covers(x,z)){why??='edge';continue}
      const i=Math.floor(x/60),j=Math.floor(z/60),block=i*65536+j
      if(!sectors.has(block)){
        const blocks=levels.map(level=>new District(world,i*60,j*60,60,level,1))
        sectors.set(block,{blocks,ctx:null})
      }
      const sector=sectors.get(block),[near,far]=sector.blocks
      const q=support(near,pose)
      if(!q){why??='suspension';continue}
      if(neighbour(local,q)){why??='neighbour';continue}
      const r=support(far,pose)
      if(!r||Math.abs(q.y-r.y)>.091){why??='seam';continue}
      const clash=conflict(sector.ctx??=common(near),q)
      if(clash){why??=clash;continue}
      insert(local,6.6,q)
      ok.push([index,code,e])
      why='accepted'
      break
    }
    count(why||'dimension')
  }
  if(ok.length)out[key]=ok
  if(++n%25===0||samples.includes(key))
    console.log(n,key,ok.length+'/'+records.length,stats.accepted,Math.round(performance.now())+'ms')
}
console.log(stats)
writeFileSync(dest,JSON.stringify(out))
