// Verify the occupied Waddon Place stalls. The row extents come
// from the orthophoto, the individual vehicle choices are inferred.
// Run node scripts/auckland/waddon-parking.mjs --codes after edits.
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {noise} from '../../src/auckland/world.js'
import {bayPose,bayFrame} from '../../src/auckland/parking-bay.js'
import {bayInSheet,waddonBays,waddonBeds} from '../../src/auckland/streetscape-waddon.js'
import {common,conflict,fits,inSpace,support,overlaps} from './parking_rules.mjs'
import {addPages,scanPage,insert,neighbour} from './parking_collision.mjs'

const {world,get,area}=district()
area(4160,12756,792)
const sheet=get('3_10'),cells=new Map(),pages=new Map(),map=new Map()
const stats={blocks:0,triangles:0,cars:0}
const kept=[]
for(const bay of waddonBays()){
  const ring=bayInSheet(sheet,bay.frame),f=bayFrame(sheet,ring)
  const {x,z}=f
  const n=bay.u<37?bay.v>0?.861:.728:bay.u<100?.463:.672
  const index=kept.length
  kept.push(null)
  if(noise(x,z,18364)>n)continue
  const i=Math.floor(x/60)*60,j=Math.floor(z/60)*60,k=i*65536+j
  if(!cells.has(k)){
    const b=new District(world,i,j,60,0,1)
    const far=new District(world,i,j,60,2,1)
    cells.set(k,{b,far,ctx:common(b)})
  }
  const {b,far,ctx}=cells.get(k)
  let reason='size'
  for(const {code} of fits(sheet,ring,b,0,noise(x,z,196)>.63?18:14)){
    if(code>255||code<0||(code&7)===7)continue
    // An 84 mm setback keeps the bumpers clear of the shared back line.
    const pose=bayPose(sheet,ring,code-(6<<8))
    if(!inSpace(sheet,ring,pose))continue
    const car=support(b,pose)
    if(!car||!support(far,pose)){reason='grade';continue}
    const why=conflict(ctx,car)
    if(why){reason=why;continue}
    if(waddonBeds.some(p=>overlaps(car,{...p,w:p.width*.5,d:p.length*.5},.085))){reason='bed';continue}
    if(neighbour(map,car)){reason='crowded';continue}
    kept[index]=Object.assign(car,{code})
    insert(map,6.6,car)
    addPages(world,pages,car)
    reason=null
    break
  }
  if(reason)stats[reason]=(stats[reason]||0)+1
}
for(const p of pages.values())scanPage(world,p,stats)
const codes=Buffer.from(kept.map(q=>q&&!q.skip?q.code:0))
console.log({stalls:codes.length,occupied:codes.filter(Boolean).length,...stats})
if(process.argv.includes('--codes'))console.log(codes.toString('base64'))
